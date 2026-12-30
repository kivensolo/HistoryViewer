/**
 * 数据包一致性校验脚本（开发时使用）
 * 用法：node scripts/check-data.mjs [packDir=resources/data/china]
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = process.argv[2] ?? path.join(__dirname, '..', 'resources', 'data', 'china')

const files = fs.readdirSync(root).filter((f) => f.endsWith('.json')).sort()
const collections = { dynasties: [], figures: [], events: [], relationships: [], media: [] }

let meta = null
for (const file of files) {
  const data = JSON.parse(fs.readFileSync(path.join(root, file), 'utf-8'))
  if (file === 'meta.json') {
    meta = data
    continue
  }
  for (const key of Object.keys(collections)) {
    if (file === `${key}.json` || file.startsWith(`${key}-`)) {
      collections[key].push(...data)
    }
  }
}

const errors = []
const warn = (msg) => errors.push(msg)

if (!meta?.id || !meta?.name) warn('meta.json 缺少 id/name')

const dynIds = new Set(collections.dynasties.map((d) => d.id))
const figIds = new Set(collections.figures.map((f) => f.id))
const figById = new Map(collections.figures.map((f) => [f.id, f]))

// 重复 id
for (const [key, arr] of Object.entries(collections)) {
  const ids = new Set(arr.map((x) => x.id).filter(Boolean))
  if (ids.size !== arr.filter((x) => x.id).length) warn(`${key} 存在重复 id`)
}

// dynasties
for (const d of collections.dynasties) {
  for (const field of ['id', 'name', 'startYear', 'endYear', 'color', 'description']) {
    if (d[field] === undefined) warn(`朝代 ${d.name ?? d.id} 缺少 ${field}`)
  }
  if (d.founderId && !figIds.has(d.founderId)) warn(`朝代 ${d.name} founderId 不存在: ${d.founderId}`)
  if (d.parentDynastyId && !dynIds.has(d.parentDynastyId)) warn(`朝代 ${d.name} parentDynastyId 不存在: ${d.parentDynastyId}`)
  for (const e of d.emperors ?? []) {
    if (e.figureId && !figIds.has(e.figureId)) warn(`朝代 ${d.name} 君主 ${e.name} figureId 不存在: ${e.figureId}`)
  }
  for (const g of d.figureGroups ?? []) {
    if (!g.name) warn(`朝代 ${d.name} 存在未命名的 figureGroups 分类`)
    if (!Array.isArray(g.members) || g.members.length === 0) warn(`朝代 ${d.name} 人物志分类 ${g.name} 没有成员`)
    for (const m of g.members ?? []) {
      if (!figIds.has(m.figureId)) {
        warn(`朝代 ${d.name} 人物志分类 ${g.name} figureId 不存在: ${m.figureId}`)
      } else {
        const f = figById.get(m.figureId)
        if (!f.dynastyIds?.includes(d.id)) warn(`朝代 ${d.name} 人物志分类 ${g.name} 人物 ${f.name} 未挂靠该朝代`)
      }
    }
  }
}

// figures
for (const f of collections.figures) {
  if (!f.id || !f.name || !Array.isArray(f.roles) || f.roles.length === 0) {
    warn(`人物 ${f.name ?? f.id} 缺少 id/name/roles`)
  }
  for (const d of f.dynastyIds ?? []) {
    if (!dynIds.has(d)) warn(`人物 ${f.name} 引用不存在朝代: ${d}`)
  }
}

// events
for (const e of collections.events) {
  if (!e.id || !e.name || typeof e.year !== 'number' || !e.description) {
    warn(`事件 ${e.name ?? e.id} 缺少字段`)
  }
  if (!dynIds.has(e.dynastyId)) warn(`事件 ${e.name} 引用不存在朝代: ${e.dynastyId}`)
  if (e.importance !== undefined && ![1, 2, 3].includes(e.importance)) warn(`事件 ${e.name} importance 非法: ${e.importance}`)
  for (const p of e.participants ?? []) {
    if (!figIds.has(p.figureId)) warn(`事件 ${e.name} 参与者不存在: ${p.figureId}`)
  }
}

// relationships
for (const r of collections.relationships) {
  if (!figIds.has(r.fromFigureId)) warn(`关系引用不存在人物: ${r.fromFigureId}`)
  if (!figIds.has(r.toFigureId)) warn(`关系引用不存在人物: ${r.toFigureId}`)
  if (r.fromFigureId === r.toFigureId) warn(`关系自指: ${r.fromFigureId}`)
}

// media
for (const m of collections.media) {
  if (!m.id || !m.title || typeof m.year !== 'number' || !m.description) {
    warn(`影视 ${m.title ?? m.id} 缺少字段`)
  }
  for (const d of m.dynastyIds ?? []) {
    if (!dynIds.has(d)) warn(`影视《${m.title}》引用不存在朝代: ${d}`)
  }
  for (const c of m.characterMappings ?? []) {
    if (c.figureId && !figIds.has(c.figureId)) warn(`影视《${m.title}》人物 ${c.mediaCharacter} 引用不存在人物: ${c.figureId}`)
    if (!['真实人物', '化名改编', '综合原型', '虚构人物'].includes(c.matchType)) {
      warn(`影视《${m.title}》人物 ${c.mediaCharacter} matchType 非法: ${c.matchType}`)
    }
  }
}

// 统计
const withMedia = new Set()
for (const m of collections.media) for (const c of m.characterMappings ?? []) if (c.figureId) withMedia.add(c.figureId)
const noRelFigures = collections.figures.filter(
  (f) => !collections.relationships.some((r) => r.fromFigureId === f.id || r.toFigureId === f.id)
)
const totalMappings = collections.media.reduce((n, m) => n + (m.characterMappings?.length ?? 0), 0)

console.log('=== 数据包统计 ===')
console.log(`数据包: ${meta.name}（${meta.id}）`)
console.log(`朝代: ${collections.dynasties.length} | 人物: ${collections.figures.length} | 事件: ${collections.events.length}`)
console.log(`人物关系: ${collections.relationships.length} | 影视作品: ${collections.media.length} | 剧中人物对照: ${totalMappings}`)
console.log(`出现在影视作品中的人物: ${withMedia.size}`)
console.log(`无任何人物关系的人物（${noRelFigures.length}）: ${noRelFigures.map((f) => f.name).join('、') || '无'}`)

if (errors.length) {
  console.log(`\n✘ 发现 ${errors.length} 个问题:`)
  for (const e of errors) console.log(`  - ${e}`)
  process.exit(1)
} else {
  console.log('\n✔ 数据包校验通过，无引用错误')
}
