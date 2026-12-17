import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { FavoriteItem, UserData } from '@shared/types'

export type EntityType = FavoriteItem['entityType']

export const useUserStore = defineStore('user', () => {
  const favorites = ref<FavoriteItem[]>([])
  const notes = ref<Record<string, string>>({})
  const mastered = ref<Record<string, number>>({})
  const loaded = ref(false)

  /** init 幂等化并暴露 Promise：任何修改操作必须等待加载完成，
   *  防止启动早期用空内存状态覆盖磁盘数据（曾导致收藏丢失的竞态） */
  let initPromise: Promise<void> | null = null

  function init(): Promise<void> {
    initPromise ??= doInit()
    return initPromise
  }

  async function doInit(): Promise<void> {
    const data = await window.api.getUserData()
    favorites.value = data.favorites ?? []
    notes.value = data.notes ?? {}
    mastered.value = data.mastered ?? {}
    loaded.value = true
  }

  async function persist(): Promise<void> {
    if (!loaded.value) return
    const data: UserData = {
      favorites: favorites.value,
      notes: notes.value,
      mastered: mastered.value,
      lastPackId: localStorage.getItem('shijian.currentPack') ?? undefined
    }
    await window.api.setUserData(data)
  }

  function favKey(entityType: EntityType, packId: string, entityId: string): string {
    return `${entityType}:${packId}:${entityId}`
  }

  function isFavorite(entityType: EntityType, packId: string, entityId: string): boolean {
    return favorites.value.some(
      (f) => f.entityType === entityType && f.packId === packId && f.entityId === entityId
    )
  }

  async function toggleFavorite(item: Omit<FavoriteItem, 'addedAt'>): Promise<void> {
    await init()
    const idx = favorites.value.findIndex(
      (f) => f.entityType === item.entityType && f.packId === item.packId && f.entityId === item.entityId
    )
    if (idx >= 0) {
      favorites.value.splice(idx, 1)
    } else {
      favorites.value.push({ ...item, addedAt: Date.now() })
    }
    await persist()
  }

  function noteKey(entityType: EntityType, entityId: string): string {
    return `${entityType}:${entityId}`
  }

  function getNote(entityType: EntityType, entityId: string): string {
    return notes.value[noteKey(entityType, entityId)] ?? ''
  }

  async function saveNote(entityType: EntityType, entityId: string, content: string): Promise<void> {
    await init()
    const key = noteKey(entityType, entityId)
    if (content.trim()) {
      notes.value[key] = content
    } else {
      delete notes.value[key]
    }
    await persist()
  }

  // —— 学习模式：已掌握事件 ——
  function masteredKey(packId: string, eventId: string): string {
    return `${packId}:${eventId}`
  }

  function isMastered(packId: string, eventId: string): boolean {
    return !!mastered.value[masteredKey(packId, eventId)]
  }

  async function toggleMastered(packId: string, eventId: string): Promise<void> {
    await init()
    const key = masteredKey(packId, eventId)
    if (mastered.value[key]) {
      delete mastered.value[key]
    } else {
      mastered.value[key] = Date.now()
    }
    await persist()
  }

  async function clearMastered(packId: string): Promise<void> {
    await init()
    for (const key of Object.keys(mastered.value)) {
      if (key.startsWith(`${packId}:`)) delete mastered.value[key]
    }
    await persist()
  }

  return {
    favorites,
    notes,
    mastered,
    loaded,
    init,
    favKey,
    isFavorite,
    toggleFavorite,
    getNote,
    saveNote,
    isMastered,
    toggleMastered,
    clearMastered
  }
})
