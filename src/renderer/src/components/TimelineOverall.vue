<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import type { Dynasty, HistoryEvent } from '@shared/types'
import { formatYear } from '@/stores/data'

const props = defineProps<{
  dynasties: Dynasty[]
  events: HistoryEvent[]
}>()

const router = useRouter()

// —— 画布拖拽平移（按住拖动，与点击区分：位移超 5px 视为拖拽并抑制随后的 click） ——
const scrollEl = ref<HTMLDivElement>()
let dragStartX = 0
let dragStartScroll = 0
const dragging = ref(false)
/** 本轮按下是否发生过拖拽（用于捕获阶段拦截误触发 click） */
let suppressClick = false

function onPointerDown(e: MouseEvent): void {
  if (e.button !== 0) return
  if (!scrollEl.value) return
  dragging.value = true
  suppressClick = false
  dragStartX = e.clientX
  dragStartScroll = scrollEl.value.scrollLeft
}

function onPointerMove(e: MouseEvent): void {
  if (!dragging.value || !scrollEl.value) return
  const dx = e.clientX - dragStartX
  if (Math.abs(dx) > 5) suppressClick = true
  scrollEl.value.scrollLeft = dragStartScroll - dx
}

function onPointerUp(): void {
  dragging.value = false
}

/** 捕获阶段拦截拖拽后的 click（避免误入朝代/事件页） */
function onClickCapture(e: MouseEvent): void {
  if (suppressClick) {
    e.stopPropagation()
    e.preventDefault()
    suppressClick = false
  }
}

// —— Ctrl + 滚轮缩放（linear 模式，以鼠标位置为锚点） ——
function onWheel(e: WheelEvent): void {
  if (!e.ctrlKey || mode.value !== 'linear' || !scrollEl.value) return
  e.preventDefault()
  const el = scrollEl.value
  const rect = el.getBoundingClientRect()
  const mouseX = e.clientX - rect.left
  const oldScale = pxPerYear.value
  const factor = e.deltaY < 0 ? 1.2 : 1 / 1.2
  const next = Math.min(Math.max(oldScale * factor, MIN_SCALE), MAX_SCALE)
  if (next === oldScale) return
  // 锚定鼠标下的年份：缩放后调整 scrollLeft 使该年份仍在鼠标下方
  const yearAtMouse = (el.scrollLeft + mouseX - 40) / oldScale
  pxPerYear.value = next
  requestAnimationFrame(() => {
    el.scrollLeft = yearAtMouse * next + 40 - mouseX
  })
}

onMounted(() => {
  window.addEventListener('mousemove', onPointerMove)
  window.addEventListener('mouseup', onPointerUp)
  window.addEventListener('resize', onWinResize)
  pxPerYear.value = autoScale()
})

/** 数据包（跨度）变化时重置缩放：切回古代史不再沿用近代史的大倍率 */
watch(() => props.dynasties, () => {
  pxPerYear.value = autoScale()
})

onBeforeUnmount(() => {
  window.removeEventListener('mousemove', onPointerMove)
  window.removeEventListener('mouseup', onPointerUp)
  window.removeEventListener('resize', onWinResize)
})

// —— 刻度模式：linear 按年份比例 / ordinal 每朝代等宽 ——
type ScaleMode = 'linear' | 'ordinal'
const mode = ref<ScaleMode>('linear')
const MIN_SCALE = 0.15
const MAX_SCALE = 20

/**
 * 动态自适应默认缩放（px/年）：
 * 按数据包时间跨度在对数轴上插值，用户实测标定两点：
 *   中国史（约 4000 年）→ 0.35 px/年（35px/百年）
 *   近代史（约 110 年） → 10 px/年（1000px/百年）
 * 对数插值保证长跨度不致过密、短跨度不致过疏。
 */
function autoScale(): number {
  const span = Math.max(maxYear.value - minYear.value, 1)
  const s0 = 110
  const s1 = 4000
  const r0 = 10
  const r1 = 0.35
  const t = (Math.log(span) - Math.log(s0)) / (Math.log(s1) - Math.log(s0))
  const c = Math.min(Math.max(t, 0), 1)
  const r = r0 * Math.pow(r1 / r0, c)
  return Math.min(Math.max(r, MIN_SCALE), MAX_SCALE)
}

const pxPerYear = ref(1) // linear 模式缩放（mounted/切包时自适应重设）

const LANE_H = 44
const AXIS_H = 30
const PAD_TOP = 8

/** 贪心分配行：按开始年排序，放入第一个不冲突的行 */
const lanes = computed<Dynasty[][]>(() => {
  const sorted = [...props.dynasties].sort((a, b) => a.startYear - b.startYear)
  const rows: { end: number; items: Dynasty[] }[] = []
  for (const d of sorted) {
    let placed = false
    for (const row of rows) {
      if (d.startYear >= row.end) {
        row.items.push(d)
        row.end = d.endYear
        placed = true
        break
      }
    }
    if (!placed) rows.push({ end: d.endYear, items: [d] })
  }
  return rows.map((r) => r.items)
})

const laneCount = computed(() => lanes.value.length)
const height = computed(() => laneCount.value * LANE_H + AXIS_H + PAD_TOP)

const minYear = computed(() => Math.min(...props.dynasties.map((d) => d.startYear)))
const maxYear = computed(() => Math.max(...props.dynasties.map((d) => d.endYear)))

/** ordinal 模式：朝代水平索引 → x 起点 */
const ordinalPos = computed(() => {
  const pos = new Map<string, { x: number; w: number }>()
  let x = 0
  for (const lane of lanes.value) {
    for (const d of lane) {
      if (!pos.has(d.id)) {
        pos.set(d.id, { x, w: DYN_W })
        x += DYN_W + GAP_W
      }
    }
  }
  return pos
})

const DYN_W = 130
const GAP_W = 6

const linearWidth = computed(() => (maxYear.value - minYear.value) * pxPerYear.value + 80)
const ordinalWidth = computed(() => {
  const maxLane = Math.max(
    ...lanes.value.map((lane) =>
      lane.reduce((acc, d) => {
        const p = ordinalPos.value.get(d.id)
        return Math.max(acc, p ? p.x + p.w : 0)
      }, 0)
    )
  )
  return maxLane + 80
})

const width = computed(() => (mode.value === 'linear' ? linearWidth.value : ordinalWidth.value))

function dynX(d: Dynasty): number {
  if (mode.value === 'ordinal') return ordinalPos.value.get(d.id)?.x ?? 0
  return (d.startYear - minYear.value) * pxPerYear.value + 40
}

function dynW(d: Dynasty): number {
  if (mode.value === 'ordinal') return DYN_W
  return Math.max((d.endYear - d.startYear) * pxPerYear.value, 3)
}

function dynLaneIndex(d: Dynasty): number {
  for (let i = 0; i < lanes.value.length; i++) {
    if (lanes.value[i].some((x) => x.id === d.id)) return i
  }
  return 0
}

/** 事件点坐标 */
function eventPos(e: HistoryEvent): { x: number; y: number } | null {
  const d = props.dynasties.find((x) => x.id === e.dynastyId)
  if (!d) return null
  const laneIdx = dynLaneIndex(d)
  let x: number
  if (mode.value === 'ordinal') {
    const p = ordinalPos.value.get(d.id)!
    const ratio = (e.year - d.startYear) / Math.max(d.endYear - d.startYear, 1)
    x = p.x + Math.min(Math.max(ratio, 0.05), 0.95) * p.w
  } else {
    x = (e.year - minYear.value) * pxPerYear.value + 40
  }
  return { x, y: laneIdx * LANE_H + PAD_TOP + LANE_H / 2 + 8 }
}

const majorEvents = computed(() => props.events.filter((e) => e.importance === 3))

// —— 刻度线 ——
const ticks = computed(() => {
  const out: { x: number; label: string }[] = []
  if (mode.value === 'linear') {
    // 步长随缩放调整，保证相邻刻度至少 90px
    const candidates = [10, 25, 50, 100, 200, 500]
    const stepYears = candidates.find((s) => s * pxPerYear.value >= 90) ?? 1000
    let y = Math.ceil(minYear.value / stepYears) * stepYears
    for (; y <= maxYear.value; y += stepYears) {
      out.push({ x: (y - minYear.value) * pxPerYear.value + 40, label: formatYear(y).replace('年', '') })
    }
  } else {
    for (const lane of lanes.value) {
      for (const d of lane) {
        const p = ordinalPos.value.get(d.id)
        if (p) out.push({ x: p.x + p.w / 2, label: d.name })
      }
    }
  }
  return out
})

// —— tooltip ——
interface Tip {
  x: number
  y: number
  title: string
  lines: string[]
  color: string
}
const tip = ref<Tip | null>(null)
/** 视口尺寸（fixed 定位的边界钳制用） */
const windowWidth = ref(window.innerWidth)
const windowHeight = ref(window.innerHeight)

function onWinResize(): void {
  windowWidth.value = window.innerWidth
  windowHeight.value = window.innerHeight
}

function onDynHover(d: Dynasty, ev: MouseEvent): void {
  const years = d.endYear - d.startYear
  tip.value = {
    x: ev.clientX,
    y: ev.clientY,
    title: d.name,
    lines: [
      `${formatYear(d.startYear)} — ${formatYear(d.endYear)}（${years} 年）`,
      d.description.slice(0, 60) + (d.description.length > 60 ? '…' : '')
    ],
    color: d.color
  }
}

function onEventHover(e: HistoryEvent, ev: MouseEvent): void {
  const rect = (ev.currentTarget as SVGElement).closest('svg')!.getBoundingClientRect()
  tip.value = {
    x: ev.clientX,
    y: ev.clientY,
    title: e.name,
    lines: [formatYear(e.year), e.description.slice(0, 70) + (e.description.length > 70 ? '…' : '')],
    color: '#e8e4da'
  }
}

function clearTip(): void {
  tip.value = null
}

function goDynasty(d: Dynasty): void {
  router.push({ name: 'dynasty', params: { id: d.id } })
}

function goEvent(e: HistoryEvent): void {
  router.push({ name: 'event', params: { id: e.id } })
}
</script>

<template>
  <div class="timeline-overall">
    <div class="tl-toolbar">
      <el-radio-group v-model="mode">
        <el-radio-button value="linear">真实比例</el-radio-button>
        <el-radio-button value="ordinal">等宽模式</el-radio-button>
      </el-radio-group>
      <div v-if="mode === 'linear'" class="zoom">
        <el-button :disabled="pxPerYear <= MIN_SCALE" @click="pxPerYear = Math.max(pxPerYear / 1.5, MIN_SCALE)">缩小</el-button>
        <span class="zoom-label">{{ (pxPerYear * 100).toFixed(0) }}px/百年</span>
        <el-button :disabled="pxPerYear >= MAX_SCALE" @click="pxPerYear = Math.min(pxPerYear * 1.5, MAX_SCALE)">放大</el-button>
      </div>
      <span class="tip-hint">按住画布拖拽平移 · Ctrl + 滚轮缩放 · 点击进入详情</span>
    </div>

    <div
      ref="scrollEl"
      class="tl-scroll"
      :class="{ grabbing: dragging }"
      @mousedown="onPointerDown"
      @click.capture="onClickCapture"
      @wheel="onWheel"
    >
      <div class="tl-canvas" :style="{ width: width + 'px', height: height + 'px' }">
        <svg :width="width" :height="height" @mouseleave="clearTip">
          <!-- 朝代色带 -->
          <g v-for="d in dynasties" :key="d.id">
            <rect
              :x="dynX(d)"
              :y="dynLaneIndex(d) * LANE_H + PAD_TOP"
              :width="dynW(d)"
              :height="34"
              rx="5"
              :fill="d.color"
              fill-opacity="0.82"
              class="dyn-rect"
              @mousemove="onDynHover(d, $event)"
              @mouseleave="clearTip"
              @click="goDynasty(d)"
            />
            <text
              v-if="dynW(d) > 26"
              :x="dynX(d) + dynW(d) / 2"
              :y="dynLaneIndex(d) * LANE_H + PAD_TOP + 21"
              text-anchor="middle"
              class="dyn-label"
              :fill="'#fff'"
              @mousemove="onDynHover(d, $event)"
              @mouseleave="clearTip"
              @click="goDynasty(d)"
            >
              {{ dynW(d) > 60 ? d.name : d.name[0] }}
            </text>
          </g>

          <!-- 大事件标记 -->
          <g v-for="e in majorEvents" :key="e.id">
            <template v-if="eventPos(e)">
              <circle
                :cx="eventPos(e)!.x"
                :cy="eventPos(e)!.y"
                r="4"
                fill="#f0e6c8"
                stroke="#15151c"
                stroke-width="1.5"
                class="event-dot"
                @mousemove="onEventHover(e, $event)"
                @mouseleave="clearTip"
                @click="goEvent(e)"
              />
            </template>
          </g>

          <!-- 底部轴线与刻度 -->
          <line :x1="0" :x2="width" :y1="height - AXIS_H + 6" :y2="height - AXIS_H + 6" class="axis-line" />
          <g v-for="(t, i) in ticks" :key="i">
            <line :x1="t.x" :x2="t.x" :y1="height - AXIS_H + 2" :y2="height - AXIS_H + 10" class="tick-line" />
            <text :x="t.x" :y="height - AXIS_H + 26" text-anchor="middle" class="tick-label">{{ t.label }}</text>
          </g>
        </svg>
      </div>
    </div>

    <!-- 悬停提示：fixed 定位在滚动容器之外，彻底避免被裁剪/遮挡 -->
    <div
      v-if="tip"
      class="tip"
      :style="{ left: Math.min(tip.x + 14, windowWidth - 280) + 'px', top: Math.min(tip.y + 16, windowHeight - 40) + 'px' }"
    >
      <div class="tip-title" :style="{ color: tip.color }">{{ tip.title }}</div>
      <div v-for="(line, i) in tip.lines" :key="i" class="tip-line">{{ line }}</div>
    </div>
  </div>
</template>

<style scoped>
.timeline-overall {
  background: var(--sj-card);
  border: 1px solid var(--sj-border);
  border-radius: 12px;
  padding: 12px 16px 8px;
}

.tl-toolbar {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}

.zoom {
  display: flex;
  align-items: center;
  gap: 6px;
}

.zoom-label {
  font-size: 13px;
  color: var(--sj-text-dim);
  min-width: 90px;
  text-align: center;
}

.tip-hint {
  margin-left: auto;
  font-size: 13px;
  color: var(--sj-text-dim);
}

.tl-scroll {
  overflow-x: auto;
  overflow-y: hidden;
  cursor: grab;
  user-select: none;
}

.tl-scroll.grabbing {
  cursor: grabbing;
}

.tl-canvas {
  position: relative;
  margin: 0 auto;
}

.dyn-rect {
  cursor: pointer;
  transition: fill-opacity 0.15s;
}

.dyn-rect:hover {
  fill-opacity: 1;
}

.dyn-label {
  pointer-events: none;
  font-size: 14px;
  font-weight: 600;
  font-family: var(--sj-serif);
  letter-spacing: 2px;
  paint-order: stroke;
  stroke: rgba(0, 0, 0, 0.35);
  stroke-width: 2px;
}

.event-dot {
  cursor: pointer;
}

.event-dot:hover {
  r: 6;
}

.axis-line {
  stroke: var(--sj-border-light);
  stroke-width: 1;
}

.tick-line {
  stroke: var(--sj-border-light);
  stroke-width: 1;
}

.tick-label {
  fill: var(--sj-text-dim);
  font-size: 11px;
}

.tip {
  position: fixed;
  z-index: 999;
  width: 260px;
  padding: 10px 12px;
  background: #101016;
  border: 1px solid var(--sj-border-light);
  border-radius: 8px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.5);
  pointer-events: none;
}

.tip-title {
  font-family: var(--sj-serif);
  font-size: 15px;
  font-weight: 600;
  margin-bottom: 4px;
}

.tip-line {
  font-size: 12px;
  color: var(--sj-text-soft);
  line-height: 1.6;
}
</style>
