import type { DataPack, UserData } from './types'

/** renderer 通过 preload contextBridge 调用的宿主 API */
export interface HostApi {
  /** 获取全部数据包（内置 + 用户导入） */
  getPacks(): Promise<DataPack[]>
  /** 读取用户数据（收藏/笔记） */
  getUserData(): Promise<UserData>
  /** 持久化用户数据 */
  setUserData(data: UserData): Promise<boolean>
  /** 打开文件夹选择对话框，校验并导入一个数据包 */
  importPack(): Promise<{ success: boolean; message: string }>
  /** 删除一个已导入的数据包 */
  removePack(packId: string): Promise<boolean>

  /** 人物头像表：figureId → data URL（仅已缓存的） */
  getPortraitMap(): Promise<Record<string, string>>
  /** 为单个人物在线获取头像（维基百科 → 百度百科 → 必应；alts 为备选称谓） */
  fetchPortrait(figureId: string, name: string, alts?: string[]): Promise<{ success: boolean; message: string }>
  /** 批量获取头像，进度通过 onPortraitProgress 订阅 */
  fetchAllPortraits(
    figures: { id: string; name: string; alts?: string[] }[]
  ): Promise<{ done: number; failed: number; failedNames: string[] }>
  /** 手动微调头像裁切（x/y 为裁切窗中心 0~1，zoom ≥1 放大） */
  recropPortrait(figureId: string, adjust: { x: number; y: number; zoom: number }): Promise<{ success: boolean; message: string }>
  /** 清空全部缓存头像（重新获取前） */
  clearPortraits(): Promise<boolean>
  /** 中国省界底图 GeoJSON（历史地图页用，无则返回 null） */
  getChinaGeoJson(): Promise<unknown>
  /** 河流/湖泊图层（无则返回 null） */
  getGeoOverlay(): Promise<{ rivers: [number, number][][]; lakes: [number, number][][] } | null>
  /** 权威疆域图集：可用朝代 id 列表 */
  getAtlasList(): Promise<string[]>
  /** 权威疆域图集：单张图片 data URL（无则 null） */
  getAtlasImage(dynastyId: string): Promise<string | null>
  /** 外部精确疆域（geo/territories/<dynastyId>.json）：整体边界或带名分省区域；无则返回 null */
  getExternalTerritory(
    dynastyId: string
  ): Promise<
    | { rings: [number, number][][]; source: string }
    | { source: string; regions: { name: string; labelPoint?: [number, number]; rings: [number, number][][] }[] }
    | null
  >
  /** 订阅批量获取进度，返回取消订阅函数 */
  onPortraitProgress(cb: (p: { done: number; total: number; current: string }) => void): () => void
  /** 订阅头像缓存更新（存量瘦身后触发），返回取消订阅函数 */
  onPortraitsUpdated(cb: (p: { changed: number }) => void): () => void

  // —— AI 数据包生成 ——
  getAiConfig(): Promise<{ baseUrl: string; model: string; hasKey: boolean }>
  setAiConfig(baseUrl: string, model: string, apiKey?: string): Promise<boolean>
  testAi(): Promise<{ success: boolean; message: string }>
  /** 取消进行中的 AI 生成 */
  cancelAiGenerate(): Promise<boolean>
  generateDataPack(spec: {
    country: string
    intro: string
    figureTarget: number
    eventTarget: number
  }): Promise<{ success: boolean; message: string }>
  /** 订阅生成进度，返回取消订阅函数 */
  onAiProgress(cb: (p: { step: string; detail: string; pct: number }) => void): () => void
}
