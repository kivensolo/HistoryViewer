<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDataStore, formatYear } from '@/stores/data'
import { useUserStore } from '@/stores/user'
import FigureCard from '@/components/FigureCard.vue'
import ItemCard from '@/components/ItemCard.vue'
import EntityActions from '@/components/EntityActions.vue'

const route = useRoute()
const router = useRouter()
const dataStore = useDataStore()
const userStore = useUserStore()

const event = computed(() => dataStore.eventById.get(route.params.id as string))

const isDone = computed(() =>
  event.value ? userStore.isMastered(dataStore.currentPackId, event.value.id) : false
)

async function toggleDone(): Promise<void> {
  if (event.value) await userStore.toggleMastered(dataStore.currentPackId, event.value.id)
}
const dynasty = computed(() =>
  event.value ? dataStore.dynastyById.get(event.value.dynastyId) : undefined
)

const participants = computed(() =>
  (event.value?.participants ?? []).map((p) => ({
    role: p.role,
    figure: dataStore.figureById.get(p.figureId)
  }))
)

const media = computed(() => (dynasty.value ? dataStore.dynastyMedia(dynasty.value.id) : []))

const IMPORTANCE_TEXT: Record<number, string> = { 1: '一般事件', 2: '重要事件', 3: '划时代事件' }

function goDynasty(id: string): void {
  router.push({ name: 'dynasty', params: { id } })
}
</script>

<template>
  <div v-if="event" class="sj-page">
    <div class="evt-header" :style="{ '--evt-color': dynasty?.color ?? 'var(--sj-accent)' }">
      <div class="evt-title-row">
        <h1 class="evt-name sj-serif">{{ event.name }}</h1>
        <span class="evt-imp-badge" :class="`imp-${event.importance}`">{{ IMPORTANCE_TEXT[event.importance] }}</span>
      </div>
      <div class="evt-meta">
        <span class="evt-year">{{ event.endYear ? formatYear(event.year) + ' — ' + formatYear(event.endYear) : formatYear(event.year) }}</span>
        <button v-if="dynasty" class="dyn-tag" :style="{ color: dynasty.color, borderColor: dynasty.color }" @click="goDynasty(dynasty.id)">
          {{ dynasty.name }}
        </button>
        <button class="done-toggle" :class="{ active: isDone }" @click="toggleDone">
          {{ isDone ? '✓ 已掌握' : '标记为已掌握' }}
        </button>
      </div>
      <EntityActions entity-type="event" :entity-id="event.id" :title="event.name" />
    </div>

    <!-- 历史背景：事件发生前的时代环境与直接起因（数据未提供时不显示） -->
    <template v-if="event.background">
      <div class="sj-section-title">历史背景</div>
      <p class="evt-bg">{{ event.background }}</p>
    </template>

    <div class="sj-section-title">事件经过</div>
    <p class="evt-desc">{{ event.description }}</p>

    <!-- 历史影响 -->
    <template v-if="event.impact">
      <div class="sj-section-title">历史影响</div>
      <blockquote class="evt-impact">
        {{ event.impact }}
      </blockquote>
    </template>

    <template v-if="participants.length">
      <div class="sj-section-title">参与人物及角色（{{ participants.length }}）</div>
      <div class="part-grid">
        <div v-for="{ figure, role } in participants" :key="figure!.id" class="part-item">
          <FigureCard :figure="figure!" :dynasty-color="dynasty?.color" />
          <div class="part-role">↳ 在此事件中：{{ role }}</div>
        </div>
      </div>
    </template>

    <template v-if="media.length">
      <div class="sj-section-title">同题材影视作品</div>
      <div class="media-list">
        <ItemCard v-for="m in media.slice(0, 6)" :key="m.id" :media="m" :color="dynasty?.color" />
      </div>
    </template>
  </div>

  <div v-else class="sj-page">
    <el-empty description="未找到该事件（可能已切换数据包）" />
  </div>
</template>

<style scoped>
.evt-header {
  background: linear-gradient(135deg, color-mix(in srgb, var(--evt-color) 22%, var(--sj-card)), var(--sj-card) 70%);
  border: 1px solid color-mix(in srgb, var(--evt-color) 45%, var(--sj-border));
  border-radius: 14px;
  padding: 22px 26px;
  margin-top: 8px;
}

.evt-title-row {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
}

.evt-name {
  font-size: 28px;
  font-weight: 700;
  letter-spacing: 3px;
  margin: 0;
}

.evt-imp-badge {
  font-size: 12px;
  padding: 2px 12px;
  border-radius: 10px;
  border: 1px solid var(--evt-color);
  color: var(--evt-color);
}

.evt-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 10px 0 12px;
}

.evt-year {
  font-family: var(--sj-serif);
  font-size: 15px;
  color: var(--sj-text-soft);
}

.dyn-tag {
  background: transparent;
  border: 1px solid;
  border-radius: 12px;
  padding: 2px 12px;
  font-size: 12px;
  cursor: pointer;
}

.done-toggle {
  background: transparent;
  border: 1px solid var(--sj-border-light);
  border-radius: 12px;
  padding: 2px 12px;
  font-size: 12px;
  color: var(--sj-text-dim);
  cursor: pointer;
  transition: all 0.15s;
}

.done-toggle:hover {
  border-color: #67c23a;
  color: #67c23a;
}

.done-toggle.active {
  background: rgba(103, 194, 58, 0.15);
  border-color: #67c23a;
  color: #67c23a;
}

.evt-desc {
  line-height: 2;
  color: var(--sj-text-soft);
  font-size: 14px;
  max-width: 860px;
}

.evt-bg {
  margin: 0;
  padding: 16px 22px;
  border-left: 3px solid var(--sj-gold);
  background: color-mix(in srgb, var(--sj-gold) 7%, transparent);
  border-radius: 0 10px 10px 0;
  font-size: 14.5px;
  color: var(--sj-text-soft);
  line-height: 2;
  max-width: 860px;
}

.evt-impact {
  margin: 0;
  padding: 16px 22px;
  border-left: 3px solid var(--evt-color);
  background: color-mix(in srgb, var(--evt-color) 7%, transparent);
  border-radius: 0 10px 10px 0;
  font-size: 14.5px;
  color: var(--sj-text-soft);
  line-height: 2;
  max-width: 860px;
}

.part-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 10px;
}

.part-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.part-role {
  font-size: 12px;
  color: var(--sj-text-dim);
  padding-left: 6px;
}

.media-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(420px, 1fr));
  gap: 10px;
}
</style>
