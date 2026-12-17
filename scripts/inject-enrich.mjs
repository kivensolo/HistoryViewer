/**
 * 内容增强注入（幂等）：
 *  - dynasties*.json ← achievements（文明成就）
 *  - figures-*.json  ← assessment（后人评价）
 *  - events-*.json   ← impact（历史影响）
 * 用法：node scripts/inject-enrich.mjs [--force]
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ACHIEVEMENTS } from './data/achievements.mjs'
import { FIG_ASSESS_1 } from './data/fig-assess-1.mjs'
import { FIG_ASSESS_2 } from './data/fig-assess-2.mjs'
import { FIG_ASSESS_3, FIG_ASSESS_4 } from './data/fig-assess-3.mjs'
import { FIG_ASSESS_5, EVENT_IMPACTS } from './data/fig-assess-4.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.join(__dirname, '..', 'resources', 'data', 'china')
const force = process.argv.includes('--force')

const ASSESSMENTS = { ...FIG_ASSESS_1, ...FIG_ASSESS_2, ...FIG_ASSESS_3, ...FIG_ASSESS_4, ...FIG_ASSESS_5 }

function readJson(f) {
  return JSON.parse(fs.readFileSync(path.join(dataDir, f), 'utf-8'))
}
function writeJson(f, data) {
  fs.writeFileSync(path.join(dataDir, f), JSON.stringify(data, null, 2), 'utf-8')
}

let achCount = 0
let asgCount = 0
let impCount = 0
const allFigureIds = []
const missingAssess = []

for (const f of fs.readdirSync(dataDir).sort()) {
  if (f === 'meta.json') continue

  if (f.startsWith('dynasties')) {
    const list = readJson(f)
    for (const d of list) {
      const a = ACHIEVEMENTS[d.id]
      if (a && (force || !d.achievements)) {
        d.achievements = a
        achCount++
      }
    }
    writeJson(f, list)
  } else if (f.startsWith('figures')) {
    const list = readJson(f)
    for (const fig of list) {
      allFigureIds.push(fig.id)
      const a = ASSESSMENTS[fig.id]
      if (a && (force || !fig.assessment)) {
        fig.assessment = a
        asgCount++
      }
      if (!a && !fig.assessment) missingAssess.push(fig.name)
    }
    writeJson(f, list)
  } else if (f.startsWith('events')) {
    const list = readJson(f)
    for (const e of list) {
      const im = EVENT_IMPACTS[e.id]
      if (im && (force || !e.impact)) {
        e.impact = im
        impCount++
      }
    }
    writeJson(f, list)
  }
}

const missingImpact = []
for (const f of fs.readdirSync(dataDir).sort()) {
  if (!f.startsWith('events')) continue
  for (const e of readJson(f)) {
    if (!e.impact) missingImpact.push(e.name)
  }
}

console.log(`成就注入: ${achCount} 朝代 | 评价注入: ${asgCount} 人物 | 影响注入: ${impCount} 事件`)
console.log(`人物总数: ${allFigureIds.length}，缺评价: ${missingAssess.length}${missingAssess.length ? '（' + missingAssess.join('、') + '）' : ''}`)
console.log(`缺影响: ${missingImpact.length}${missingImpact.length ? '（' + missingImpact.join('、') + '）' : ''}`)
