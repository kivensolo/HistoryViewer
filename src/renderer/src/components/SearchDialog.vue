<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useDataStore, type SearchResultItem } from '@/stores/data'

const dataStore = useDataStore()
const router = useRouter()

const visible = ref(false)
const query = ref('')
const inputEl = ref<HTMLInputElement>()

const results = computed<SearchResultItem[]>(() =>
  visible.value ? dataStore.search(query.value) : []
)

function open(): void {
  visible.value = true
  query.value = ''
  void nextTick(() => inputEl.value?.focus())
}

function jump(item: SearchResultItem): void {
  visible.value = false
  router.push({ name: item.type, params: { id: item.id } })
}

watch(visible, () => {
  if (!visible.value) query.value = ''
})

const TYPE_TAG: Record<SearchResultItem['type'], string> = {
  dynasty: '朝代',
  figure: '人物',
  event: '事件',
  media: '影视'
}

defineExpose({ open })
</script>

<template>
  <el-dialog v-model="visible" width="560px" top="12vh" :show-close="false" class="search-dialog">
    <div class="search-box">
      <input
        ref="inputEl"
        v-model="query"
        class="search-input"
        placeholder="搜索朝代 / 人物 / 事件 / 影视作品…"
        @keydown.enter="results.length > 0 && jump(results[0])"
        @keydown.esc="visible = false"
      />
    </div>
    <div class="result-list">
      <div v-if="query && results.length === 0" class="empty">没有找到「{{ query }}」相关内容</div>
      <div
        v-for="(item, i) in results"
        :key="item.type + item.id"
        class="result-item"
        :class="{ first: i === 0 }"
        @click="jump(item)"
      >
        <span class="result-tag" :class="item.type">{{ TYPE_TAG[item.type] }}</span>
        <span class="result-title">{{ item.title }}</span>
        <span class="result-sub">{{ item.subtitle }}</span>
      </div>
      <div v-if="!query" class="empty hint">输入关键词开始搜索 · Enter 直达第一个结果</div>
    </div>
  </el-dialog>
</template>

<style scoped>
.search-box {
  margin: -10px 0 10px;
}

.search-input {
  width: 100%;
  box-sizing: border-box;
  padding: 12px 16px;
  font-size: 16px;
  color: var(--sj-text);
  background: var(--sj-bg-soft);
  border: 1px solid var(--sj-border);
  border-radius: 8px;
  outline: none;
}

.search-input:focus {
  border-color: var(--sj-accent);
}

.result-list {
  max-height: 400px;
  overflow-y: auto;
}

.result-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 6px;
  cursor: pointer;
}

.result-item:hover {
  background: var(--sj-card-hover);
}

.result-item.first {
  background: rgba(192, 57, 43, 0.1);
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

.empty {
  padding: 24px;
  text-align: center;
  color: var(--sj-text-dim);
  font-size: 13px;
}

.empty.hint {
  letter-spacing: 1px;
}
</style>
