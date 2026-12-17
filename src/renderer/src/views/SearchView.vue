<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useDataStore, type SearchResultItem } from '@/stores/data'

const dataStore = useDataStore()
const router = useRouter()
const route = useRoute()

const query = ref((route.query.q as string) ?? '')
const inputEl = ref<HTMLInputElement>()

const results = computed<SearchResultItem[]>(() => dataStore.search(query.value))

watch(query, (q) => {
  router.replace({ query: q ? { q } : {} })
})

function jump(item: SearchResultItem): void {
  router.push({ name: item.type, params: { id: item.id } })
}

const TYPE_TAG: Record<SearchResultItem['type'], string> = {
  dynasty: '朝代',
  figure: '人物',
  event: '事件',
  media: '影视'
}

// 无输入时展示随机推荐，帮助发现内容
const suggestions = computed(() => {
  if (query.value) return []
  const pool = dataStore.figures.slice()
  const out: SearchResultItem[] = []
  for (let i = 0; i < 8 && pool.length; i++) {
    const f = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]
    out.push({
      type: 'figure',
      id: f.id,
      title: f.name,
      subtitle: `人物 · ${f.roles[0]}${f.quote ? ' · ' + f.quote.slice(0, 20) : ''}`
    })
  }
  return out
})

watch(
  () => route.query.q,
  (q) => {
    if (typeof q === 'string' && q !== query.value) query.value = q
  }
)
</script>

<template>
  <div class="sj-page">
    <h1 class="sj-page-title">搜索</h1>

    <div class="search-bar">
      <input
        ref="inputEl"
        v-model="query"
        class="search-input"
        placeholder="输入关键词：朝代、人物、事件、影视作品，或人物的称呼（如「诗仙」「卧龙」）…"
        autofocus
      />
    </div>

    <template v-if="query">
      <div class="result-count">找到 {{ results.length }} 条结果</div>
      <div v-if="results.length === 0" class="empty-box">
        没有找到「{{ query }}」相关内容，试试换个关键词？
      </div>
      <div v-for="item in results" :key="item.type + item.id" class="result-item" @click="jump(item)">
        <span class="result-tag" :class="item.type">{{ TYPE_TAG[item.type] }}</span>
        <span class="result-title">{{ item.title }}</span>
        <span class="result-sub">{{ item.subtitle }}</span>
      </div>
    </template>

    <template v-else>
      <div class="suggest-title">随手翻一位历史人物</div>
      <div v-for="item in suggestions" :key="item.id" class="result-item" @click="jump(item)">
        <span class="result-tag figure">人物</span>
        <span class="result-title">{{ item.title }}</span>
        <span class="result-sub">{{ item.subtitle }}</span>
      </div>
    </template>
  </div>
</template>

<style scoped>
.search-bar {
  margin-bottom: 18px;
}

.search-input {
  width: 100%;
  box-sizing: border-box;
  padding: 14px 18px;
  font-size: 16px;
  color: var(--sj-text);
  background: var(--sj-card);
  border: 1px solid var(--sj-border);
  border-radius: 10px;
  outline: none;
}

.search-input:focus {
  border-color: var(--sj-accent);
}

.result-count {
  color: var(--sj-text-dim);
  font-size: 13px;
  margin-bottom: 10px;
}

.empty-box {
  padding: 40px;
  text-align: center;
  color: var(--sj-text-dim);
  background: var(--sj-card);
  border-radius: 10px;
}

.result-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  margin-bottom: 6px;
  border-radius: 8px;
  background: var(--sj-card);
  border: 1px solid var(--sj-border);
  cursor: pointer;
}

.result-item:hover {
  background: var(--sj-card-hover);
}

.result-tag {
  flex-shrink: 0;
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 4px;
  background: var(--sj-card-hover);
  color: var(--sj-text-soft);
}

.result-tag.figure {
  color: var(--sj-gold);
}

.result-tag.dynasty {
  color: #6fb3d2;
}

.result-tag.event {
  color: var(--sj-accent-soft);
}

.result-tag.media {
  color: #9dbd6f;
}

.result-title {
  font-weight: 600;
}

.result-sub {
  color: var(--sj-text-dim);
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.suggest-title {
  font-family: var(--sj-serif);
  font-size: 16px;
  color: var(--sj-text-soft);
  margin: 8px 0 12px;
  letter-spacing: 2px;
}
</style>
