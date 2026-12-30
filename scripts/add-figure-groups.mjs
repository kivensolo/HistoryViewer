/**
 * 朝代人物志分类注入（幂等）：
 *   把 scripts/data/figure-groups-*.mjs 里的分类配置写入各数据包 dynasties*.json 的 figureGroups 字段。
 *   - resources/data/china/dynasties.json / dynasties-2.json（按朝代所在文件自动定位）
 *   - resources/data/china-modern/dynasties.json
 * 已有 figureGroups 的朝代默认保留（可能手工改过），--force 才覆盖。
 * 用法：node scripts/add-figure-groups.mjs [--force]
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { GROUPS } from './data/figure-groups.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dataRoot = path.join(__dirname, '..', 'resources', 'data')
const force = process.argv.includes('--force')

/** 数据包 → dynasties 文件列表（按序查找） */
const PACK_FILES = {
  china: ['dynasties.json', 'dynasties-2.json'],
  'china-modern': ['dynasties.json']
}

/** 找到 JSON 文本中某个朝代对象的 [start, end)（按大括号配对），用于文本级注入、避免整文件重排 */
function findObjectSpan(text, dynId) {
  const idMark = `"id": "${dynId}"`
  const idIdx = text.indexOf(idMark)
  if (idIdx < 0) return null
  const start = text.lastIndexOf('{', idIdx)
  let depth = 0
  for (let i = start; i < text.length; i++) {
    const c = text[i]
    if (c === '{') depth++
    else if (c === '}') {
      depth--
      if (depth === 0) return [start, i + 1]
    }
  }
  return null
}

const indent = (s, n) => s.replace(/\n/g, '\n' + ' '.repeat(n))

/** 在朝代对象中写入/替换 figureGroups 字段，返回 [新文本, 是否有改动] */
function applyGroups(text, dynId, groups) {
  const span = findObjectSpan(text, dynId)
  if (!span) return [null, false]
  const [start, end] = span
  const obj = text.slice(start, end)

  if (obj.includes('"figureGroups"')) {
    if (!force) return [text, false]
    // 文本级替换旧 figureGroups 字段（保持其余字段原有排版）
    const rel = obj.indexOf('"figureGroups"')
    const fieldStart = obj.lastIndexOf(',', rel)
    const bracketStart = obj.indexOf('[', rel)
    let depth = 0
    let bracketEnd = -1
    for (let i = bracketStart; i < obj.length; i++) {
      if (obj[i] === '[') depth++
      else if (obj[i] === ']') {
        depth--
        if (depth === 0) {
          bracketEnd = i + 1
          break
        }
      }
    }
    if (fieldStart >= 0 && bracketEnd > 0) {
      const newField = ',\n    "figureGroups": ' + indent(JSON.stringify(groups, null, 2), 4)
      const newObj = obj.slice(0, fieldStart) + newField + obj.slice(bracketEnd)
      return [text.slice(0, start) + newObj + text.slice(end), true]
    }
    return [text, false]
  }

  // 在对象末尾（闭合 } 之前）追加 figureGroups 字段
  const closeIdx = end - 1
  const beforeClose = text.slice(0, closeIdx).replace(/\s+$/, '')
  const insert = ',\n    "figureGroups": ' + indent(JSON.stringify(groups, null, 2), 4)
  return [beforeClose + insert + '\n  ' + text.slice(closeIdx), true]
}

for (const [pack, dynGroups] of Object.entries(GROUPS)) {
  const files = PACK_FILES[pack] ?? ['dynasties.json']
  let totalTouched = 0
  for (const file of files) {
    const p = path.join(dataRoot, pack, file)
    if (!fs.existsSync(p)) continue
    let text = fs.readFileSync(p, 'utf-8')
    let touched = 0
    for (const [dynId, groups] of Object.entries(dynGroups)) {
      const [next, changed] = applyGroups(text, dynId, groups)
      if (next === null) continue // 该朝代不在本文件
      if (!changed) {
        console.log(`${pack}/${dynId}: 已有 figureGroups，保留（--force 覆盖）`)
        continue
      }
      text = next
      touched++
    }
    if (touched > 0) fs.writeFileSync(p, text)
    totalTouched += touched
    if (touched > 0) console.log(`${pack}/${file}: 注入 ${touched} 个朝代的 figureGroups`)
  }
  const missing = Object.keys(dynGroups).filter(
    (dynId) =>
      !files.some((f) => {
        const p = path.join(dataRoot, pack, f)
        return fs.existsSync(p) && fs.readFileSync(p, 'utf-8').includes(`"id": "${dynId}"`)
      })
  )
  for (const m of missing) console.warn(`跳过：${pack} 包中不存在朝代 ${m}`)
  console.log(`${pack}: 共注入 ${totalTouched} 个朝代`)
}
