<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDataStore, formatYear } from '@/stores/data'
import TimelineOverall from '@/components/TimelineOverall.vue'
import FigureCard from '@/components/FigureCard.vue'
import ItemCard from '@/components/ItemCard.vue'
import EntityActions from '@/components/EntityActions.vue'
import EntityAvatar from '@/components/EntityAvatar.vue'

const route = useRoute()
const router = useRouter()
const dataStore = useDataStore()

const dynasty = computed(() => dataStore.dynastyById.get(route.params.id as string))
const children = computed(() => (dynasty.value ? dataStore.childDynasties(dynasty.value.id) : []))
const events = computed(() => (dynasty.value ? dataStore.dynastyEvents(dynasty.value.id) : []))
const figures = computed(() => {
  if (!dynasty.value) return []
  const list = dataStore.dynastyFigures(dynasty.value.id)
  // 帝王在前，其余按生卒年
  return [...list].sort((a, b) => {
    const aEmp = a.roles.some((r) => r.includes('皇帝') || r.includes('君主')) ? 0 : 1
    const bEmp = b.roles.some((r) => r.includes('皇帝') || r.includes('君主')) ? 0 : 1
    if (aEmp !== bEmp) return aEmp - bEmp
    return (a.birthYear ?? 9999) - (b.birthYear ?? 9999)
  })
})
const media = computed(() => (dynasty.value ? dataStore.dynastyMedia(dynasty.value.id) : []))

/** 人物志分类组（已解析为人物对象） */
const figureGroups = computed(() =>
  dynasty.value ? dataStore.dynastyFigureGroups(dynasty.value.id) : []
)
const activeGroupName = ref('')
const activeGroup = computed(
  () => figureGroups.value.find((g) => g.name === activeGroupName.value) ?? figureGroups.value[0]
)
const groupExpanded = ref(false)

/** 切朝代或切分类时复位高亮与展开状态 */
watch(
  () => dynasty.value?.id,
  () => {
    activeGroupName.value = ''
    groupExpanded.value = false
  }
)

/** 已归入人物志分类的人物 id */
const groupedFigureIds = computed(
  () =>
    new Set(
      figureGroups.value.flatMap((g) => g.members.map((m) => m.figure.id))
    )
)
/** 君主 id（emperors.figureId + founderId）：有分类时不再重复进「其他人物」，由君主世系表展示 */
const rulerIds = computed(() => {
  const ids = new Set<string>()
  const d = dynasty.value
  if (!d) return ids
  if (d.founderId) ids.add(d.founderId)
  for (const e of d.emperors ?? []) if (e.figureId) ids.add(e.figureId)
  return ids
})
/** 未归入任何分类的人物（原「主要人物」区块，有分类时只显示剩余的非君主人物） */
const otherFigures = computed(() =>
  figureGroups.value.length
    ? figures.value.filter((f) => !groupedFigureIds.value.has(f.id) && !rulerIds.value.has(f.id))
    : figures.value
)
const figureGroupCount = computed(() =>
  figureGroups.value.reduce((n, g) => n + g.members.length, 0)
)

/** 每类默认最多显示 4 人，超出可展开 */
const GROUP_VISIBLE_LIMIT = 4
const visibleGroupMembers = computed(() =>
  !activeGroup.value
    ? []
    : groupExpanded.value
      ? activeGroup.value.members
      : activeGroup.value.members.slice(0, GROUP_VISIBLE_LIMIT)
)

function selectGroup(name: string): void {
  activeGroupName.value = name
  groupExpanded.value = false
}

const duration = computed(() =>
  dynasty.value ? dynasty.value.endYear - dynasty.value.startYear : 0
)

function goFigure(id: string): void {
  router.push({ name: 'figure', params: { id } })
}

function goEvent(id: string): void {
  router.push({ name: 'event', params: { id } })
}

const IMPORTANCE_TEXT: Record<number, string> = { 1: '一般', 2: '重要', 3: '划时代' }

/** 成就类别配色 */
const CAT_COLORS: Record<string, string> = {
  文化: '#9dbd6f',
  科技: '#6fb3d2',
  制造: '#c9a063',
  工程: '#b08fd2',
  制度: '#8ab08a',
  艺术: '#d98ba3',
  军事: '#c08080',
  经济: '#90b8c8',
  思想: '#e0a94e'
}

function catColor(cat: string): string {
  return CAT_COLORS[cat] ?? '#9a958a'
}
</script>

<template>
  <div v-if="dynasty" class="sj-page" :style="{ '--dyn-color': dynasty.color }">
    <!-- 朝代头部 -->
    <div class="dyn-header" :style="{ '--dyn-color': dynasty.color }">
      <div class="dyn-banner">
        <div class="dyn-name sj-serif">{{ dynasty.name }}</div>
        <div class="dyn-years">
          {{ formatYear(dynasty.startYear) }} — {{ formatYear(dynasty.endYear) }}
          <span class="dyn-duration">{{ duration }} 年</span>
        </div>
        <div v-if="dynasty.capital" class="dyn-capital">都城：{{ dynasty.capital }}</div>
      </div>
      <p class="dyn-desc">{{ dynasty.description }}</p>
      <div class="dyn-tags">
        <span v-if="dynasty.founderId" class="founder" @click="goFigure(dynasty.founderId)">
          开国者：{{ dataStore.figureById.get(dynasty.founderId)?.name }}
        </span>
        <button
          v-for="c in children"
          :key="c.id"
          class="child-tag"
          :style="{ borderColor: c.color, color: c.color }"
          @click="router.push({ name: 'dynasty', params: { id: c.id } })"
        >
          {{ c.name }}
        </button>
      </div>
      <EntityActions entity-type="dynasty" :entity-id="dynasty.id" :title="dynasty.name" />
    </div>

    <!-- 君主世系 -->
    <template v-if="dynasty.emperors?.length">
      <div class="sj-section-title">君主世系 · 称呼体系（庙号 / 谥号 / 年号）</div>
      <div class="sj-card emperor-card">
        <table class="emperor-table">
          <thead>
            <tr>
              <th>称呼</th>
              <th>名讳</th>
              <th>庙号</th>
              <th>谥号 / 备注</th>
              <th>年号</th>
              <th>在位</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="e in dynasty.emperors"
              :key="e.name"
              :class="{ clickable: !!e.figureId }"
              @click="e.figureId && goFigure(e.figureId)"
            >
              <td class="call-name">{{ e.miaoHao || e.chuoNote || '—' }}</td>
              <td class="em-name">{{ e.name }}</td>
              <td>{{ e.miaoHao || '—' }}</td>
              <td class="em-note">{{ e.shiHao || e.chuoNote || '—' }}</td>
              <td class="em-era">{{ e.eraName || '—' }}</td>
              <td class="em-reign">
                {{ e.reignStart !== undefined ? formatYear(e.reignStart) : '' }}
                {{ e.reignEnd !== undefined && e.reignStart !== undefined ? ' — ' : '' }}
                {{ e.reignEnd !== undefined ? formatYear(e.reignEnd) : '' }}
              </td>
            </tr>
          </tbody>
        </table>
        <div class="em-legend">
          💡 称呼小知识：<b>庙号</b>是皇帝在太庙中的称号（太祖、太宗等）；<b>谥号</b>是对其一生的盖棺定论（文、武、炀等）；
          <b>年号</b>是纪年名号（贞观、康熙等）。习惯上唐以前多称谥号（汉武帝），唐至元多称庙号（唐太宗），明清多称年号（嘉靖、乾隆）。
        </div>
      </div>
    </template>

    <!-- 人物志（按人物气质/角色分类） -->
    <template v-if="figureGroups.length">
      <div class="sj-section-title">
        人物志（{{ figureGroups.length }} 类 · {{ figureGroupCount }} 人）
      </div>
      <div class="sj-card figure-zhi">
        <div class="group-tabs" role="tablist">
          <button
            v-for="g in figureGroups"
            :key="g.name"
            class="group-tab"
            :class="{ active: activeGroup?.name === g.name }"
            :title="g.description"
            role="tab"
            :aria-selected="activeGroup?.name === g.name"
            @click="selectGroup(g.name)"
          >
            {{ g.name }}
            <span class="group-tab-count">{{ g.members.length }}</span>
          </button>
        </div>
        <div v-if="activeGroup?.description" class="group-desc">{{ activeGroup.description }}</div>
        <div v-if="activeGroup" class="zhi-grid">
          <div
            v-for="m in visibleGroupMembers"
            :key="m.figure.id"
            class="zhi-card"
            @click="goFigure(m.figure.id)"
          >
            <EntityAvatar
              :figure-id="m.figure.id"
              :name="m.figure.name"
              :size="44"
              :color="dynasty.color"
            />
            <div class="zhi-info">
              <div class="zhi-name sj-serif">{{ m.figure.name }}</div>
              <div class="zhi-tagline">{{ m.tagline || m.figure.roles.join(' · ') }}</div>
            </div>
          </div>
        </div>
        <button
          v-if="activeGroup && activeGroup.members.length > GROUP_VISIBLE_LIMIT"
          class="zhi-expand"
          @click="groupExpanded = !groupExpanded"
        >
          {{ groupExpanded ? '收起' : `展开全部（共 ${activeGroup.members.length} 人）` }}
        </button>
      </div>
    </template>

    <!-- 文明成就 -->
    <template v-if="dynasty.achievements?.length">
      <div class="sj-section-title">文明成就（{{ dynasty.achievements.length }}）</div>
      <div class="ach-grid">
        <div v-for="a in dynasty.achievements" :key="a.name" class="ach-card">
          <div class="ach-head">
            <span class="ach-name sj-serif">{{ a.name }}</span>
            <span class="ach-cat" :style="{ color: catColor(a.category), borderColor: catColor(a.category) }">
              {{ a.category }}
            </span>
          </div>
          <div class="ach-desc">{{ a.description }}</div>
        </div>
      </div>
    </template>

    <!-- 朝代内时间线 -->
    <template v-if="events.length">
      <div class="sj-section-title">本时期大事年表</div>
      <div class="event-timeline">
        <div
          v-for="e in events"
          :key="e.id"
          class="tl-item"
          :style="{ '--item-color': dynasty.color }"
          @click="goEvent(e.id)"
        >
          <div class="tl-year">{{ e.endYear ? formatYear(e.year) + ' —' + formatYear(e.endYear) : formatYear(e.year) }}</div>
          <div class="tl-dot">
            <span class="dot" :class="`imp-${e.importance}`" />
          </div>
          <div class="tl-body">
            <div class="tl-name">
              {{ e.name }}
              <span class="tl-imp">{{ IMPORTANCE_TEXT[e.importance] }}</span>
            </div>
            <div class="tl-desc">{{ e.description }}</div>
            <div v-if="e.participants?.length" class="tl-people">
              <span v-for="p in e.participants.slice(0, 5)" :key="p.figureId" class="tl-person">
                {{ dataStore.figureById.get(p.figureId)?.name }}（{{ p.role }}）
              </span>
              <span v-if="e.participants.length > 5" class="tl-more">等 {{ e.participants.length }} 人</span>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- 人物（有 figureGroups 时只列未归入人物志的其他人物） -->
    <template v-if="otherFigures.length">
      <div class="sj-section-title">
        {{ figureGroups.length ? '其他人物' : '主要人物' }}（{{ otherFigures.length }}）
      </div>
      <div class="figure-grid">
        <FigureCard
          v-for="f in otherFigures"
          :key="f.id"
          :figure="f"
          :dynasty-color="dynasty.color"
        />
      </div>
    </template>

    <!-- 影视 -->
    <template v-if="media.length">
      <div class="sj-section-title">反映本时期的影视作品（{{ media.length }}）</div>
      <div class="media-list">
        <ItemCard v-for="m in media" :key="m.id" :media="m" :color="dynasty.color" />
      </div>
    </template>
  </div>

  <div v-else class="sj-page">
    <el-empty description="未找到该朝代（可能已切换数据包）" />
  </div>
</template>

<style scoped>
.dyn-header {
  background: linear-gradient(135deg, color-mix(in srgb, var(--dyn-color) 26%, var(--sj-card)), var(--sj-card) 65%);
  border: 1px solid color-mix(in srgb, var(--dyn-color) 45%, var(--sj-border));
  border-radius: 14px;
  padding: 24px 28px;
  margin-top: 8px;
}

.dyn-banner {
  display: flex;
  align-items: baseline;
  gap: 18px;
  flex-wrap: wrap;
}

.dyn-name {
  font-size: 40px;
  font-weight: 700;
  letter-spacing: 10px;
  color: var(--dyn-color);
  text-shadow: 0 0 30px color-mix(in srgb, var(--dyn-color) 40%, transparent);
}

.dyn-years {
  font-size: 15px;
  color: var(--sj-text-soft);
  font-family: var(--sj-serif);
}

.dyn-duration {
  margin-left: 8px;
  padding: 2px 10px;
  border-radius: 10px;
  background: color-mix(in srgb, var(--dyn-color) 25%, transparent);
  font-size: 12px;
}

.dyn-capital {
  margin-left: auto;
  font-size: 13px;
  color: var(--sj-text-dim);
}

.dyn-desc {
  margin: 14px 0;
  line-height: 1.9;
  color: var(--sj-text-soft);
  font-size: 14px;
}

.dyn-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  margin-bottom: 12px;
}

.founder {
  cursor: pointer;
  color: var(--sj-gold);
  font-size: 13px;
}

.founder:hover {
  text-decoration: underline;
}

.child-tag {
  background: transparent;
  border: 1px solid;
  border-radius: 14px;
  padding: 3px 12px;
  font-size: 12px;
  cursor: pointer;
}

.emperor-card {
  padding: 0;
  overflow-x: auto;
}

.emperor-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.emperor-table th {
  text-align: left;
  padding: 10px 12px;
  color: var(--sj-text-dim);
  font-weight: normal;
  border-bottom: 1px solid var(--sj-border);
  white-space: nowrap;
}

.emperor-table td {
  padding: 9px 12px;
  border-bottom: 1px solid var(--sj-border);
  color: var(--sj-text-soft);
}

.emperor-table tr:last-child td {
  border-bottom: none;
}

tr.clickable {
  cursor: pointer;
}

tr.clickable:hover td {
  background: var(--sj-card-hover);
}

.call-name {
  color: var(--dyn-color);
  font-family: var(--sj-serif);
  white-space: nowrap;
}

.em-name {
  color: var(--sj-text);
  font-weight: 600;
}

.em-era {
  color: var(--sj-gold);
}

.em-note,
.em-reign {
  font-size: 12px;
}

.em-legend {
  padding: 12px 16px;
  font-size: 12px;
  color: var(--sj-text-dim);
  line-height: 1.8;
  border-top: 1px solid var(--sj-border);
}

/* 纵向时间线 */
.event-timeline {
  position: relative;
  padding-left: 10px;
}

.tl-item {
  display: grid;
  grid-template-columns: 130px 26px 1fr;
  gap: 0 8px;
  cursor: pointer;
}

.tl-item:hover .tl-name {
  color: var(--sj-gold);
}

.tl-year {
  text-align: right;
  font-family: var(--sj-serif);
  font-size: 13px;
  color: var(--sj-text-soft);
  padding-top: 3px;
}

.tl-dot {
  position: relative;
  display: flex;
  justify-content: center;
  /* 竖线高度 = 条目实际高度，避免越界到下方区块 */
  overflow: hidden;
}

/* 连线：从圆点中心延伸到本条目底部，由 .tl-dot 的容器高度天然裁剪 */
.tl-dot::before {
  content: '';
  position: absolute;
  left: 50%;
  top: 13px;
  bottom: 0;
  width: 2px;
  transform: translateX(-50%);
  background: var(--sj-border-light);
}

.tl-item:last-child .tl-dot::before {
  display: none;
}

.dot {
  position: absolute;
  left: 50%;
  top: 8px;
  transform: translateX(-50%);
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--item-color);
  border: 2px solid var(--sj-bg);
  z-index: 1;
}

.dot.imp-3 {
  width: 14px;
  height: 14px;
  box-shadow: 0 0 10px color-mix(in srgb, var(--item-color) 70%, transparent);
}

.tl-body {
  padding: 0 0 18px 6px;
}

.tl-name {
  font-size: 15px;
  font-weight: 600;
  color: var(--sj-text);
}

.tl-imp {
  font-size: 11px;
  color: var(--sj-text-dim);
  margin-left: 8px;
  border: 1px solid var(--sj-border);
  padding: 1px 8px;
  border-radius: 8px;
}

.tl-desc {
  margin-top: 4px;
  font-size: 13px;
  color: var(--sj-text-soft);
  line-height: 1.7;
}

.tl-people {
  margin-top: 6px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px 12px;
}

.tl-person {
  font-size: 12px;
  color: var(--sj-text-dim);
}

.figure-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 10px;
}

/* 人物志 */
.figure-zhi {
  padding: 16px 20px 14px;
}

.group-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.group-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 16px;
  font-size: 14px;
  font-family: var(--sj-sans);
  color: var(--sj-text-soft);
  background: var(--sj-bg-soft);
  border: 1px solid var(--sj-border);
  border-radius: 18px;
  cursor: pointer;
  transition: all 0.15s;
}

.group-tab:hover {
  color: var(--sj-text);
  border-color: color-mix(in srgb, var(--dyn-color) 55%, var(--sj-border));
}

.group-tab.active {
  color: var(--sj-text);
  background: color-mix(in srgb, var(--dyn-color) 26%, var(--sj-card));
  border-color: var(--dyn-color);
  font-weight: 600;
}

.group-tab-count {
  font-size: 12px;
  color: var(--sj-text-dim);
}

.group-tab.active .group-tab-count {
  color: color-mix(in srgb, var(--dyn-color) 60%, var(--sj-text));
}

.group-desc {
  margin-top: 10px;
  font-size: 13px;
  color: var(--sj-text-dim);
}

.zhi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 10px;
  margin-top: 12px;
}

.zhi-card {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 14px;
  background: var(--sj-bg-soft);
  border: 1px solid var(--sj-border);
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.15s;
}

.zhi-card:hover {
  background: var(--sj-card-hover);
  border-color: color-mix(in srgb, var(--dyn-color) 50%, var(--sj-border));
  transform: translateY(-2px);
}

.zhi-info {
  min-width: 0;
}

.zhi-name {
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 1px;
  color: var(--sj-text);
}

.zhi-tagline {
  margin-top: 3px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--sj-text-soft);
}

.zhi-expand {
  margin-top: 12px;
  padding: 5px 18px;
  font-size: 14px;
  color: var(--sj-gold);
  background: transparent;
  border: 1px solid var(--sj-border);
  border-radius: 16px;
  cursor: pointer;
  transition: all 0.15s;
}

.zhi-expand:hover {
  border-color: var(--sj-gold);
  background: color-mix(in srgb, var(--sj-gold) 12%, transparent);
}

/* 文明成就 */
.ach-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 10px;
}

.ach-card {
  background: var(--sj-card);
  border: 1px solid var(--sj-border);
  border-radius: 10px;
  padding: 14px 16px;
  transition: all 0.15s;
}

.ach-card:hover {
  background: var(--sj-card-hover);
  transform: translateY(-2px);
}

.ach-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 8px;
}

.ach-name {
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 1px;
  color: var(--sj-text);
}

.ach-cat {
  flex-shrink: 0;
  font-size: 11px;
  padding: 1px 10px;
  border: 1px solid;
  border-radius: 10px;
}

.ach-desc {
  font-size: 13px;
  color: var(--sj-text-soft);
  line-height: 1.8;
}

.media-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(420px, 1fr));
  gap: 10px;
}
</style>
