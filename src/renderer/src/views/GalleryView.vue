<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useDataStore } from '@/stores/data'
import type { MediaWork } from '@shared/types'

const dataStore = useDataStore()
const router = useRouter()

const typeFilter = ref('全部')
const dynastyFilter = ref('全部')
const sortBy = ref<'year' | 'rating' | 'title'>('year')
const keyword = ref('')

const TYPE_COLORS: Record<string, string> = {
  电视剧: '#9dbd6f',
  电影: '#6fb3d2',
  纪录片: '#c9a063'
}

const filtered = computed<MediaWork[]>(() => {
  let list = [...dataStore.media]
  if (typeFilter.value !== '全部') list = list.filter((m) => m.type === typeFilter.value)
  if (dynastyFilter.value !== '全部') list = list.filter((m) => m.dynastyIds?.includes(dynastyFilter.value))
  const q = keyword.value.trim().toLowerCase()
  if (q) {
    list = list.filter((m) => {
      if (m.title.toLowerCase().includes(q)) return true
      if (m.description.toLowerCase().includes(q)) return true
      // 也匹配剧中人物名（如搜"小燕子"找到还珠格格）
      return (m.characterMappings ?? []).some((c) => c.mediaCharacter.toLowerCase().includes(q))
    })
  }
  if (dynastyFilter.value !== '全部') list = list.filter((m) => m.dynastyIds?.includes(dynastyFilter.value))
  if (sortBy.value === 'year') list.sort((a, b) => b.year - a.year)
  else if (sortBy.value === 'rating') list.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
  else list.sort((a, b) => a.title.localeCompare(b.title, 'zh'))
  return list
})

function dynastiesOf(m: MediaWork) {
  return (m.dynastyIds ?? [])
    .map((id) => dataStore.dynastyById.get(id))
    .filter(Boolean)
    .slice(0, 4)
}

function go(m: MediaWork): void {
  router.push({ name: 'media', params: { id: m.id } })
}

function goDynasty(id: string): void {
  router.push({ name: 'dynasty', params: { id } })
}
</script>

<template>
  <div class="sj-page">
    <h1 class="sj-page-title">影视馆</h1>
    <p class="intro">
      从影视剧入手是了解一段历史最轻松的入口。挑一部感兴趣的剧，看看它讲的是哪个朝代、
      剧中人物在真实历史上是谁——虚构与史实的分界一目了然。
    </p>

    <div class="toolbar">
      <div class="search-wrap">
        <input
          v-model="keyword"
          class="g-search"
          placeholder="搜索影片，或剧中人物名（如“小燕子”）…"
        />
        <span v-if="keyword" class="g-search-clear" @click="keyword = ''">✕</span>
      </div>

      <el-radio-group v-model="typeFilter">
        <el-radio-button value="全部">全部</el-radio-button>
        <el-radio-button value="电视剧">电视剧</el-radio-button>
        <el-radio-button value="电影">电影</el-radio-button>
        <el-radio-button value="纪录片">纪录片</el-radio-button>
      </el-radio-group>

      <el-select v-model="dynastyFilter" class="dyn-filter" placeholder="朝代">
        <el-option label="全部时期" value="全部" />
        <el-option v-for="d in dataStore.rootDynasties" :key="d.id" :label="d.name" :value="d.id" />
      </el-select>

      <el-select v-model="sortBy" class="sort-select">
        <el-option label="按年代排序" value="year" />
        <el-option label="按评分排序" value="rating" />
        <el-option label="按名称排序" value="title" />
      </el-select>
    </div>

    <div class="gallery-grid">
      <div v-for="m in filtered" :key="m.id" class="gallery-card" @click="go(m)">
        <div class="g-banner" :style="{ background: `linear-gradient(160deg, ${TYPE_COLORS[m.type]}33, transparent 70%)` }">
          <span class="g-type" :style="{ color: TYPE_COLORS[m.type], borderColor: TYPE_COLORS[m.type] }">{{ m.type }}</span>
          <span v-if="m.rating" class="g-rate">★ {{ m.rating.toFixed(1) }}</span>
        </div>
        <div class="g-body">
          <div class="g-title">《{{ m.title }}》</div>
          <div class="g-meta">
            <span class="g-year">{{ m.year }}</span>
            <span v-if="m.characterMappings?.length" class="g-count">
              {{ m.characterMappings.length }} 位人物对照
            </span>
          </div>
          <div class="g-dyns">
            <button
              v-for="d in dynastiesOf(m)"
              :key="d!.id"
              class="g-dyn"
              :style="{ color: d!.color, borderColor: d!.color }"
              @click.stop="goDynasty(d!.id)"
            >
              {{ d!.name }}
            </button>
          </div>
          <div class="g-desc">{{ m.description }}</div>
        </div>
      </div>
    </div>

    <el-empty v-if="filtered.length === 0" description="没有符合条件的影视作品" />
  </div>
</template>

<style scoped>
.intro {
  color: var(--sj-text-dim);
  font-size: 13px;
  line-height: 1.8;
  max-width: 720px;
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  margin: 14px 0 20px;
}

.search-wrap {
  position: relative;
}

.g-search {
  width: 280px;
  box-sizing: border-box;
  padding: 8px 30px 8px 14px;
  font-size: 13px;
  color: var(--sj-text);
  background: var(--sj-card);
  border: 1px solid var(--sj-border);
  border-radius: 8px;
  outline: none;
}

.g-search:focus {
  border-color: var(--sj-accent);
}

.g-search-clear {
  position: absolute;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
  cursor: pointer;
  color: var(--sj-text-dim);
  font-size: 12px;
}

.g-search-clear:hover {
  color: var(--sj-text);
}

.dyn-filter,
.sort-select {
  width: 140px;
}

.gallery-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 14px;
}

.gallery-card {
  background: var(--sj-card);
  border: 1px solid var(--sj-border);
  border-radius: 12px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.18s;
  display: flex;
  flex-direction: column;
}

.gallery-card:hover {
  background: var(--sj-card-hover);
  transform: translateY(-3px);
  border-color: var(--sj-border-light);
}

.g-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
}

.g-type {
  font-size: 12px;
  padding: 2px 10px;
  border: 1px solid;
  border-radius: 12px;
}

.g-rate {
  color: #e0a94e;
  font-size: 13px;
}

.g-body {
  padding: 0 16px 16px;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.g-title {
  font-family: var(--sj-serif);
  font-size: 17px;
  font-weight: 700;
  color: var(--sj-gold);
  margin-bottom: 6px;
}

.g-meta {
  display: flex;
  gap: 14px;
  font-size: 12px;
  color: var(--sj-text-dim);
  margin-bottom: 8px;
}

.g-dyns {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.g-dyn {
  background: transparent;
  border: 1px solid;
  border-radius: 10px;
  padding: 1px 10px;
  font-size: 11px;
  cursor: pointer;
}

.g-desc {
  font-size: 12px;
  color: var(--sj-text-soft);
  line-height: 1.7;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
