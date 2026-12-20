/**
 * 事件历史背景注入（幂等）：
 *   resources/data/<pack>/events-*.json ← background（历史背景：事件发生前的时代环境与直接起因）
 * 字段插在 description 之后，使阅读顺序为「背景 → 经过 → 影响」。
 * 已有 background 的事件默认保留（可能是手工修改过的内容），--force 才覆盖。
 * 用法：node scripts/add-event-background.mjs [--force]
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { EVENT_BG_XIANQIN } from './data/event-bg-xianqin.mjs'
import { EVENT_BG_QINHAN } from './data/event-bg-qinhan.mjs'
import { EVENT_BG_3KINGDOMS } from './data/event-bg-3kingdoms.mjs'
import { EVENT_BG_SUITANG } from './data/event-bg-suitang.mjs'
import { EVENT_BG_SONGYUAN } from './data/event-bg-songyuan.mjs'
import { EVENT_BG_MINGQING } from './data/event-bg-mingqing.mjs'
import { EVENT_BG_MODERN } from './data/event-bg-modern.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dataRoot = path.join(__dirname, '..', 'resources', 'data')
const force = process.argv.includes('--force')

/** 数据包 → 该包全部事件的背景表 */
const BG = {
  china: {
    ...EVENT_BG_XIANQIN,
    ...EVENT_BG_QINHAN,
    ...EVENT_BG_3KINGDOMS,
    ...EVENT_BG_SUITANG,
    ...EVENT_BG_SONGYUAN,
    ...EVENT_BG_MINGQING
  },
  'china-modern': { ...EVENT_BG_MODERN }
}

/** 在 description 之后插入 background（保持「背景 → 经过 → 影响」的字段顺序） */
function withBackground(event, background) {
  const { background: _old, ...rest } = event
  const out = {}
  let inserted = false
  for (const [key, value] of Object.entries(rest)) {
    out[key] = value
    if (key === 'description') {
      out.background = background
      inserted = true
    }
  }
  if (!inserted) out.background = background
  return out
}

let filled = 0
let filesWritten = 0
const missing = []

for (const [pack, bg] of Object.entries(BG)) {
  const dir = path.join(dataRoot, pack)
  const used = new Set()

  for (const file of fs.readdirSync(dir)
    .filter((f) => /^events.*\.json$/.test(f))
    .sort()) {
    const full = path.join(dir, file)
    const raw = fs.readFileSync(full, 'utf-8')
    const list = JSON.parse(raw)

    const next = list.map((e) => {
      const text = bg[e.id]
      if (!text) {
        missing.push(`${pack}/${file}: ${e.id} ${e.name}`)
        return e
      }
      used.add(e.id)
      if (!force && e.background) return e
      if (e.background !== text) filled++
      return withBackground(e, text)
    })

    const out = JSON.stringify(next, null, 2)
    if (out !== raw.replace(/\r\n/g, '\n')) {
      // 沿用原文件的行尾风格（Windows 工作区为 CRLF）
      fs.writeFileSync(full, raw.includes('\r\n') ? out.replace(/\n/g, '\r\n') : out, 'utf-8')
      filesWritten++
      console.log(`已写入 ${pack}/${file}`)
    }
  }

  const unused = Object.keys(bg).filter((id) => !used.has(id))
  if (unused.length) console.warn(`背景表中有未匹配的 id（${pack}）：${unused.join('、')}`)
}

console.log(`本次补充背景 ${filled} 个事件，写入 ${filesWritten} 个文件`)
if (missing.length) {
  console.warn(`有 ${missing.length} 个事件缺少背景：`)
  for (const m of missing) console.warn('  ' + m)
}
