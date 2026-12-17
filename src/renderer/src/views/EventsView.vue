<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useDataStore, formatYear } from '@/stores/data'
import { useUserStore } from '@/stores/user'
import type { HistoryEvent } from '@shared/types'

const dataStore = useDataStore()
const userStore = useUserStore()
const router = useRouter()

type ViewMode = 'todo' | 'all' | 'done'
const viewMode = ref<ViewMode>('todo')
const onlyMajor = ref(false)
const dynastyFilter = ref('全部')

/** 全部事件按时间升序 */
const allEvents = computed<HistoryEvent[]>(() =>
  [...dataStore.events].sort((a, b) => a.year - b.year)
)

const masteredSet = computed(
  () => new Set(Object.keys(userStore.mastered).filter((k) => k.startsWith(`${dataStore.currentPackId}:`)))
)

const total = computed(() => allEvents.value.length)
const masteredCount = computed(
  () => allEvents.value.filter((e) => masteredSet.value.has(`${dataStore.currentPackId}:${e.id}`)).length
)
const progress = computed(() => (total.value ? Math.round((masteredCount.value / total.value) * 100) : 0))

/** 朝代分组（保持 rootDynasties 的时间顺序，含子时期） */
const dynastyOrder = computed(() => {
  const order: string[] = []
  for (const d of dataStore.rootDynasties) {
    order.push(d.id)
    for (const c of dataStore.childDynasties(d.id)) order.push(c.id)
  }
  // 兜底：数据中存在但不在 root 树里的
  for (const d of dataStore.dynasties) {
    if (!order.includes(d.id)) order.push(d.id)
  }
  return order
})

const filteredEvents = computed(() =>
  allEvents.value.filter((e) => {
    const done = masteredSet.value.has(`${dataStore.currentPackId}:${e.id}`)
    if (viewMode.value === 'todo' && done) return false
    if (viewMode.value === 'done' && !done) return false
    if (onlyMajor.value && e.importance !== 3) return false
    if (dynastyFilter.value !== '全部' && e.dynastyId !== dynastyFilter.value) return false
    return true
  })
)

/** 按朝代分节 */
const groupedEvents = computed(() => {
  const groups: { dynastyId: string; name: string; color: string; events: HistoryEvent[] }[] = []
  const map = new Map<string, HistoryEvent[]>()
  for (const e of filteredEvents.value) {
    if (!map.has(e.dynastyId)) map.set(e.dynastyId, [])
    map.get(e.dynastyId)!.push(e)
  }
  for (const id of dynastyOrder.value) {
    const evts = map.get(id)
    if (!evts?.length) continue
    const d = dataStore.dynastyById.get(id)
    groups.push({ dynastyId: id, name: d?.name ?? id, color: d?.color ?? '#888', events: evts })
  }
  return groups
})

function isDone(e: HistoryEvent): boolean {
  return masteredSet.value.has(`${dataStore.currentPackId}:${e.id}`)
}

async function toggleDone(e: HistoryEvent): Promise<void> {
  await userStore.toggleMastered(dataStore.currentPackId, e.id)
}

function goEvent(e: HistoryEvent): void {
  router.push({ name: 'event', params: { id: e.id } })
}

async function resetProgress(): Promise<void> {
  try {
    await ElMessageBox.confirm('确定清空当前数据包的所有「已掌握」标记？学习进度将重新开始。', '重置学习进度', {
      type: 'warning',
      confirmButtonText: '清空',
      cancelButtonText: '取消'
    })
    await userStore.clearMastered(dataStore.currentPackId)
    ElMessage.success('学习进度已重置')
  } catch {
    /* 取消 */
  }
}

const IMPORTANCE_TEXT: Record<number, string> = { 1: '一般', 2: '重要', 3: '划时代' }
</script>

<template>
  <div class="sj-page">
    <h1 class="sj-page-title">大事学习</h1>

    <!-- 学习进度 -->
    <div class="sj-card progress-card">
      <div class="progress-head">
        <span class="progress-label">学习进度</span>
        <span class="progress-num">
          已掌握 <b class="done-num">{{ masteredCount }}</b> / {{ total }} 个事件
        </span>
        <el-button size="small" text type="danger" class="reset-btn" @click="resetProgress">重置进度</el-button>
      </div>
      <el-progress :percentage="progress" :stroke-width="12" :color="'#c0392b'" />
      <div class="mode-desc">
        点击事件右侧的 <b>「掌握」</b> 按钮标记学习状态。默认视图会隐藏已掌握的事件，让待学清单越来越短——
        这就是你的历史学习打卡。
      </div>
    </div>

    <!-- 工具栏 -->
    <div class="toolbar">
      <el-radio-group v-model="viewMode">
        <el-radio-button value="todo">未掌握（{{ total - masteredCount }}）</el-radio-button>
        <el-radio-button value="all">全部（{{ total }}）</el-radio-button>
        <el-radio-button value="done">已掌握（{{ masteredCount }}）</el-radio-button>
      </el-radio-group>

      <el-select v-model="dynastyFilter" class="dyn-filter" placeholder="朝代筛选">
        <el-option label="全部时期" value="全部" />
        <el-option v-for="d in dataStore.rootDynasties" :key="d.id" :label="d.name" :value="d.id" />
      </el-select>

      <el-checkbox v-model="onlyMajor" label="只看划时代事件" />
    </div>

    <!-- 事件列表（按朝代分节） -->
    <div v-for="g in groupedEvents" :key="g.dynastyId" class="dyn-section">
      <div class="dyn-section-head" :style="{ '--sec-color': g.color }">
        <span class="sec-name sj-serif">{{ g.name }}</span>
        <span class="sec-count">{{ g.events.length }} 个事件</span>
      </div>

      <div
        v-for="e in g.events"
        :key="e.id"
        class="study-item"
        :class="{ done: isDone(e) }"
        @click="goEvent(e)"
      >
        <div class="si-year">
          {{ e.endYear ? formatYear(e.year) + ' —' + formatYear(e.endYear) : formatYear(e.year) }}
        </div>
        <div class="si-body">
          <div class="si-name">
            {{ e.name }}
            <span class="si-imp" :class="`imp-${e.importance}`">{{ IMPORTANCE_TEXT[e.importance] }}</span>
          </div>
          <div class="si-desc">{{ e.description }}</div>
          <div v-if="e.participants?.length" class="si-people">
            <span v-for="p in e.participants.slice(0, 6)" :key="p.figureId">
              {{ dataStore.figureById.get(p.figureId)?.name }}（{{ p.role }}）
            </span>
          </div>
        </div>
        <button
          class="done-btn"
          :class="{ active: isDone(e) }"
          :title="isDone(e) ? '取消掌握' : '标记为已掌握'"
          @click.stop="toggleDone(e)"
        >
          {{ isDone(e) ? '✓ 已掌握' : '掌握' }}
        </button>
      </div>
    </div>

    <el-empty
      v-if="groupedEvents.length === 0"
      :description="viewMode === 'todo' ? '🎉 太棒了！所有事件都已掌握！' : '没有符合筛选条件的事件'"
    />
  </div>
</template>

<style scoped>
.progress-card {
  margin-bottom: 16px;
}

.progress-head {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 10px;
}

.progress-label {
  font-family: var(--sj-serif);
  font-size: 15px;
  letter-spacing: 2px;
}

.progress-num {
  font-size: 13px;
  color: var(--sj-text-dim);
}

.done-num {
  color: #67c23a;
  font-size: 16px;
}

.reset-btn {
  margin-left: auto;
}

.mode-desc {
  margin-top: 10px;
  font-size: 12px;
  color: var(--sj-text-dim);
  line-height: 1.8;
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 18px;
}

.dyn-filter {
  width: 140px;
}

.dyn-section {
  margin-bottom: 22px;
}

.dyn-section-head {
  display: flex;
  align-items: baseline;
  gap: 10px;
  padding: 6px 0 8px;
  border-bottom: 2px solid color-mix(in srgb, var(--sec-color) 45%, transparent);
  margin-bottom: 8px;
}

.sec-name {
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 3px;
  color: var(--sec-color);
}

.sec-count {
  font-size: 12px;
  color: var(--sj-text-dim);
}

.study-item {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 12px 14px;
  margin-bottom: 6px;
  background: var(--sj-card);
  border: 1px solid var(--sj-border);
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.15s;
}

.study-item:hover {
  background: var(--sj-card-hover);
  transform: translateX(3px);
}

.study-item.done {
  opacity: 0.45;
}

.study-item.done .si-name {
  text-decoration: line-through;
  text-decoration-color: rgba(103, 194, 58, 0.6);
}

.si-year {
  flex-shrink: 0;
  width: 108px;
  text-align: right;
  font-family: var(--sj-serif);
  font-size: 13px;
  color: var(--sj-text-soft);
  padding-top: 2px;
}

.si-body {
  flex: 1;
  min-width: 0;
}

.si-name {
  font-weight: 600;
  font-size: 15px;
}

.si-imp {
  font-size: 11px;
  margin-left: 8px;
  padding: 1px 8px;
  border-radius: 8px;
  border: 1px solid var(--sj-border);
  color: var(--sj-text-dim);
}

.si-imp.imp-3 {
  color: var(--sj-accent-soft);
  border-color: var(--sj-accent-soft);
}

.si-desc {
  margin-top: 4px;
  font-size: 13px;
  color: var(--sj-text-soft);
  line-height: 1.7;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.si-people {
  margin-top: 6px;
  font-size: 12px;
  color: var(--sj-text-dim);
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
}

.done-btn {
  flex-shrink: 0;
  align-self: center;
  padding: 6px 14px;
  border-radius: 16px;
  border: 1px solid var(--sj-border-light);
  background: transparent;
  color: var(--sj-text-dim);
  font-size: 12px;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.15s;
}

.done-btn:hover {
  border-color: #67c23a;
  color: #67c23a;
}

.done-btn.active {
  background: rgba(103, 194, 58, 0.15);
  border-color: #67c23a;
  color: #67c23a;
}
</style>
