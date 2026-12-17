<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useDataStore, formatYear } from '@/stores/data'
import TimelineOverall from '@/components/TimelineOverall.vue'

const dataStore = useDataStore()
const router = useRouter()

const pack = computed(() => dataStore.pack)

function goDynasty(id: string): void {
  router.push({ name: 'dynasty', params: { id } })
}
</script>

<template>
  <div class="sj-page">
    <div class="hero">
      <h1 class="sj-serif hero-title">{{ pack?.meta.name }}历史长卷</h1>
      <p class="hero-sub">
        {{ pack?.meta.description }}
        共收录 {{ dataStore.dynasties.length }} 个时期 ·
        {{ dataStore.figures.length }} 位人物 ·
        {{ dataStore.events.length }} 个事件 ·
        {{ dataStore.media.length }} 部相关影视作品
      </p>
    </div>

    <div class="sj-section-title">整体时间线</div>
    <TimelineOverall :dynasties="dataStore.rootDynasties" :events="dataStore.events" />

    <div class="sj-section-title">朝代导航</div>
    <div class="dyn-chips">
      <button
        v-for="d in dataStore.rootDynasties"
        :key="d.id"
        class="dyn-chip"
        @click="goDynasty(d.id)"
      >
        <span class="chip-dot" :style="{ background: d.color }" />
        <span class="chip-name">{{ d.name }}</span>
        <span class="chip-years">{{ formatYear(d.startYear) }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.hero {
  padding: 12px 0 4px;
}

.hero-title {
  font-size: 30px;
  font-weight: 700;
  letter-spacing: 6px;
  margin: 0 0 8px;
  color: var(--sj-text);
}

.hero-sub {
  color: var(--sj-text-dim);
  font-size: 13px;
  line-height: 1.8;
  max-width: 720px;
}

.dyn-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.dyn-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  background: var(--sj-card);
  border: 1px solid var(--sj-border);
  border-radius: 20px;
  color: var(--sj-text-soft);
  cursor: pointer;
  transition: all 0.15s;
}

.dyn-chip:hover {
  background: var(--sj-card-hover);
  color: var(--sj-text);
  transform: translateY(-1px);
}

.chip-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

.chip-name {
  font-weight: 600;
}

.chip-years {
  font-size: 11px;
  color: var(--sj-text-dim);
}
</style>
