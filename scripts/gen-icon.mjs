/**
 * 生成应用图标 build/icon.ico（纯 Node 实现：手工构造 PNG → 封装为 ICO）
 * 造型：翻开的中国史书 —— 米白双页 + 墨色文字行 + 中缝朱砂书签丝带，深墨底 + 鎏金内框
 */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const outDir = path.join(__dirname, '..', 'build')
fs.mkdirSync(outDir, { recursive: true })

// ---------- PNG 构造 ----------
const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c >>> 0
  }
  return table
})()

function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const out = Buffer.alloc(8 + data.length + 4)
  out.writeUInt32BE(data.length, 0)
  out.write(type, 4, 'ascii')
  data.copy(out, 8)
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length)
  return out
}

/** 点在圆角矩形内 */
function inRoundedRect(x, y, x0, y0, x1, y1, r) {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false
  const cx = Math.max(x0 + r, Math.min(x, x1 - r))
  const cy = Math.max(y0 + r, Math.min(y, y1 - r))
  const dx = x - cx
  const dy = y - cy
  return dx * dx + dy * dy <= r * r
}

/** 线性插值 */
function lerp(a, b, t) {
  return a + (b - a) * t
}

function makePng(size) {
  const S = size / 256 // 相对比例
  const px = new Uint8Array(size * size * 4)

  const ink = [21, 21, 28] // 深墨底
  const gold = [201, 160, 99] // 鎏金
  const paper = [232, 228, 218] // 米白纸页
  const text = [138, 138, 154] // 淡墨文字
  const red = [192, 57, 43] // 朱砂

  const set = (x, y, [r, g, b], a = 255) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return
    const i = (Math.round(y) * size + Math.round(x)) * 4
    px[i] = r
    px[i + 1] = g
    px[i + 2] = b
    px[i + 3] = a
  }

  // —— 坐标（以 256 为基准乘 S）——
  const M = 20 * S // 底块外边距
  const R = 44 * S // 底块圆角
  const frameOut = 26 * S // 金框外缩
  const frameW = 2.5 * S // 金框线宽

  // 书页几何（左页，右页镜像）
  const pageOutX = 48 * S // 外缘
  const pageInX = 122 * S // 内缘
  const topOutY = 74 * S // 顶边外端 y
  const topInY = 88 * S // 顶边内端 y
  const botInY = 196 * S // 底边内端 y
  const botOutY = 212 * S // 底边外端 y

  // 书签丝带
  const ribX0 = 122 * S
  const ribX1 = 134 * S
  const ribTop = 120 * S // 从书页中部开始（被页面盖住的上半部分看不出）
  const ribBot = 236 * S
  const notchY = 224 * S // 底部 V 形缺口起点

  const c0 = size / 2

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // 1. 深墨圆角底
      if (!inRoundedRect(x, y, M, M, size - 1 - M, size - 1 - M, R)) {
        set(x, y, [0, 0, 0], 0)
        continue
      }

      // 2. 鎏金内框
      const f0 = M + frameOut
      const f1 = size - 1 - M - frameOut
      const onFrame =
        inRoundedRect(x, y, f0, f0, f1, f1, R - 16 * S) &&
        !inRoundedRect(x, y, f0 + frameW, f0 + frameW, f1 - frameW, f1 - frameW, R - 16 * S - frameW)

      // 3. 书页判定（左页或右页；右页用全宽镜像坐标）
      const mirror = size - 1 - x
      let inPage = false
      let isLeft = true
      for (const [xx, left] of [
        [x, true],
        [mirror, false]
      ]) {
        if (xx >= pageOutX && xx <= pageInX) {
          if (y >= topOutY && y <= botOutY) {
            // 顶部斜边：y ∈ [topOutY, topInY]，内缘从 pageOutX → pageInX
            if (y <= topInY) {
              const t = (y - topOutY) / (topInY - topOutY)
              const limit = lerp(pageOutX, pageInX, t)
              if (xx <= limit) {
                inPage = true
                isLeft = left
                break
              }
            }
            // 底部斜边：y ∈ [botInY, botOutY]，内缘从 pageInX → pageOutX
            else if (y >= botInY) {
              const t = (y - botInY) / (botOutY - botInY)
              const limit = lerp(pageInX, pageOutX, t)
              if (xx <= limit) {
                inPage = true
                isLeft = left
                break
              }
            }
            // 中段：y ∈ [topInY, botInY] 全宽
            else {
              inPage = true
              isLeft = left
              break
            }
          }
        }
      }

      // 4. 书签丝带（在中缝，画在书页之上）
      const inRibbon = x >= ribX0 - 1 && x <= ribX1 && y >= ribTop && y <= ribBot
      let ribbonNotch = false
      if (inRibbon && y > notchY) {
        // V 形缺口：越往下缺口越宽
        const t = (y - notchY) / (ribBot - notchY)
        const halfW = t * (ribX1 - ribX0) * 0.4
        if (x > c0 - halfW && x < c0 + halfW) ribbonNotch = true
      }

      // 绘制顺序：底色 → 金框 → 书页 → 文字行 → 丝带
      if (inRibbon && !ribbonNotch && inRoundedRect(x, y, M, M, size - 1 - M, size - 1 - M, R)) {
        set(x, y, red)
        continue
      }

      if (inPage) {
        set(x, y, paper)
        continue
      }

      if (onFrame) {
        set(x, y, gold)
        continue
      }

      set(x, y, ink)
    }
  }

  // 5. 文字行（画在书页上，避免与丝带重叠）
  const lineT = Math.max(1, 3 * S)
  const lineXs = [56 * S, 104 * S] // 行首/行尾（页面内缩）
  const lineYs = [110 * S, 132 * S, 154 * S]
  for (const ly of lineYs) {
    for (const [x0, x1, yy] of [
      [lineXs[0], lineXs[1], ly],
      [size - 1 - lineXs[1], size - 1 - lineXs[0], ly]
    ]) {
      for (let x = x0; x <= x1; x++) {
        for (let t = 0; t < lineT; t++) {
          set(x, yy + t, text)
        }
      }
    }
  }

  // RGBA → PNG
  const raw = Buffer.alloc(size * (size * 4 + 1))
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0
    Buffer.from(px.buffer, y * size * 4, size * 4).copy(raw, y * (size * 4 + 1) + 1)
  }

  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ])
}

// ---------- ICO 封装 ----------
const sizes = [256, 48, 32, 16]
const pngs = sizes.map((s) => makePng(s))

const header = Buffer.alloc(6)
header.writeUInt16LE(0, 0)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(sizes.length, 4)

const dirLen = 16 * sizes.length
let offset = 6 + dirLen
const entries = []
for (let i = 0; i < sizes.length; i++) {
  const s = sizes[i]
  const e = Buffer.alloc(16)
  e[0] = s === 256 ? 0 : s
  e[1] = s === 256 ? 0 : s
  e[2] = 0
  e[3] = 0
  e.writeUInt16LE(1, 4)
  e.writeUInt16LE(32, 6)
  e.writeUInt32LE(pngs[i].length, 8)
  e.writeUInt32LE(offset, 12)
  offset += pngs[i].length
  entries.push(e)
}

const ico = Buffer.concat([header, ...entries, ...pngs])
fs.writeFileSync(path.join(outDir, 'icon.ico'), ico)
fs.writeFileSync(path.join(outDir, 'icon.png'), makePng(256))
fs.writeFileSync(path.join(outDir, 'icon-preview.png'), makePng(256))
console.log(`✓ 新图标已生成: build/icon.ico (${(ico.length / 1024).toFixed(1)} KB)`)
