<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { useDataStore } from '@/stores/data'
import { ENTITY_TYPE_LABEL, type FavoriteItem } from '@shared/types'

const userStore = useUserStore()
const dataStore = useDataStore()
const router = useRouter()

const sortedFavs = computed<FavoriteItem[]>(() =>
  [...userStore.favorites].sort((a, b) => b.addedAt - a.addedAt)
)

const noteEntries = computed(() => {
  const out: { key: string; entityType: string; entityId: string; content: string }[] = []
  for (const [key, content] of Object.entries(userStore.notes)) {
    const [entityType, entityId] = key.split(':')
    if (!entityType || !entityId) continue
    out.push({ key, entityType, entityId, content })
  }
  return out.reverse()
})

function jump(item: FavoriteItem): void {
  router.push({ name: item.entityType, params: { id: item.entityId } })
}

function jumpNote(entityType: string, entityId: string): void {
  const valid = ['dynasty', 'figure', 'event', 'media']
  if (valid.includes(entityType)) {
    router.push({ name: entityType, params: { id: entityId } })
  }
}

function removeFav(item: FavoriteItem): void {
  void userStore.toggleFavorite(item)
}

function typeName(entityType: string): string {
  return ENTITY_TYPE_LABEL[entityType as FavoriteItem['entityType']] ?? entityType
}
</script>

<template>
  <div class="sj-page">
    <h1 class="sj-page-title">收藏与笔记</h1>

    <div class="sj-section-title">我的收藏（{{ sortedFavs.length }}）</div>
    <div v-if="sortedFavs.length === 0" class="empty-box">
      还没有收藏。在任何朝代、人物、事件、影视页面点击右上角的 ⭐ 即可收藏。
    </div>
    <div v-else class="fav-list">
      <div v-for="item in sortedFavs" :key="item.entityType + item.entityId + item.packId" class="fav-item">
        <span class="fav-type" :class="item.entityType">{{ typeName(item.entityType) }}</span>
        <span class="fav-title" @click="jump(item)">{{ item.title }}</span>
        <span class="fav-date">{{ new Date(item.addedAt).toLocaleDateString() }}</span>
        <button class="fav-remove" @click.stop="removeFav(item)">移除</button>
      </div>
    </div>

    <div class="sj-section-title">我的笔记（{{ noteEntries.length }}）</div>
    <div v-if="noteEntries.length === 0" class="empty-box">
      还没有笔记。打开任意详情页，点击 ✏️ 按钮边看边记，自动保存。
    </div>
    <div v-else class="note-list">
      <div
        v-for="n in noteEntries"
        :key="n.key"
        class="note-item"
        @click="jumpNote(n.entityType, n.entityId)"
      >
        <div class="note-head">
          <span class="note-type">{{ typeName(n.entityType) }}</span>
          <span class="note-time">{{ n.content.length }} 字</span>
        </div>
        <div class="note-content">{{ n.content }}</div>
        <div class="note-goto">查看对应{{ typeName(n.entityType) }} →</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.empty-box {
  padding: 36px;
  text-align: center;
  color: var(--sj-text-dim);
  background: var(--sj-card);
  border: 1px dashed var(--sj-border);
  border-radius: 10px;
  font-size: 13px;
  line-height: 1.8;
}

.fav-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.fav-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 11px 14px;
  background: var(--sj-card);
  border: 1px solid var(--sj-border);
  border-radius: 8px;
  font-size: 13px;
}

.fav-type {
  flex-shrink: 0;
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 4px;
  background: var(--sj-card-hover);
  color: var(--sj-text-soft);
}

.fav-type.figure {
  color: var(--sj-gold);
}

.fav-type.dynasty {
  color: #6fb3d2;
}

.fav-type.event {
  color: var(--sj-accent-soft);
}

.fav-type.media {
  color: #9dbd6f;
}

.fav-title {
  font-weight: 600;
  cursor: pointer;
}

.fav-title:hover {
  color: var(--sj-gold);
}

.fav-date {
  margin-left: auto;
  font-size: 12px;
  color: var(--sj-text-dim);
}

.fav-remove {
  background: none;
  border: none;
  color: var(--sj-text-dim);
  font-size: 12px;
  cursor: pointer;
}

.fav-remove:hover {
  color: var(--sj-accent-soft);
}

.note-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
  gap: 10px;
}

.note-item {
  padding: 14px 16px;
  background: var(--sj-card);
  border: 1px solid var(--sj-border);
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.15s;
}

.note-item:hover {
  background: var(--sj-card-hover);
}

.note-head {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: var(--sj-text-dim);
  margin-bottom: 8px;
}

.note-type {
  color: var(--sj-gold);
}

.note-content {
  font-size: 13px;
  color: var(--sj-text-soft);
  line-height: 1.8;
  white-space: pre-wrap;
  max-height: 130px;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 5;
  -webkit-box-orient: vertical;
}

.note-goto {
  margin-top: 8px;
  font-size: 12px;
  color: var(--sj-accent-soft);
}
</style>
