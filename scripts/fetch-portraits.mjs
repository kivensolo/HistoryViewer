/**
 * 离线批量获取人物头像（开发/修复工具）
 * 与 src/main/portraits.ts 相同的三源链路 + 智能裁切（立轴画像面部居中），写入应用 portraits 缓存目录。
 * 用法：node scripts/fetch-portraits.mjs [packDir=resources/data/china] [targetDir] [--refetch]
 */
import fs from 'node:fs'
import path from 'node:path'
import https from 'node:https'
import http from 'node:http'
import sharp from 'sharp'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const packDir = process.argv[2] ?? path.join(__dirname, '..', 'resources', 'data', 'china')

// 默认写入旧版 userData 目录（新版启动时会自动合并迁移）
const targetDir =
  process.argv[3] ?? path.join(process.env.APPDATA ?? '', 'shijian-history', 'portraits')

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'

function httpGet(url, timeoutMs, redirects = 3) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('http://') ? http : https
    const req = client.get(
      url,
      { headers: { 'User-Agent': UA, 'Accept-Language': 'zh-CN,zh;q=0.9' }, timeout: timeoutMs },
      (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume()
          if (redirects <= 0) return reject(new Error('重定向过多'))
          return resolve(httpGet(new URL(res.headers.location, url).toString(), timeoutMs, redirects - 1))
        }
        if (res.statusCode !== 200) {
          res.resume()
          return reject(new Error(`HTTP ${res.statusCode}`))
        }
        const chunks = []
        res.on('data', (c) => {
          chunks.push(c)
          if (chunks.reduce((n, x) => n + x.length, 0) > 4 * 1024 * 1024) req.destroy()
        })
        res.on('end', () => resolve({ data: Buffer.concat(chunks), contentType: (res.headers['content-type'] ?? '').split(';')[0] }))
        res.on('error', reject)
      }
    )
    req.on('timeout', () => { req.destroy(); reject(new Error('超时')) })
    req.on('error', reject)
  })
}

async function bingUrls(name) {
  try {
    const html = (await httpGet(`https://cn.bing.com/images/search?q=${encodeURIComponent(`${name} 画像`)}&form=HDRSC2&first=1`, 10000)).data.toString('utf-8')
    const urls = []
    const re = /murl&quot;:&quot;(https?:[^&]+)&quot;/g
    let m
    while ((m = re.exec(html)) !== null && urls.length < 8) {
      if (!urls.includes(m[1])) urls.push(m[1])
    }
    urls.sort((a, b) => Number(b.includes('bkimg.cdn.bcebos.com')) - Number(a.includes('bkimg.cdn.bcebos.com')))
    return urls
  } catch {
    return []
  }
}

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' }
const THUMB = 200

/** 智能裁切：竖长立轴画像取上部（脸在 10%~25% 高度），其余视觉显著性 */
async function smartThumb(buf) {
  const meta = await sharp(buf).metadata()
  const w = meta.width ?? 0
  const h = meta.height ?? 0
  if (w > 0 && h / w >= 1.35) {
    const size = Math.min(w, h)
    const top = Math.round(h * 0.04)
    const left = Math.round((w - size) / 2)
    return sharp(buf)
      .extract({ left: Math.min(left, Math.max(w - size, 0)), top: Math.min(top, Math.max(h - size, 0)), width: size, height: size })
      .resize(THUMB, THUMB, { fit: 'cover' })
      .webp({ quality: 82 })
      .toBuffer()
  }
  return sharp(buf).resize(THUMB, THUMB, { fit: 'cover', position: 'attention' }).webp({ quality: 82 }).toBuffer()
}

// 读取数据包人物
const figures = []
for (const f of fs.readdirSync(packDir).sort()) {
  if (f === 'meta.json' || !f.startsWith('figures')) continue
  const arr = JSON.parse(fs.readFileSync(path.join(packDir, f), 'utf-8'))
  figures.push(...arr.map((x) => ({ id: x.id, name: x.name })))
}

fs.mkdirSync(targetDir, { recursive: true })
const mapFile = path.join(targetDir, 'map.json')
const refetch = process.argv.includes('--refetch')
if (refetch) {
  for (const f of fs.readdirSync(targetDir)) fs.rmSync(path.join(targetDir, f), { force: true })
  console.log('已清空现有缓存（--refetch）')
}
let map = {}
try { map = JSON.parse(fs.readFileSync(mapFile, 'utf-8')) } catch { /* 新建 */ }

let ok = 0
let fail = 0
const failedNames = []
let idx = 0
for (const { id, name } of figures) {
  idx++
  if (map[id]) { ok++; continue }
  const urls = await bingUrls(name)
  let done = false
  for (const u of urls.slice(0, 4)) {
    try {
      const { data, contentType } = await httpGet(u, 15000)
      const ext = EXT[contentType]
      if (ext && data.length > 1024) {
        const thumb = await smartThumb(data)
        fs.writeFileSync(path.join(targetDir, `${id}.webp`), thumb)
        map[id] = `${id}.webp`
        done = true
        break
      }
    } catch { /* 尝试下一候选 */ }
  }
  if (done) ok++
  else { fail++; failedNames.push(name) }
  if (idx % 10 === 0 || idx === figures.length) {
    fs.writeFileSync(mapFile, JSON.stringify(map, null, 2)) // 阶段性保存进度
    console.log(`[${idx}/${figures.length}] 成功 ${ok} 失败 ${fail}`)
  }
  await new Promise((r) => setTimeout(r, 700))
}
fs.writeFileSync(mapFile, JSON.stringify(map, null, 2))
console.log(`\n=== 完成：成功 ${ok} / ${figures.length}，失败 ${fail} ===`)
if (failedNames.length) console.log('失败名单：' + failedNames.join('、'))
