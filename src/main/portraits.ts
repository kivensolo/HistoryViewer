import { app, BrowserWindow } from 'electron'
import path from 'node:path'
import fs from 'node:fs'
import https from 'node:https'
import http from 'node:http'
import sharp from 'sharp'
import { computeCropRect, type CropAdjust } from '../shared/crop'
export type { CropAdjust } from '../shared/crop'

/**
 * 人物头像：在线获取（维基百科 zh → 百度百科 → 必应图片三级兜底）。
 * v1.3.2 起：主存放在【安装目录】userdata\portraits（用户要求，随软件走）；
 * 同时在 %APPDATA%\shijian-history-userdata\portraits-bak 维护镜像备份——
 * 重装/卸载会清理安装目录，备份用于自动恢复。首次访问时自动从旧位置
 * （%APPDATA% 下的 portraits）迁移既有头像。
 */

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'

/** 头像主目录：打包版在安装目录下（便携，随软件走）；开发模式在 userData */
function portraitsDir(): string {
  if (app.isPackaged) {
    return path.join(path.dirname(app.getPath('exe')), 'userdata', 'portraits')
  }
  return path.join(app.getPath('userData'), 'portraits')
}

/** 镜像备份目录（%APPDATA% 安全区，防卸载/重装清空安装目录） */
function portraitsBakDir(): string {
  return path.join(app.getPath('userData'), 'portraits-bak')
}

function mapFile(dir: string = portraitsDir()): string {
  return path.join(dir, 'map.json')
}

type PortraitMap = Record<string, string> // figureId → 文件名

function readMap(): PortraitMap {
  try {
    return JSON.parse(fs.readFileSync(mapFile(), 'utf-8'))
  } catch {
    return {}
  }
}

function writeMap(map: PortraitMap): void {
  fs.mkdirSync(portraitsDir(), { recursive: true })
  fs.writeFileSync(mapFile(), JSON.stringify(map, null, 2), 'utf-8')
  // 同步镜像（尽力而为）
  try {
    fs.mkdirSync(portraitsBakDir(), { recursive: true })
    fs.copyFileSync(mapFile(), mapFile(portraitsBakDir()))
  } catch {
    /* 备份失败不阻塞 */
  }
}

/** 目录内头像文件数量（不含 map.json 与子目录） */
function countPortraits(dir: string): number {
  try {
    return fs.readdirSync(dir, { withFileTypes: true }).filter(
      (e) => e.isFile() && e.name !== 'map.json' && !e.name.endsWith('.tmp')
    ).length
  } catch {
    return 0
  }
}

/** 把源目录中的头像文件与 map.json 补拷到主目录（不覆盖已有） */
function mergeFrom(srcDir: string): boolean {
  try {
    if (!fs.existsSync(srcDir)) return false
    const files = fs.readdirSync(srcDir)
    if (!files.length) return false
    const dst = portraitsDir()
    fs.mkdirSync(dst, { recursive: true })
    let copied = 0
    for (const f of files) {
      const target = path.join(dst, f)
      if (!fs.existsSync(target)) {
        try {
          fs.copyFileSync(path.join(srcDir, f), target)
          copied++
        } catch {
          /* 单文件失败忽略 */
        }
      }
    }
    // map.json：目标缺失时才取源（避免旧索引覆盖新数据）
    if (!fs.existsSync(mapFile()) && fs.existsSync(mapFile(srcDir))) {
      fs.copyFileSync(mapFile(srcDir), mapFile())
    }
    if (copied > 0) console.log(`已迁移 ${copied} 个头像文件：${srcDir} → ${dst}`)
    return copied > 0 || fs.existsSync(mapFile())
  } catch {
    return false
  }
}

let migrated = false

/** 首次访问时执行：旧位置头像迁移 + 备份恢复（幂等） */
function ensurePortraits(): void {
  if (migrated) return
  migrated = true
  const mainCount = countPortraits(portraitsDir())
  if (mainCount === 0 && !fs.existsSync(mapFile())) {
    // 依次尝试：安装版旧 userData 位置 → 备份目录 → dev 模式旧位置
    const appData = app.getPath('appData')
    const sources = [
      path.join(appData, 'shijian-history', 'portraits'),
      path.join(appData, '史鉴', 'portraits'),
      portraitsBakDir()
    ]
    for (const src of sources) {
      if (countPortraits(src) > 0) {
        if (mergeFrom(src)) break
      }
    }
  }
  // 主目录有数据时，确保备份目录也有一份
  if (countPortraits(portraitsDir()) > 0 && countPortraits(portraitsBakDir()) === 0) {
    mergeFromTo(portraitsDir(), portraitsBakDir())
  }
}

/** 定向合并：src → dst（不覆盖已有；支持递归子目录如 orig/） */
function mergeFromTo(srcDir: string, dstDir: string): void {
  try {
    if (!fs.existsSync(srcDir)) return
    fs.mkdirSync(dstDir, { recursive: true })
    for (const e of fs.readdirSync(srcDir, { withFileTypes: true })) {
      const target = path.join(dstDir, e.name)
      if (fs.existsSync(target)) continue
      try {
        if (e.isDirectory()) {
          mergeFromTo(path.join(srcDir, e.name), target)
        } else if (e.isFile()) {
          fs.copyFileSync(path.join(srcDir, e.name), target)
        }
      } catch {
        /* 忽略 */
      }
    }
  } catch {
    /* 忽略 */
  }
}

// ---------- HTTP 工具 ----------

function httpGet(
  url: string,
  timeoutMs: number,
  redirects = 3
): Promise<{ data: Buffer; contentType: string }> {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('http://') ? http : https
    const req = client.get(
      url,
      { headers: { 'User-Agent': UA, Accept: '*/*' }, timeout: timeoutMs },
      (res) => {
        if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume()
          if (redirects <= 0) return reject(new Error('重定向次数过多'))
          const next = new URL(res.headers.location, url).toString()
          return resolve(httpGet(next, timeoutMs, redirects - 1))
        }
        if (res.statusCode !== 200) {
          res.resume()
          return reject(new Error(`HTTP ${res.statusCode}`))
        }
        const chunks: Buffer[] = []
        res.on('data', (c: Buffer) => {
          chunks.push(c)
          if (chunks.reduce((n, b) => n + b.length, 0) > 4 * 1024 * 1024) {
            req.destroy()
            reject(new Error('响应超过 4MB'))
          }
        })
        res.on('end', () =>
          resolve({
            data: Buffer.concat(chunks),
            contentType: (res.headers['content-type'] ?? '').split(';')[0]
          })
        )
        res.on('error', reject)
      }
    )
    req.on('timeout', () => {
      req.destroy()
      reject(new Error('请求超时'))
    })
    req.on('error', reject)
  })
}

async function fetchJson(url: string, timeoutMs = 8000): Promise<unknown> {
  const { data } = await httpGet(url, timeoutMs)
  return JSON.parse(data.toString('utf-8'))
}

async function fetchText(url: string, timeoutMs = 10000): Promise<string> {
  const { data } = await httpGet(url, timeoutMs)
  return data.toString('utf-8')
}

// ---------- 头像来源 ----------

/** 维基百科 zh：REST summary 接口的 thumbnail（大陆网络可能不可达，作为首选尝试） */
async function imageUrlFromWiki(name: string): Promise<string | null> {
  try {
    const j = (await fetchJson(
      `https://zh.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(name)}`,
      6000
    )) as { thumbnail?: { source?: string }; originalimage?: { source?: string } }
    return j?.thumbnail?.source ?? j?.originalimage?.source ?? null
  } catch {
    return null
  }
}

/** 百度百科：解析词条页 og:image（词条页有反爬，可能 403，作为中间源保留） */
async function imageUrlFromBaike(name: string): Promise<string | null> {
  try {
    const html = await fetchText(`https://baike.baidu.com/item/${encodeURIComponent(name)}`, 10000)
    const m =
      html.match(/property=["']og:image["']\s+content=["']([^"']+)["']/) ??
      html.match(/content=["']([^"']+)["']\s+(?:data-)?property=["']og:image["']/) ??
      html.match(/class=["']summary-pic[^"']*["'][^>]*>\s*<img[^>]*src=["']([^"']+)["']/)
    return m?.[1] ?? null
  } catch {
    return null
  }
}

/**
 * 必应图片搜索（大陆可达的兜底源）：搜「{name} 画像」，解析结果中的原图地址（murl）。
 * 返回多个候选（按排序），调用方依次尝试下载。主名无结果时自动用备选称谓（如「武曌」→「武则天」）。
 */
async function imageUrlsFromBing(name: string, altNames: string[] = []): Promise<string[]> {
  const urls: string[] = []
  const queries = [name, ...altNames.filter((a) => a && a !== name)].map((n) => `${n} 画像`)
  queries.push(name) // 最后直接搜人名
  for (const q of [...new Set(queries)]) {
    if (urls.length > 0) break // 已有结果不再换词
    try {
      const html = await fetchText(
        `https://cn.bing.com/images/search?q=${encodeURIComponent(q)}&form=HDRSC2&first=1`,
        10000
      )
      const patterns = [/murl&quot;:&quot;(https?:[^&]+)&quot;/g, /murl\\+":\\+"(https?:[^\\]+)\\"/g]
      for (const re of patterns) {
        let m: RegExpExecArray | null
        while ((m = re.exec(html)) !== null) {
          const u = m[1].replace(/\\\//g, '/').replace(/\\u002f/gi, '/')
          if (u.startsWith('http') && !urls.includes(u)) urls.push(u)
          if (urls.length >= 8) break
        }
        if (urls.length >= 8) break
      }
    } catch {
      /* 换下一个关键词 */
    }
  }
  // 百科 CDN（bkimg.cdn.bcebos.com）为官方画像，优先尝试
  urls.sort((a, b) => Number(b.includes('bkimg.cdn.bcebos.com')) - Number(a.includes('bkimg.cdn.bcebos.com')))
  return urls
}

const EXT_BY_TYPE: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/svg+xml': '.svg'
}

const THUMB_SIZE = 200 // 头像最大显示 88px，200px 覆盖 2x 高分屏
const WEBP_QUALITY = 82

/** 原始（未裁切）头像目录：供手动微调在原图上重新裁切，避免在 200px 缩略图上二次裁切 */
function portraitsOrigDir(): string {
  return path.join(portraitsDir(), 'orig')
}

/**
 * 保存原始头像（尽力而为）：手动微调时在原图上重新裁切，避免在缩略图上二次裁切丢画质。
 * 只存小于 4MB 的有效图片，失败不影响取头像主流程。
 */
function saveOriginal(figureId: string, data: Buffer): void {
  try {
    const dir = portraitsOrigDir()
    fs.mkdirSync(dir, { recursive: true })
    const file = `${figureId.replace(/[^a-zA-Z0-9_-]/g, '_')}.img`
    fs.writeFileSync(path.join(dir, file), data)
    // 镜像备份（best-effort）
    try {
      const bakDir = path.join(portraitsBakDir(), 'orig')
      fs.mkdirSync(bakDir, { recursive: true })
      fs.copyFileSync(path.join(dir, file), path.join(bakDir, file))
    } catch {
      /* 备份失败忽略 */
    }
  } catch {
    /* 原图保存失败不阻塞 */
  }
}

/** 读取原始头像（不存在返回 null） */
function readOriginal(figureId: string): Buffer | null {
  const file = `${figureId.replace(/[^a-zA-Z0-9_-]/g, '_')}.img`
  for (const dir of [portraitsOrigDir(), path.join(portraitsBakDir(), 'orig')]) {
    try {
      const p = path.join(dir, file)
      if (fs.existsSync(p)) return fs.readFileSync(p)
    } catch {
      /* 尝试下一个 */
    }
  }
  return null
}

/** 原始头像 data URL（供裁切对话框预览全图）；无原图时退回当前缓存缩略图 */
export function getPortraitOriginal(figureId: string): string | null {
  ensurePortraits()
  const orig = readOriginal(figureId)
  if (orig) {
    const isPng = orig.length > 8 && orig[0] === 0x89 && orig[1] === 0x50
    const isGif = orig.length > 6 && orig[0] === 0x47 && orig[1] === 0x49
    const mime = isPng ? 'image/png' : isGif ? 'image/gif' : 'image/jpeg'
    return `data:${mime};base64,${orig.toString('base64')}`
  }
  const map = readMap()
  const file = map[figureId]
  if (!file) return null
  try {
    const buf = fs.readFileSync(path.join(portraitsDir(), file))
    const ext = path.extname(file).toLowerCase()
    const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : ext === '.gif' ? 'image/gif' : 'image/jpeg'
    return `data:${mime};base64,${buf.toString('base64')}`
  } catch {
    return null
  }
}

/**
 * 智能裁切（领域启发式）：
 * 中国历史人物图多为立轴全身画像——脸稳定位于画面上部（约 10%~25% 高度、水平居中）。
 * 因此：竖长图（h ≥ 1.35w）取顶部稍下区域保证头肩入框；其余用视觉显著性（attention）。
 */
async function smartThumb(buf: Buffer, adjust?: CropAdjust): Promise<Buffer> {
  if (adjust) {
    // 手动微调：与渲染端预览共用 computeCropRect（所见即所得）
    const meta = await sharp(buf).metadata()
    const w = meta.width ?? THUMB_SIZE
    const h = meta.height ?? THUMB_SIZE
    const { left, top, size } = computeCropRect(w, h, adjust)
    return sharp(buf)
      .extract({ left, top, width: size, height: size })
      .resize(THUMB_SIZE, THUMB_SIZE, { fit: 'cover' })
      .webp({ quality: WEBP_QUALITY })
      .toBuffer()
  }

  const meta = await sharp(buf).metadata()
  const w = meta.width ?? 0
  const h = meta.height ?? 0
  const ratio = w > 0 ? h / w : 1

  if (ratio >= 1.35) {
    // 立轴全身画像：裁短边宽的方形窗口，顶部略下移（脸约在上部 10%~25%）
    const size = Math.min(w, h)
    const top = Math.round(h * 0.04) // 留出帽子/发髻
    const left = Math.round((w - size) / 2)
    return sharp(buf)
      .extract({
        left: Math.min(left, Math.max(w - size, 0)),
        top: Math.min(top, Math.max(h - size, 0)),
        width: size,
        height: size
      })
      .resize(THUMB_SIZE, THUMB_SIZE, { fit: 'cover' })
      .webp({ quality: WEBP_QUALITY })
      .toBuffer()
  }

  // 半身像/横图：视觉显著性
  return sharp(buf)
    .resize(THUMB_SIZE, THUMB_SIZE, { fit: 'cover', position: 'attention' })
    .webp({ quality: WEBP_QUALITY })
    .toBuffer()
}

/** 兼容旧引用 */
const toThumb = smartThumb

// ---------- 对外能力 ----------

/** 已缓存头像表：figureId → data URL（渲染进程直接用于 <img>） */
export function getPortraitMap(): Record<string, string> {
  ensurePortraits()
  const map = readMap()
  const out: Record<string, string> = {}
  for (const [figureId, file] of Object.entries(map)) {
    try {
      const full = path.join(portraitsDir(), file)
      const buf = fs.readFileSync(full)
      const ext = path.extname(file).toLowerCase()
      const mime =
        ext === '.png'
          ? 'image/png'
          : ext === '.webp'
            ? 'image/webp'
            : ext === '.gif'
              ? 'image/gif'
              : ext === '.svg'
                ? 'image/svg+xml'
                : 'image/jpeg'
      out[figureId] = `data:${mime};base64,${buf.toString('base64')}`
    } catch {
      /* 单个文件损坏忽略 */
    }
  }
  return out
}

/** 为单个人物获取头像：维基 → 百度百科 → 必应图片（多候选依次尝试，支持备选称谓） */
export async function fetchPortrait(
  figureId: string,
  name: string,
  altNames: string[] = []
): Promise<{ success: boolean; message: string }> {
  ensurePortraits()
  const map = readMap()
  if (map[figureId]) return { success: true, message: '已有头像' }

  // 候选图片来源（按优先级）
  const candidates: string[] = []
  const wiki = await imageUrlFromWiki(name)
  if (wiki) candidates.push(wiki)
  const baike = await imageUrlFromBaike(name)
  if (baike) candidates.push(baike)
  candidates.push(...(await imageUrlsFromBing(name, altNames)))

  if (candidates.length === 0) {
    return { success: false, message: `未找到「${name}」的头像（维基/百科/必应均失败）` }
  }

  let lastError = ''
  for (const imageUrl of candidates.slice(0, 5)) {
    try {
      const { data, contentType } = await httpGet(imageUrl, 15000)
      const ext = EXT_BY_TYPE[contentType]
      if (!ext || !contentType.startsWith('image/') || data.length < 1024) {
        lastError = `非图片或过小（${contentType}）`
        continue
      }
      // 压缩为 200px 方形缩略图 WebP（原图几百 KB → 约 10KB）
      let thumb: Buffer
      try {
        thumb = await toThumb(data)
      } catch {
        thumb = data // 个别图（如动图/CMYK）压缩失败时退回原图
      }
      fs.mkdirSync(portraitsDir(), { recursive: true })
      const file = `${figureId.replace(/[^a-zA-Z0-9_-]/g, '_')}.webp`
      fs.writeFileSync(path.join(portraitsDir(), file), thumb)
      // 保存原始图，供手动微调时在原图上重新裁切（避免在缩略图上二次裁切）
      saveOriginal(figureId, data)
      // 镜像备份到 %APPDATA% 安全区
      try {
        fs.mkdirSync(portraitsBakDir(), { recursive: true })
        fs.copyFileSync(path.join(portraitsDir(), file), path.join(portraitsBakDir(), file))
      } catch {
        /* 备份失败不阻塞 */
      }
      map[figureId] = file
      writeMap(map)
      return { success: true, message: `已获取「${name}」的头像` }
    } catch (e) {
      lastError = String(e)
    }
  }
  return { success: false, message: `下载「${name}」头像失败：${lastError}` }
}

/** 手动微调保存：优先在原图上按 (x, y, zoom) 重新裁切；无原图时退回在当前图上裁切 */
export async function recropPortrait(
  figureId: string,
  adjust: CropAdjust
): Promise<{ success: boolean; message: string }> {
  try {
    ensurePortraits()
    const map = readMap()
    const file = map[figureId]
    if (!file) return { success: false, message: '该人物暂无缓存头像' }
    const orig = readOriginal(figureId)
    const buf = orig ?? fs.readFileSync(path.join(portraitsDir(), file))
    const thumb = await smartThumb(buf, adjust)
    const newFile = `${figureId.replace(/[^a-zA-Z0-9_-]/g, '_')}.webp`
    fs.writeFileSync(path.join(portraitsDir(), newFile), thumb)
    try {
      fs.mkdirSync(portraitsBakDir(), { recursive: true })
      fs.copyFileSync(path.join(portraitsDir(), newFile), path.join(portraitsBakDir(), newFile))
    } catch {
      /* 备份失败忽略 */
    }
    if (newFile !== file) fs.rmSync(path.join(portraitsDir(), file), { force: true })
    map[figureId] = newFile
    writeMap(map)
    return { success: true, message: '头像已更新' }
  } catch (e) {
    return { success: false, message: `调整失败：${String(e)}` }
  }
}

/** 清空全部缓存头像（重新智能获取前调用） */
export function clearPortraits(): void {
  for (const dir of [portraitsDir(), portraitsBakDir()]) {
    try {
      fs.rmSync(dir, { recursive: true, force: true })
    } catch {
      /* 忽略 */
    }
  }
}

/**
 * 存量头像瘦身（幂等，后台执行）：把 >25KB 或非 WebP 的缓存图压缩为 200px WebP，
 * 更新 map、删除原文件并同步镜像；完成后向渲染进程广播 portraits:updated。
 */
let compacted = false

export function compactPortraitsInBackground(): void {
  if (compacted) return
  compacted = true
  void (async () => {
    try {
      ensurePortraits()
      const dir = portraitsDir()
      const map = readMap()
      let changed = 0
      for (const file of fs.readdirSync(dir)) {
        if (file === 'map.json' || !/\.(jpe?g|png|gif|webp)$/i.test(file)) continue
        const full = path.join(dir, file)
        const stat = fs.statSync(full)
        if (stat.size <= 25 * 1024 && file.endsWith('.webp')) continue // 已是缩略图
        try {
          const thumb = await toThumb(fs.readFileSync(full))
          if (thumb.length >= stat.size && file.endsWith('.webp')) continue // 压不小就不动
          const newFile = file.replace(/\.[^.]+$/, '') + '.webp'
          fs.writeFileSync(path.join(dir, newFile), thumb)
          // 更新 map 中指向该文件的所有键
          for (const [k, v] of Object.entries(map)) {
            if (v === file) map[k] = newFile
          }
          if (newFile !== file) fs.rmSync(full, { force: true })
          changed++
        } catch {
          /* 单文件失败跳过 */
        }
        await new Promise((r) => setImmediate(r))
      }
      if (changed > 0) {
        writeMap(map)
        // 镜像目录同步：补拷新文件、清理已不引用的旧文件
        try {
          mergeFromTo(dir, portraitsBakDir())
          const inUse = new Set(Object.values(map))
          for (const file of fs.readdirSync(portraitsBakDir())) {
            if (file !== 'map.json' && !inUse.has(file)) {
              fs.rmSync(path.join(portraitsBakDir(), file), { force: true })
            }
          }
        } catch {
          /* 忽略 */
        }
        console.log(`存量头像瘦身完成：${changed} 张`)
        for (const win of BrowserWindow.getAllWindows()) {
          if (!win.isDestroyed()) win.webContents.send('portraits:updated', { changed })
        }
      }
    } catch (e) {
      console.warn(`存量头像瘦身失败：${String(e)}`)
    }
  })()
}

/** 批量获取（逐个串行，避免限流），通过 onProgress 回调上报进度 */
export async function fetchPortraitAll(
  figures: { id: string; name: string; alts?: string[] }[],
  onProgress: (done: number, total: number, current: string) => void
): Promise<{ done: number; failed: number; failedNames: string[] }> {
  const map = readMap()
  const pending = figures.filter((f) => !map[f.id])
  const total = pending.length
  let done = 0
  let failed = 0
  const failedNames: string[] = []

  for (const f of pending) {
    onProgress(done, total, f.name)
    const r = await fetchPortrait(f.id, f.name, f.alts ?? [])
    if (r.success) done++
    else {
      failed++
      failedNames.push(f.name)
    }
    await new Promise((res) => setTimeout(res, 300)) // 礼貌间隔
  }
  onProgress(total, total, '')
  return { done, failed, failedNames }
}
