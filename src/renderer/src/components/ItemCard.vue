<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import type { HistoryEvent, MediaWork } from '@shared/types'
import { formatYear } from '@/stores/data'

// 事件卡片 / 影视卡片 二合一（结构相似）
const props = defineProps<{
  event?: HistoryEvent
  media?: MediaWork
  color?: string
}>()

const router = useRouter()

function go(): void {
  if (props.event) router.push({ name: 'event', params: { id: props.event.id } })
  else if (props.media) router.push({ name: 'media', params: { id: props.media.id } })
}

const yearText = computed(() =>
  props.event
    ? props.event.endYear
      ? `${formatYear(props.event.year)} — ${formatYear(props.event.endYear)}`
      : formatYear(props.event.year)
    : `${props.media?.type} · ${props.media?.year}`
)

const title = computed(() => props.event?.name ?? props.media?.title ?? '')

const sub = computed(() => {
  if (props.event) return props.event.description
  const m = props.media!
  const count = m.characterMappings?.length ?? 0
  return count ? `${count} 位剧中人物对照` : m.description
})

const rateBadge = computed(() =>
  props.media?.rating ? props.media.rating.toFixed(1) : ''
)
</script>

<template>
  <div class="item-card" @click="go">
    <div class="year" :style="{ color: color ?? 'var(--sj-accent-soft)' }">
      <template v-if="event">{{ yearText }}</template>
      <template v-else>{{ yearText }}</template>
    </div>
    <div class="body">
      <div class="title-row">
        <span class="title">{{ title }}</span>
        <span v-if="rateBadge" class="rate">★ {{ rateBadge }}</span>
      </div>
      <div class="desc">{{ sub }}</div>
    </div>
  </div>
</template>

<style scoped>
.item-card {
  display: flex;
  gap: 14px;
  padding: 12px 16px;
  background: var(--sj-card);
  border: 1px solid var(--sj-border);
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.15s;
}

.item-card:hover {
  background: var(--sj-card-hover);
  transform: translateY(-2px);
}

.year {
  flex-shrink: 0;
  width: 110px;
  font-family: var(--sj-serif);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.4;
  padding-top: 2px;
}

.title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.title {
  font-weight: 600;
  font-size: 15px;
}

.rate {
  font-size: 12px;
  color: #e0a94e;
}

.desc {
  margin-top: 4px;
  font-size: 13px;
  color: var(--sj-text-soft);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
