import { app } from 'electron'
import path from 'node:path'
import fs from 'node:fs'
import type { DataPack, DynastyAchievement } from '../shared/types'
import { validatePack } from '../shared/validate'
import { chatCompletion } from './ai-config'

/**
 * AI 数据包生成器：分步让模型产出各集合 → 每步校验/修复 → 组装 → 落盘为导入包。
 * 设计要点：把我们的 TS Schema 压缩成提示词；引用约束（participants/relationships
 * 只能引用已生成人物）显式写明；坐标要求模型按历史地理常识给出（示意级）。
 */

export interface GenerateSpec {
  country: string
  intro: string
  /** 大致规模 */
  figureTarget: number
  eventTarget: number
}

export interface GenProgress {
  step: string
  detail: string
  pct: number // 0-100
}

const SYS = `你是一位严谨的历史学家与数据工程师，为历史学习软件生成结构化数据。要求：
1. 只输出合法 JSON（不要 markdown 代码块包裹、不要注释）。
2. 纪年：负数=公元前（如 -221）。内容须符合主流史学共识；不确定的内容宁缺毋滥或标注在 note 中。
3. id 命名：朝代 d-拼音、人物 f-拼音、事件 e-拼音、影视 m-拼音，仅小写字母数字连字符。
4. 所有引用（figureId/dynastyId/participants/relationships）只能使用本轮已给出或我在上下文中提供的 id，禁止编造。`

function extractJson(text: string): unknown {
  // 容错：剥离 ```json 围栏与前后杂文
  let t = text.trim()
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/)
  if (fence) t = fence[1].trim()
  const start = t.search(/[[{]/)
  if (start > 0) t = t.slice(start)
  return JSON.parse(t)
}

async function genJson(
  prompt: string,
  label: string,
  maxTokens = 8192,
  onDelta?: (n: number) => void,
  signal?: AbortSignal
): Promise<unknown> {
  const out = await chatCompletion(
    [
      { role: 'system', content: SYS },
      { role: 'user', content: prompt }
    ],
    { jsonMode: true, maxTokens, temperature: 0.3, onDelta, signal }
  )
  try {
    return extractJson(out)
  } catch (e) {
    throw new Error(`${label} JSON 解析失败：${String(e).slice(0, 150)}\n模型输出前 300 字：${out.slice(0, 300)}`)
  }
}

/** 从模型返回中稳健提取数组（模型有时会包一层 {figures:[...]}） */
function asArray<T>(x: unknown, keys: string[]): T[] {
  if (Array.isArray(x)) return x as T[]
  if (x && typeof x === 'object') {
    for (const k of keys) {
      const v = (x as Record<string, unknown>)[k]
      if (Array.isArray(v)) return v as T[]
    }
  }
  return []
}

/** 取消控制 */
let abortCtrl: AbortController | null = null
export function cancelGeneration(): void {
  abortCtrl?.abort()
  abortCtrl = null
}

/** 组装完整包 → 校验 →（失败回传模型修复，≤3 轮）→ 落盘 */
export async function generateDataPack(
  spec: GenerateSpec,
  onProgress: (p: GenProgress) => void
): Promise<{ success: boolean; message: string }> {
  abortCtrl = new AbortController()
  const signal = abortCtrl.signal
  const pct = (n: number) => Math.min(99, Math.round(n))
  let pctBase = 0

  // ---------- 1. meta + dynasties ----------
  onProgress({ step: '朝代表', detail: `${spec.country}：时期划分…`, pct: 2 })
  const dynRes = (await genJson(
    `为国家「${spec.country}」生成历史数据包的元信息与朝代表。简介：${spec.intro || '（按主流史学共识）'}。

输出 JSON：
{
  "meta": { "id": "拼音小写", "name": "${spec.country}", "description": "80字内简介", "startYear": 数值, "endYear": 数值 },
  "dynasties": [
    { "id": "d-xxx", "name": "时期名", "startYear": 数, "endYear": 数, "color": "#hex",
      "description": "60字内", "capital": "都城（今地名）",
      "capitalCoord": { "name": "都城（今地名）", "lng": 数, "lat": 数 },
      "territory": [[经度,纬度], ... 8~18个顶点的示意多边形],
      "emperors": [ { "name": "君主名", "eraName": "纪元/年号", "reignStart": 数, "reignEnd": 数 } ] }
  ]
}
规则：8~14 个时期按时间顺序；颜色区分明显；territory 为该时期核心疆域的示意轮廓（大模型按地理常识给点即可，精度示意级）；emperors 列 2~4 位最具代表性的统治者（有则填）。`,
    '朝代表'
  )) as { meta: DataPack['meta']; dynasties: DataPack['dynasties'] }

  const dynasties = dynRes.dynasties ?? []
  if (!dynasties.length) return { success: false, message: '朝代表生成为空' }
  pctBase = pct(12)
  onProgress({ step: '朝代表', detail: `${dynasties.length} 个时期 ✓`, pct: pctBase })

  const pack: DataPack = {
    packId: dynRes.meta.id,
    builtin: false,
    meta: dynRes.meta,
    dynasties,
    figures: [],
    events: [],
    relationships: [],
    media: []
  }

  // ---------- 2. figures（按朝代分批，3 路并发 + 流式心跳，防止长时间无进度"假死"）----------
  const perBatch = Math.max(3, Math.ceil(spec.figureTarget / dynasties.length))
  const dynSummary = dynasties
    .map((d) => `${d.id} ${d.name}（${d.startYear}~${d.endYear}）`)
    .join('\n')

  const CONCURRENCY = 3
  const received = new Map<string, number>() // dynastyName -> 已收字符（心跳）
  let doneBatches = 0
  const totalBatches = dynasties.length
  const results = new Map<string, DataPack['figures']>()

  async function genFiguresOf(d: DataPack['dynasties'][number], count: number): Promise<void> {
    const label = `人物(${d.name})`
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const figs = asArray<DataPack['figures'][number]>(
          await genJson(
            `为「${spec.country}」的时期「${d.name}」（${d.startYear}~${d.endYear}）生成 ${count} 位最重要历史人物。

可用朝代 id：\n${dynSummary}

输出 JSON 数组，每人：
{ "id": "f-拼音", "name": "姓名",
  "aliases": { "字/号/称谓等，有则填，键用 zi/hao/chuoHao/other" },
  "birthYear": 数或null, "deathYear": 数或null,
  "dynastyIds": ["${d.id}"],
  "roles": ["身份1","身份2"],
  "description": "100字生平",
  "quote": "名言（可省略）",
  "assessment": "120字后人评价与历史影响" }
规则：只输出 JSON 数组（不要包在外层对象里）；dynastyIds 只能用上面列出的 id；生卒年不确定用 null；人物须为该时期真实人物。`,
            label,
            8192,
            (n) => {
              received.set(d.name, n)
            },
            signal
          ),
          ['figures', 'people', 'data']
        )
        results.set(d.id, figs)
        return
      } catch (e) {
        if (signal.aborted) throw new Error('已取消')
        if (attempt === 2) throw e
        // 首次失败：1 秒后重试一次
        await new Promise((r) => setTimeout(r, 1000))
      }
    }
  }

  // 计算每朝人数（总量截断）
  const tasks: { d: (typeof dynasties)[number]; count: number }[] = []
  let remain = spec.figureTarget
  for (const d of dynasties) {
    const count = Math.min(perBatch, remain)
    if (count <= 0) break
    tasks.push({ d, count })
    remain -= count
  }

  const heartbeat = setInterval(() => {
    const parts = [...received.entries()].map(([n, c]) => `${n} ${c} 字`).join(' · ')
    onProgress({
      step: '人物',
      detail: `${doneBatches}/${totalBatches} 批完成${parts ? '；生成中：' + parts : ''}`,
      pct: pctBase + Math.round((doneBatches / totalBatches) * 30)
    })
  }, 1000)

  try {
    const queue = [...tasks]
    const workers = Array.from({ length: Math.min(CONCURRENCY, queue.length) }, async () => {
      for (;;) {
        const t = queue.shift()
        if (!t || signal.aborted) return
        await genFiguresOf(t.d, t.count)
        doneBatches++
      }
    })
    await Promise.all(workers)
  } finally {
    clearInterval(heartbeat)
  }
  if (signal.aborted) return { success: false, message: '已取消' }

  // 按朝代顺序合并
  for (const d of dynasties) {
    const figs = results.get(d.id)
    if (figs?.length) pack.figures.push(...figs)
  }
  pctBase = pct(45)
  onProgress({ step: '人物', detail: `${pack.figures.length} 人 ✓`, pct: pctBase })

  const figSummary = pack.figures.map((f) => `${f.id} ${f.name}`).join('\n')

  // ---------- 3. events ----------
  onProgress({ step: '事件', detail: `生成 ${spec.eventTarget} 个重大事件…`, pct: pctBase })
  const evts = (await genJson(
    `为「${spec.country}」生成 ${spec.eventTarget} 个重大历史事件（覆盖各时期，挑最具历史意义的）。

可用朝代 id：\n${dynSummary}
可用人物 id：\n${figSummary}

输出 JSON 数组，每条：
{ "id": "e-拼音", "name": "事件名", "year": 数, "endYear": 数或省略,
  "dynastyId": "d-xxx", "importance": 1到3,
  "description": "120字描述",
  "location": { "name": "发生地（今地名）", "lng": 数, "lat": 数 },
  "participants": [ { "figureId": "f-xxx", "role": "在此事件中的角色" } ],
  "impact": "100字历史影响（对当时与后世）" }
规则：participants 只能引用上面列出的人物，没有合适者留空数组。`,
    '事件',
    8192,
    undefined,
    signal
  )) as DataPack['events']
  pack.events = evts
  pctBase = pct(70)
  onProgress({ step: '事件', detail: `${pack.events.length} 件 ✓`, pct: pctBase })

  // ---------- 4. relationships ----------
  onProgress({ step: '人物关系', detail: '生成关系网络…', pct: pctBase })
  const rels = (await genJson(
    `为「${spec.country}」的人物生成 ${Math.min(pack.figures.length, 25)} 条重要人物关系。

可用人物 id：\n${figSummary}

输出 JSON 数组：
{ "fromFigureId": "f-xxx", "toFigureId": "f-yyy", "type": "关系类型（君臣/父子/敌对/师徒…）", "description": "40字说明" }
规则：双方都必须在上面的 id 列表中；不重复、不自指。`,
    '人物关系',
    4096,
    undefined,
    signal
  )) as DataPack['relationships']
  pack.relationships = rels
  pctBase = pct(80)
  onProgress({ step: '人物关系', detail: `${pack.relationships.length} 条 ✓`, pct: pctBase })

  // ---------- 5. media ----------
  onProgress({ step: '影视作品', detail: '生成相关影视与人物对照…', pct: pctBase })
  const med = (await genJson(
    `为「${spec.country}」生成 6~10 部反映其历史的主流影视作品（电影/电视剧/纪录片，优先真实历史剧）。

可用朝代 id：\n${dynSummary}
可用人物 id：\n${figSummary}

输出 JSON 数组：
{ "id": "m-拼音", "title": "片名", "year": 上映年, "type": "电视剧|电影|纪录片",
  "dynastyIds": ["d-xxx"], "rating": 豆瓣分或null, "description": "80字简介",
  "characterMappings": [ { "mediaCharacter": "剧中角色名", "figureId": "对应人物id或null", "matchType": "真实人物|化名改编|综合原型|虚构人物", "note": "对照说明" } ] }
规则：figureId 只能引用上面列出的人物（不确定用 null）；虚构角色 matchType 必须为 "虚构人物"；对该国影视不确信时宁可少列。`,
    '影视作品',
    8192,
    undefined,
    signal
  )) as DataPack['media']
  pack.media = med
  pctBase = pct(88)
  onProgress({ step: '影视作品', detail: `${pack.media.length} 部 ✓`, pct: pctBase })

  // ---------- 6. achievements ----------
  onProgress({ step: '文明成就', detail: '各时期文明成就…', pct: pctBase })
  const ach = (await genJson(
    `为「${spec.country}」的每个时期生成 3~4 项代表性文明成就（文化/科技/制造/工程/制度/艺术）。

可用朝代 id：\n${dynSummary}

输出 JSON 对象：{ "d-xxx": [ { "name": "成就名", "category": "类别", "description": "60字" } ] }
键必须是上面的朝代 id。`,
    '文明成就',
    8192,
    undefined,
    signal
  )) as Record<string, DynastyAchievement[]>
  for (const d of pack.dynasties) {
    if (ach[d.id]?.length) d.achievements = ach[d.id]
  }
  pctBase = pct(92)
  onProgress({ step: '文明成就', detail: '✓', pct: pctBase })

  // ---------- 7. 校验与修复（≤3 轮）----------
  let err = validatePack(pack)
  let round = 0
  while (err && round < 3) {
    round++
    onProgress({ step: '校验修复', detail: `第 ${round} 轮：${err.slice(0, 80)}`, pct: 94 })
    const fixed = (await genJson(
      `以下数据包未通过校验。错误：${err}

请修复所有错误后重新输出完整 JSON（结构与原数据一致）：
${JSON.stringify(pack).slice(0, 120_000)}

只输出修复后的完整 JSON。`,
      '修复',
      16_384,
    undefined,
    signal
    )) as DataPack
    if (fixed && Array.isArray(fixed.figures)) {
      Object.assign(pack, {
        dynasties: fixed.dynasties ?? pack.dynasties,
        figures: fixed.figures ?? pack.figures,
        events: fixed.events ?? pack.events,
        relationships: fixed.relationships ?? pack.relationships,
        media: fixed.media ?? pack.media
      })
    }
    err = validatePack(pack)
  }
  if (err) {
    return { success: false, message: `校验未通过（已尝试 ${round} 轮修复）：${err}` }
  }
  onProgress({ step: '校验', detail: '通过 ✓', pct: 96 })

  // ---------- 8. 落盘为导入包 ----------
  const dest = path.join(app.getPath('userData'), 'data-packs', pack.meta.id)
  if (fs.existsSync(dest)) {
    return { success: false, message: `已存在 ID 为「${pack.meta.id}」的数据包（如需重生成请先在上方删除）` }
  }
  fs.mkdirSync(dest, { recursive: true })
  const write = (name: string, data: unknown) =>
    fs.writeFileSync(path.join(dest, name), JSON.stringify(data, null, 2), 'utf-8')
  write('meta.json', pack.meta)
  write('dynasties.json', pack.dynasties)
  write('figures.json', pack.figures)
  write('events.json', pack.events)
  write('relationships.json', pack.relationships)
  write('media.json', pack.media)

  onProgress({
    step: '完成',
    detail: `${pack.meta.name}：${pack.dynasties.length} 朝代 · ${pack.figures.length} 人物 · ${pack.events.length} 事件 · ${pack.relationships.length} 关系 · ${pack.media.length} 影视`,
    pct: 100
  })
  return {
    success: true,
    message: `「${pack.meta.name}」生成完成：${pack.figures.length} 人物 / ${pack.events.length} 事件 / ${pack.media.length} 部影视，已安装（顶栏可切换）`
  }
}
