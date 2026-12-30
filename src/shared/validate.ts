import type { DataPack } from './types'

/**
 * 校验数据包的完整性与引用一致性。
 * 返回 null 表示合法，否则返回中文错误信息。
 */
export function validatePack(pack: DataPack): string | null {
  const { meta } = pack
  if (!meta?.id || !meta?.name) return 'meta.json 缺少 id 或 name 字段'

  const dynIds = new Set(pack.dynasties.map((d) => d.id))
  const figIds = new Set(pack.figures.map((f) => f.id))
  const figById = new Map(pack.figures.map((f) => [f.id, f]))
  const evtIds = new Set(pack.events.map((e) => e.id))
  const mediaIds = new Set(pack.media.map((m) => m.id))

  for (const d of pack.dynasties) {
    if (!d.id || !d.name || typeof d.startYear !== 'number' || typeof d.endYear !== 'number') {
      return `朝代「${d.name || d.id || '?'}」缺少 id/name/startYear/endYear`
    }
    if (d.parentDynastyId && !dynIds.has(d.parentDynastyId)) {
      return `朝代「${d.name}」的 parentDynastyId「${d.parentDynastyId}」不存在`
    }
    if (d.founderId && !figIds.has(d.founderId)) {
      return `朝代「${d.name}」的 founderId「${d.founderId}」不存在`
    }
    for (const e of d.emperors ?? []) {
      if (e.figureId && !figIds.has(e.figureId)) {
        return `朝代「${d.name}」君主「${e.name}」的 figureId「${e.figureId}」不存在`
      }
    }
    for (const g of d.figureGroups ?? []) {
      if (!g.name) return `朝代「${d.name}」存在未命名的 figureGroups 分类`
      if (!Array.isArray(g.members) || g.members.length === 0) {
        return `朝代「${d.name}」人物志分类「${g.name}」没有成员`
      }
      for (const m of g.members) {
        const f = figById.get(m.figureId)
        if (!f) {
          return `朝代「${d.name}」人物志分类「${g.name}」的 figureId「${m.figureId}」不存在`
        }
        if (!f.dynastyIds?.includes(d.id)) {
          return `朝代「${d.name}」人物志分类「${g.name}」的人物「${f.name}」未挂靠该朝代`
        }
      }
    }
  }

  for (const f of pack.figures) {
    if (!f.id || !f.name || !Array.isArray(f.roles) || f.roles.length === 0) {
      return `人物「${f?.name || f?.id || '?'}」缺少 id/name/roles`
    }
    for (const d of f.dynastyIds ?? []) {
      if (!dynIds.has(d)) return `人物「${f.name}」引用了不存在的朝代「${d}」`
    }
  }

  for (const e of pack.events) {
    if (!e.id || !e.name || typeof e.year !== 'number') {
      return `事件「${e?.name || e?.id || '?'}」缺少 id/name/year`
    }
    if (!dynIds.has(e.dynastyId)) return `事件「${e.name}」引用了不存在的朝代「${e.dynastyId}」`
    for (const p of e.participants ?? []) {
      if (!figIds.has(p.figureId)) {
        return `事件「${e.name}」的参与人物「${p.figureId}」不存在`
      }
    }
  }

  for (const r of pack.relationships) {
    if (!figIds.has(r.fromFigureId) || !figIds.has(r.toFigureId)) {
      return `关系「${r.fromFigureId} → ${r.toFigureId}」引用了不存在的人物`
    }
    if (r.fromFigureId === r.toFigureId) {
      return `关系「${r.fromFigureId}」自己指向自己`
    }
  }

  for (const m of pack.media) {
    if (!m.id || !m.title || typeof m.year !== 'number') {
      return `影视作品「${m?.title || m?.id || '?'}」缺少 id/title/year`
    }
    for (const d of m.dynastyIds ?? []) {
      if (!dynIds.has(d)) return `影视《${m.title}》引用了不存在的朝代「${d}」`
    }
    for (const c of m.characterMappings ?? []) {
      if (!c.mediaCharacter) return `影视《${m.title}》存在空的剧中人物名`
      if (c.figureId && !figIds.has(c.figureId)) {
        return `影视《${m.title}》人物「${c.mediaCharacter}」对应的历史人物「${c.figureId}」不存在`
      }
    }
  }

  // 检测 id 重复
  if (new Set(pack.dynasties.map((d) => d.id)).size !== pack.dynasties.length) return '朝代存在重复 id'
  if (new Set(pack.figures.map((f) => f.id)).size !== pack.figures.length) return '人物存在重复 id'
  if (evtIds.size !== pack.events.length) return '事件存在重复 id'
  if (mediaIds.size !== pack.media.length) return '影视作品存在重复 id'

  return null
}
