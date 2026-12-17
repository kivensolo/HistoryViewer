import { defineStore } from 'pinia'
import { ref } from 'vue'

/** 人物头像缓存：figureId → data URL（由主进程管理的本地缓存提供） */
export const usePortraitStore = defineStore('portraits', () => {
  const map = ref<Record<string, string>>({})
  const loaded = ref(false)

  async function init(): Promise<void> {
    map.value = await window.api.getPortraitMap()
    loaded.value = true
    // 存量头像被主进程后台瘦身（重压缩为缩略图）后自动刷新
    window.api.onPortraitsUpdated(() => {
      void refresh()
    })
  }

  async function refresh(): Promise<void> {
    map.value = await window.api.getPortraitMap()
  }

  /** 获取单个头像，成功后刷新缓存（alts 为备选称谓，提高搜索命中率） */
  async function fetchOne(
    figureId: string,
    name: string,
    alts: string[] = []
  ): Promise<{ success: boolean; message: string }> {
    const r = await window.api.fetchPortrait(figureId, name, alts)
    if (r.success) await refresh()
    return r
  }

  function get(figureId: string): string | undefined {
    return map.value[figureId]
  }

  return { map, loaded, init, refresh, fetchOne, get }
})
