/**
 * 史鉴 —— 数据模型定义（国家无关）
 * 纪年约定：负数 = 公元前（如 -221 = 公元前221年），正数 = 公元后
 */

/** 国家/文明元信息（meta.json） */
export interface CountryMeta {
  /** 数据包 ID，如 china */
  id: string
  /** 显示名，如「中国」 */
  name: string
  description: string
  /** 数据覆盖的大致起止年份 */
  startYear: number
  endYear: number
}

/** 地理坐标点（[经度, 纬度] 之外的具名形式） */
export interface GeoPoint {
  name: string
  lng: number
  lat: number
}

/** 朝代/时期（dynasties.json） */
export interface Dynasty {
  id: string
  /** 朝代名，如「唐」 */
  name: string
  startYear: number
  endYear: number
  /** 主题色（hex），贯穿该朝代所有 UI 元素 */
  color: string
  description: string
  /** 都城 */
  capital?: string
  /** 都城坐标（历史地图标注用） */
  capitalCoord?: GeoPoint
  /** 疆域示意多边形顶点 [经度, 纬度][]（简化示意边界，非精确历史边界） */
  territory?: [number, number][]
  /** 开国君主人物 id（指向 figures） */
  founderId?: string
  /** 挂靠的父时期（如春秋/战国 → 东周），用于并列分期的层级展示 */
  parentDynastyId?: string
  /** 君主世系（含庙号/谥号/年号，即“称呼”体系） */
  emperors?: EmperorInfo[]
  /** 文明成就：代表本朝代的重要产出（唐三彩、宋瓷等） */
  achievements?: DynastyAchievement[]
  /** 人物志：按人物角色/气质分类展示（如朝堂权臣 / 民族英雄 / 文坛名家） */
  figureGroups?: FigureGroup[]
}

/** 朝代人物志分类组 */
export interface FigureGroup {
  /** 分类名，如「朝堂权臣」 */
  name: string
  /** 分类说明（可选，展示在分类标签提示上） */
  description?: string
  /** 成员列表 */
  members: FigureGroupMember[]
}

export interface FigureGroupMember {
  /** 人物 id（须属于该朝代） */
  figureId: string
  /** 一句话人设（如「把清廷从中原门外送进紫禁城的人」）；缺省时卡片回退显示 roles */
  tagline?: string
}

export interface EmperorInfo {
  /** 对应人物 id（若在 figures 中） */
  figureId?: string
  /** 名，如玄烨 */
  name: string
  /** 庙号，如圣祖 */
  miaoHao?: string
  /** 谥号（简） */
  shiHao?: string
  /** 年号，如康熙 */
  eraName?: string
  /** 备注/绰号，如「后主（小名阿斗）」 */
  chuoNote?: string
  /** 在位起止年 */
  reignStart?: number
  reignEnd?: number
}

/** 朝代重要产出/文明成就（文化、科技、制造、工程、制度、艺术等） */
export interface DynastyAchievement {
  name: string
  category: string
  description: string
}

/** 历史人物（figures.json） */
export interface Figure {
  id: string
  name: string
  /** 各种“称呼” */
  aliases?: FigureAliases
  birthYear?: number
  deathYear?: number
  dynastyIds: string[]
  /** 身份标签：皇帝 / 政治家 / 诗人 / 军事家… */
  roles: string[]
  /** 生平简介 */
  description: string
  /** 名言（可选） */
  quote?: string
  /** 后人评价：对其的总结，及对当时与后世的影响 */
  assessment?: string
}

export interface FigureAliases {
  /** 字 */
  zi?: string
  /** 号 */
  hao?: string
  /** 庙号（帝王） */
  miaoHao?: string
  /** 谥号 */
  shiHao?: string
  /** 绰号/尊称，如“诗仙”“卧龙” */
  chuoHao?: string
  /** 其他称呼 */
  other?: string[]
}

/** 历史事件（events.json） */
export interface HistoryEvent {
  id: string
  name: string
  year: number
  /** 持续性事件的结束年（如安史之乱 755-763） */
  endYear?: number
  dynastyId: string
  /** 重要性 1=一般 2=重要 3=划时代 */
  importance: 1 | 2 | 3
  description: string
  /** 历史背景：事件发生前的时代环境与直接起因（回答「为什么会发生」），与 description（经过）、impact（影响）相区分 */
  background?: string
  /** 发生地点（历史地图标注用） */
  location?: GeoPoint
  /** 参与人物及其在事件中的角色 —— 表达“人物与事件的关系” */
  participants?: EventParticipant[]
  /** 历史影响：事件的作用，对当时以及后世的影响 */
  impact?: string
}

export interface EventParticipant {
  figureId: string
  /** 在事件中的角色：发动者 / 指挥者 / 谋主 / 受害者… */
  role: string
}

/** 人物间关系（relationships.json） */
export interface FigureRelationship {
  fromFigureId: string
  toFigureId: string
  /** 关系类型：君臣 / 师徒 / 亲属 / 敌对 / 挚友 / 翁婿… */
  type: string
  description?: string
}

/** 影视作品（media.json） */
export interface MediaWork {
  id: string
  title: string
  /** 上映/首播年份 */
  year: number
  type: '电视剧' | '电影' | '纪录片'
  dynastyIds: string[]
  /** 豆瓣评分（可选） */
  rating?: number
  description: string
  /** 剧中人物 ↔ 历史人物对照表 */
  characterMappings?: CharacterMapping[]
}

export type MatchType = '真实人物' | '化名改编' | '综合原型' | '虚构人物'

export interface CharacterMapping {
  /** 剧中人物名，如“老佛爷（皇太后）” */
  mediaCharacter: string
  /** 对应的历史人物 id（虚构人物为空） */
  figureId?: string
  matchType: MatchType
  /** 对照说明与史实差异 */
  note?: string
}

/** 一个完整数据包（内置或用户导入） */
export interface DataPack {
  packId: string
  builtin: boolean
  meta: CountryMeta
  dynasties: Dynasty[]
  figures: Figure[]
  events: HistoryEvent[]
  relationships: FigureRelationship[]
  media: MediaWork[]
}

/** 用户数据（笔记/收藏/学习进度，存 userData） */
export interface UserData {
  favorites: FavoriteItem[]
  /** key 格式："figure:<id>" / "event:<id>" …，值为笔记内容 */
  notes: Record<string, string>
  /** 学习模式：已掌握的事件。key 格式 "<packId>:<eventId>"，值为掌握时间戳 */
  mastered?: Record<string, number>
  lastPackId?: string
}

export interface FavoriteItem {
  entityType: 'dynasty' | 'figure' | 'event' | 'media'
  entityId: string
  packId: string
  /** 冗余存储标题，避免删除数据包后列表空白 */
  title: string
  addedAt: number
}

export const ENTITY_TYPE_LABEL: Record<FavoriteItem['entityType'], string> = {
  dynasty: '朝代',
  figure: '人物',
  event: '事件',
  media: '影视'
}
