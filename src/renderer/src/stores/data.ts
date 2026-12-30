import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type {
  CharacterMapping,
  DataPack,
  Dynasty,
  Figure,
  FigureRelationship,
  HistoryEvent,
  MediaWork
} from '@shared/types'

const PACK_KEY = 'shijian.currentPack'

export interface SearchResultItem {
  type: 'dynasty' | 'figure' | 'event' | 'media'
  id: string
  title: string
  subtitle: string
}

export interface RelatedFigureEntry {
  rel: FigureRelationship
  other: Figure
}

export interface FigureEventEntry {
  event: HistoryEvent
  role: string
}

export interface FigureMediaEntry {
  work: MediaWork
  mapping: CharacterMapping
}

/** 朝代人物志分类（已解析为人物对象） */
export interface ResolvedFigureGroup {
  name: string
  description?: string
  members: { figure: Figure; tagline?: string }[]
}

export const useDataStore = defineStore('data', () => {
  const packs = ref<DataPack[]>([])
  const currentPackId = ref('')
  const ready = ref(false)

  /** 历史地图页当前选中的朝代（跨路由存活：进事件页返回后保持不变） */
  const mapDynastyId = ref('')

  function setMapDynasty(id: string): void {
    if (dynasties.value.some((d) => d.id === id)) {
      mapDynastyId.value = id
    }
  }

  async function init(): Promise<void> {
    packs.value = await window.api.getPacks()
    const saved = localStorage.getItem(PACK_KEY)
    currentPackId.value =
      saved && packs.value.some((p) => p.packId === saved) ? saved : (packs.value[0]?.packId ?? '')
    ready.value = true
  }

  function selectPack(id: string): void {
    if (packs.value.some((p) => p.packId === id)) {
      currentPackId.value = id
      localStorage.setItem(PACK_KEY, id)
    }
  }

  /** 重新拉取全部数据包（导入/删除后调用） */
  async function reload(): Promise<void> {
    packs.value = await window.api.getPacks()
    if (!packs.value.some((p) => p.packId === currentPackId.value)) {
      currentPackId.value = packs.value[0]?.packId ?? ''
      localStorage.setItem(PACK_KEY, currentPackId.value)
    }
  }

  const pack = computed<DataPack | undefined>(() =>
    packs.value.find((p) => p.packId === currentPackId.value)
  )

  const dynasties = computed<Dynasty[]>(() => pack.value?.dynasties ?? [])
  const figures = computed<Figure[]>(() => pack.value?.figures ?? [])
  const events = computed<HistoryEvent[]>(() => pack.value?.events ?? [])
  const relationships = computed<FigureRelationship[]>(() => pack.value?.relationships ?? [])
  const media = computed<MediaWork[]>(() => pack.value?.media ?? [])

  // —— 索引 ——
  const dynastyById = computed(() => new Map(dynasties.value.map((d) => [d.id, d])))
  const figureById = computed(() => new Map(figures.value.map((f) => [f.id, f])))
  const eventById = computed(() => new Map(events.value.map((e) => [e.id, e])))
  const mediaById = computed(() => new Map(media.value.map((m) => [m.id, m])))

  /** 顶层朝代（无 parentDynastyId，按年代升序） */
  const rootDynasties = computed(() =>
    dynasties.value
      .filter((d) => !d.parentDynastyId)
      .sort((a, b) => a.startYear - b.startYear)
  )

  /** 某时期的子分期（如东周 → 春秋/战国） */
  function childDynasties(dynastyId: string): Dynasty[] {
    return dynasties
      .value.filter((d) => d.parentDynastyId === dynastyId)
      .sort((a, b) => a.startYear - b.startYear)
  }

  // —— 反查 ——
  /** 人物的所有关系（双向），附带对方人物对象 */
  function figureRelations(figureId: string): RelatedFigureEntry[] {
    const out: RelatedFigureEntry[] = []
    for (const rel of relationships.value) {
      if (rel.fromFigureId !== figureId && rel.toFigureId !== figureId) continue
      const otherId = rel.fromFigureId === figureId ? rel.toFigureId : rel.fromFigureId
      const other = figureById.value.get(otherId)
      if (other) out.push({ rel, other })
    }
    return out
  }

  /** 人物参与的事件及其角色 */
  function figureEvents(figureId: string): FigureEventEntry[] {
    const out: FigureEventEntry[] = []
    for (const event of events.value) {
      const p = (event.participants ?? []).find((x) => x.figureId === figureId)
      if (p) out.push({ event, role: p.role })
    }
    return out.sort((a, b) => a.event.year - b.event.year)
  }

  /** 出现该人物的影视作品，及其在剧中的角色对照 */
  function figureMedia(figureId: string): FigureMediaEntry[] {
    const out: FigureMediaEntry[] = []
    for (const work of media.value) {
      for (const mapping of work.characterMappings ?? []) {
        if (mapping.figureId === figureId) out.push({ work, mapping })
      }
    }
    return out.sort((a, b) => b.work.year - a.work.year)
  }

  function dynastyFigures(dynastyId: string): Figure[] {
    return figures.value.filter((f) => f.dynastyIds?.includes(dynastyId))
  }

  /** 朝代人物志分类：解析为人物对象，过滤不存在的 id 与空组 */
  function dynastyFigureGroups(dynastyId: string): ResolvedFigureGroup[] {
    const dyn = dynastyById.value.get(dynastyId)
    if (!dyn?.figureGroups) return []
    const out: ResolvedFigureGroup[] = []
    for (const g of dyn.figureGroups) {
      const members: ResolvedFigureGroup['members'] = []
      for (const m of g.members) {
        const figure = figureById.value.get(m.figureId)
        if (figure) members.push({ figure, tagline: m.tagline })
      }
      if (members.length) out.push({ name: g.name, description: g.description, members })
    }
    return out
  }

  function dynastyEvents(dynastyId: string): HistoryEvent[] {
    return events.value
      .filter((e) => e.dynastyId === dynastyId)
      .sort((a, b) => a.year - b.year)
  }

  function dynastyMedia(dynastyId: string): MediaWork[] {
    return media.value.filter((m) => m.dynastyIds?.includes(dynastyId))
  }

  // —— 搜索 ——
  function search(query: string): SearchResultItem[] {
    const q = query.trim().toLowerCase()
    if (!q) return []
    const out: SearchResultItem[] = []

    for (const d of dynasties.value) {
      if (matchText(q, d.name, d.description)) {
        out.push({ type: 'dynasty', id: d.id, title: d.name, subtitle: `朝代 · ${dynastyName(d)}` })
      }
    }
    for (const f of figures.value) {
      if (matchText(q, f.name, f.description, f.aliases?.chuoHao, ...(f.aliases?.other ?? []))) {
        out.push({
          type: 'figure',
          id: f.id,
          title: f.name,
          subtitle: `人物 · ${f.roles[0]}${f.aliases?.chuoHao ? ' · ' + f.aliases.chuoHao : ''}`
        })
      }
    }
    for (const e of events.value) {
      if (matchText(q, e.name, e.description)) {
        out.push({ type: 'event', id: e.id, title: e.name, subtitle: `事件 · ${formatYear(e.year)}` })
      }
    }
    for (const m of media.value) {
      if (matchText(q, m.title, m.description, m.type)) {
        out.push({
          type: 'media',
          id: m.id,
          title: m.title,
          subtitle: `影视 · ${m.type} · ${m.year}`
        })
      }
    }
    return out.slice(0, 60)
  }

  function matchText(q: string, ...texts: (string | undefined)[]): boolean {
    return texts.some((t) => t && t.toLowerCase().includes(q))
  }

  return {
    packs,
    currentPackId,
    ready,
    mapDynastyId,
    setMapDynasty,
    init,
    reload,
    selectPack,
    pack,
    dynasties,
    figures,
    events,
    relationships,
    media,
    dynastyById,
    figureById,
    eventById,
    mediaById,
    rootDynasties,
    childDynasties,
    figureRelations,
    figureEvents,
    figureMedia,
    dynastyFigures,
    dynastyFigureGroups,
    dynastyEvents,
    dynastyMedia,
    search
  }
})

/** 格式化纪年：-221 → 前221年；755 → 755年 */
export function formatYear(year: number): string {
  return year < 0 ? `前${-year}年` : `${year}年`
}

/** 朝代时长文本 */
export function dynastyName(d: Dynasty): string {
  return `${formatYear(d.startYear)} — ${formatYear(d.endYear)}`
}
