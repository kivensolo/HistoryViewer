<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import * as echarts from 'echarts'
import type { Dynasty, HistoryEvent } from '@shared/types'
import { useDataStore, formatYear } from '@/stores/data'

/**
 * 历史疆域地图：朝代切换 → 疆域示意多边形 + 都城 + 该时期事件地点。
 * 点击疆域/都城 → 朝代页；点击事件点 → 事件详情页。
 */
const dataStore = useDataStore()
const router = useRouter()

const container = ref<HTMLDivElement>()
const scrollerEl = ref<HTMLDivElement>()
let chart: echarts.ECharts | null = null
/** 底图加载状态：loading 加载中 / ready 正常 / missing 资源缺失 */
const geoState = ref<'loading' | 'ready' | 'missing'>('loading')
let overlay: { rivers: [number, number][][]; lakes: [number, number][][] } | null = null

/** 事件标注开关（虚线引出「事件名 年份」文本，默认开启） */
const eventLabelsOn = ref(true)

/** 权威疆域图集 */
const atlasList = ref<string[]>([])
const atlasVisible = ref(false)
const atlasUrl = ref('')
const hasAtlas = computed(() => atlasList.value.includes(current.value?.id ?? ''))

async function openAtlas(): Promise<void> {
  if (!current.value) return
  const url = await window.api.getAtlasImage(current.value.id)
  if (url) {
    atlasUrl.value = url
    atlasVisible.value = true
  } else {
    ElMessage.info('该朝代暂无权威疆域图（现收录：西汉、唐、元、明、清）')
  }
}

/** 切换列表：root 朝代按时间序（子时期随父朝代一并展示） */
const dynastyList = computed(() => dataStore.rootDynasties)
const currentId = ref('')
const current = computed<Dynasty | undefined>(() => dataStore.dynastyById.get(currentId.value))

/** 当前朝代 + 子时期（如三国 → 魏/蜀/吴 一并绘制） */
const activeDynasties = computed<Dynasty[]>(() => {
  if (!current.value) return []
  return [current.value, ...dataStore.childDynasties(current.value.id)]
})

/** 当前展示的事件（含子时期），按年排序 */
const activeEvents = computed<HistoryEvent[]>(() =>
  activeDynasties.value.flatMap((d) => dataStore.dynastyEvents(d.id))
)

/** 有地点的事件（序号模式：地图圆点序号与右下角列表共用此顺序） */
const numberedEvents = computed<HistoryEvent[]>(() => activeEvents.value.filter((e) => e.location))

/** 事件位置组：同位置（0.5° 网格）事件聚合为一组；与都城重合的组合并到都城显示 N */
interface EventGroup {
  groupId: string
  lng: number
  lat: number
  events: { event: HistoryEvent; no: number }[]
  /** 与都城重合（该组事件不单独画点，N 显示在都城内） */
  atCapital: boolean
}

const eventGroups = computed<EventGroup[]>(() => {
  const groups = new Map<string, { event: HistoryEvent; no: number }[]>()
  const order: string[] = []
  numberedEvents.value.forEach((e, i) => {
    const key = `${Math.round(e.location!.lng * 2) / 2},${Math.round(e.location!.lat * 2) / 2}`
    if (!groups.has(key)) {
      groups.set(key, [])
      order.push(key)
    }
    groups.get(key)!.push({ event: e, no: i + 1 })
  })
  const capCoords = activeDynasties.value
    .filter((d) => d.capitalCoord)
    .map((d) => ({ id: d.id, lng: d.capitalCoord!.lng, lat: d.capitalCoord!.lat }))
  return order.map((key) => {
    const list = groups.get(key)!
    const [lng, lat] = key.split(',').map(Number)
    const atCapital = capCoords.some(
      (c) => Math.abs(c.lng - lng) < 0.6 && Math.abs(c.lat - lat) < 0.6
    )
    return { groupId: key, lng, lat, events: list, atCapital }
  })
})

/** 各都城位置的事件组（用于都城点内显示 N 与悬浮聚合） */
function groupAtCapital(capital: { lng: number; lat: number }): EventGroup | undefined {
  return eventGroups.value.find(
    (g) => g.atCapital && Math.abs(g.lng - capital.lng) < 0.6 && Math.abs(g.lat - capital.lat) < 0.6
  )
}

const allTerritories = computed(() => dataStore.dynasties.filter((d) => d.territory?.length))

function onDynastyChange(id: string): void {
  currentId.value = id
}

function step(dir: 1 | -1): void {
  const list = dynastyList.value
  if (!list.length) return
  const idx = list.findIndex((d) => d.id === currentId.value)
  const next = list[Math.min(Math.max(idx + dir, 0), list.length - 1)]
  currentId.value = next.id
}

function findDynastyByTerritoryPoint(): Dynasty | undefined {
  return undefined // 预留：点选底图区域
}

function goDynasty(id: string): void {
  router.push({ name: 'dynasty', params: { id } })
}

function goEvent(e: HistoryEvent): void {
  router.push({ name: 'event', params: { id: e.id } })
}

// ---------- ECharts ----------

interface TerritoryItem {
  dynastyId: string
  name: string
  color: string
  coords: [number, number][]
}

/** 河流/湖泊底层装饰（CHGIS 数据，通用各朝代，不响应点击） */
const overlaySeries: echarts.CustomSeriesOption[] = []

function buildOverlaySeries(): void {
  overlaySeries.length = 0
  if (!overlay) return
  overlaySeries.push(
    {
      id: 'lakes',
      type: 'custom',
      coordinateSystem: 'geo',
      zlevel: 0,
      silent: true,
      data: overlay.lakes.map((ring) => ({ coords: ring })),
      renderItem: (params, api) => {
        const ring = overlay!.lakes[params.dataIndex]
        const pts = ring.map((c) => api.coord(c as unknown as number[]))
        return {
          type: 'polygon',
          shape: { points: pts },
          style: { fill: '#1e3d5f', stroke: '#3e6b9e', lineWidth: 0.8 }
        }
      }
    },
    {
      id: 'rivers',
      type: 'custom',
      coordinateSystem: 'geo',
      zlevel: 0,
      silent: true,
      data: overlay.rivers.map((line) => ({ coords: line })),
      renderItem: (params, api) => {
        const line = overlay!.rivers[params.dataIndex]
        const pts = line.map((c) => api.coord(c as unknown as number[]))
        return {
          type: 'polyline',
          shape: { points: pts },
          style: { stroke: '#4a7fb5', lineWidth: 1.4, opacity: 0.95 }
        }
      }
    }
  )
}

/** 分省名称标签（如清 1820 各省，锚点来自 CHGIS 省代表点） */
function buildProvinceNameSeries(
  labels: { name: string; lng: number; lat: number }[]
): echarts.ScatterSeriesOption {
  return {
    id: 'regionNames',
    type: 'scatter',
    coordinateSystem: 'geo',
    symbolSize: 0.1,
    silent: true,
    zlevel: 2,
    label: {
      show: true,
      formatter: (p: { name?: string }) => p.name ?? '',
      color: '#f0e0c0',
      fontSize: 12,
      fontWeight: 600,
      fontFamily: 'serif',
      textBorderColor: '#15151c',
      textBorderWidth: 3
    },
    itemStyle: { color: 'transparent' },
    data: labels.map((l) => ({ name: l.name, value: [l.lng, l.lat] }))
  }
}

/** 事件标注（序号模式）：按时序给事件编号，圆点内显示序号，右下角列表对应展示 */
function buildOption(
  territories: TerritoryItem[],
  provinceLabels: { name: string; lng: number; lat: number }[] = []
): echarts.EChartsOption {
  const cur = current.value
  const capColor = cur?.color ?? '#c9a063'

  const capitalSeries: echarts.ScatterSeriesOption = {
    id: 'capitals',
    name: '都城',
    type: 'scatter',
    coordinateSystem: 'geo',
    symbol: 'circle',
    symbolSize: (val: number[], params: { data?: unknown }) => {
      const d = params.data as { count?: number } | undefined
      return d?.count ? 26 : 16
    },
    itemStyle: { color: '#f5c542', borderColor: '#fff', borderWidth: 2 },
    label: {
      show: true,
      position: 'top',
      formatter: (p: { data?: unknown; name?: string }) => {
        const d = p.data as { count?: number } | undefined
        return d?.count ? `${p.name}（${d.count} 事件）` : (p.name ?? '')
      },
      color: '#f5e6b8',
      fontSize: 12,
      fontWeight: 600,
      textBorderColor: '#15151c',
      textBorderWidth: 3
    },
    data: activeDynasties.value
      .filter((d) => d.capitalCoord)
      .map((d) => {
        const g = groupAtCapital(d.capitalCoord!)
        return {
          name: d.capitalCoord!.name,
          value: [d.capitalCoord!.lng, d.capitalCoord!.lat],
          dynastyId: d.id,
          count: g?.events.length ?? 0,
          groupId: g?.groupId
        }
      }),
    zlevel: 4
  }

  const eventSeries: echarts.ScatterSeriesOption = {
    id: 'events',
    name: '事件',
    type: 'scatter',
    coordinateSystem: 'geo',
    symbolSize: 19,
    itemStyle: { color: '#f0e6c8', borderColor: capColor, borderWidth: 1.5 },
    label: {
      show: eventLabelsOn.value,
      formatter: (p: { data?: unknown }) => {
        const d = p.data as { count?: number; no?: number } | undefined
        // 多事件聚合点显示数量 N；单事件显示时序编号
        return (d?.count ?? 0) > 1 ? String(d!.count) : String(d?.no ?? '')
      },
      color: '#15151c',
      fontSize: 12,
      fontWeight: 700
    },
    emphasis: { scale: 1.25 },
    zlevel: 3,
    data: eventGroups.value
      .filter((g) => !g.atCapital)
      .map((g) => ({
        name: g.events[0].event.name,
        value: [g.lng, g.lat],
        eventId: g.events[0].event.id,
        groupId: g.groupId,
        no: g.events[0].no,
        count: g.events.length,
        year: g.events[0].event.year
      }))
  }

  return {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      formatter: (params: unknown) => {
        const p = params as { seriesId?: string; data?: Record<string, unknown>; name?: string }
        const renderGroup = (gid: unknown): string => {
          const group = eventGroups.value.find((g) => g.groupId === gid)
          if (!group) return ''
          if (group.events.length === 1) {
            const e = group.events[0]
            return `<b>${e.event.name}</b><br/>${formatYear(e.event.year)}`
          }
          const list = group.events
            .map((x) => `${x.no}. ${x.event.name}（${formatYear(x.event.year)}）`)
            .join('<br/>')
          return (
            `<b>此地共 ${group.events.length} 个事件</b><br/>${list}<br/>` +
            '<span style="color:#87837a">右下角列表点击可跳转任意事件</span>'
          )
        }
        if (p.seriesId === 'events') {
          const html = renderGroup((p.data as { groupId?: string }).groupId)
          return html || (p.name ?? '')
        }
        if (p.seriesId === 'capitals') {
          const d = p.data as { groupId?: string; count?: number }
          const evts = d.count ? `<br/>${renderGroup(d.groupId)}` : ''
          return `都城：<b>${p.name}</b>${evts}<br/><span style="color:#87837a">点击进入朝代详情</span>`
        }
        if (p.seriesId === 'territory') {
          const d = p.data as { name: string; range: string }
          return `<b>${d.name}</b><br/>${d.range}<br/><span style="color:#87837a">点击进入朝代详情</span>`
        }
        return p.name ?? ''
      }
    },
    geo: {
      map: 'chinaBase',
      roam: true,
      zoom: 1.1,
      center: [104, 36],
      itemStyle: {
        areaColor: '#1d1d28',
        borderColor: '#34344a',
        borderWidth: 0.8
      },
      emphasis: { disabled: true },
      select: { disabled: true }
    },
    series: [
      ...overlaySeries,
      ...(provinceLabels.length ? [buildProvinceNameSeries(provinceLabels)] : []),
      {
        id: 'territory',
        name: '疆域',
        type: 'custom',
        coordinateSystem: 'geo',
        zlevel: 1,
        data: territories.map((t) => ({
          name: t.name,
          range: '',
          dynastyId: t.dynastyId,
          coords: t.coords
        })),
        renderItem: (params, api) => {
          const item = territories[params.dataIndex]
          const pts = item.coords.map((c) => api.coord(c as unknown as number[]))
          return {
            type: 'polygon',
            shape: { points: pts },
            style: {
              fill: item.color,
              opacity: 0.32,
              stroke: item.color,
              lineWidth: 2
            },
            emphasisStyle: {
              fill: item.color,
              opacity: 0.75,
              lineWidth: 4,
              stroke: '#f0e6c8'
            }
          }
        }
      },
      eventSeries,
      capitalSeries
    ] as echarts.EChartsOption['series']
  }
}

function currentTerritories(): TerritoryItem[] {
  const list = activeDynasties.value.filter((d) => d.territory?.length)
  // range 文本放不进闭包，构建时填
  return list.map((d) => ({
    dynastyId: d.id,
    name: d.name,
    color: d.color,
    coords: d.territory!
  }))
}

/** 外部精确疆域（geo/territories/<id>.json）：按朝代拉取并替换示意多边形后重绘 */
const externalLoaded = ref('')

interface ExternalRegion {
  name: string
  labelPoint?: [number, number]
  rings: [number, number][][]
}

async function loadExternalTerritory(): Promise<void> {
  if (!current.value) return
  const id = current.value.id
  try {
    const ext = await window.api.getExternalTerritory(id)
    if (ext && id === current.value.id) {
      externalLoaded.value = id
      if ('regions' in ext && ext.regions?.length) {
        // 分省模式：展平各区域各环 + 省名标签锚点
        const flat: TerritoryItem[] = []
        const labels: { name: string; lng: number; lat: number }[] = []
        for (const region of ext.regions as ExternalRegion[]) {
          for (const ring of region.rings) {
            flat.push({
              dynastyId: id,
              name: region.name,
              color: current.value.color,
              coords: ring
            })
          }
          if (region.labelPoint) {
            labels.push({ name: region.name, lng: region.labelPoint[0], lat: region.labelPoint[1] })
          }
        }
        render(flat, labels)
      } else if ('rings' in ext && ext.rings?.length) {
        // 整体边界模式
        render(
          ext.rings.map((ring) => ({
            dynastyId: id,
            name: current.value!.name,
            color: current.value!.color,
            coords: ring
          }))
        )
      } else {
        render()
      }
    } else if (!ext && externalLoaded.value === id) {
      externalLoaded.value = ''
      render()
    }
  } catch {
    /* 无外部文件，保持示意边界 */
  }
}

function patchRangeText(): void {
  // tooltip 需要年代文本：直接改 option 里 data 的 range 字段
  const opt = chart?.getOption() as { series?: { id?: string; data?: Record<string, unknown>[] }[] } | undefined
  const tSeries = opt?.series?.find((s) => s.id === 'territory')
  if (tSeries?.data) {
    for (const item of tSeries.data) {
      const d = dataStore.dynastyById.get(item.dynastyId as string)
      if (d) item.range = `${formatYear(d.startYear)} — ${formatYear(d.endYear)}`
    }
  }
}

const geoReady = computed(() => geoState.value === 'ready')

function render(
  externalItems?: TerritoryItem[],
  provinceLabels?: { name: string; lng: number; lat: number }[]
): void {
  if (!chart || !geoReady) return
  buildOverlaySeries()
  let territories = currentTerritories()
  // 外部精确疆域优先（整体或分省形态）
  if (externalItems?.length && current.value) {
    territories = externalItems
  }
  chart.setOption(buildOption(territories, provinceLabels ?? []), { notMerge: true })
  patchRangeText()
}

function onChartClick(params: unknown): void {
  const p = params as { seriesId?: string; data?: Record<string, unknown> }
  if (p.seriesId === 'territory' && p.data?.dynastyId) {
    goDynasty(p.data.dynastyId as string)
  } else if (p.seriesId === 'capitals' && p.data?.dynastyId) {
    goDynasty(p.data.dynastyId as string)
  } else if (p.seriesId === 'events' && p.data?.eventId) {
    const e = dataStore.eventById.get(p.data.eventId as string)
    if (e) goEvent(e)
  }
}

function onResize(): void {
  chart?.resize()
}

onMounted(async () => {
  const [geo, ov, atlases] = await Promise.all([
    window.api.getChinaGeoJson(),
    window.api.getGeoOverlay(),
    window.api.getAtlasList()
  ])
  if (geo) {
    echarts.registerMap('chinaBase', geo as Parameters<typeof echarts.registerMap>[1])
    geoState.value = 'ready'
  } else {
    geoState.value = 'missing'
  }
  overlay = ov
  atlasList.value = atlases
  if (!container.value) return
  chart = echarts.init(container.value)
  chart.on('click', onChartClick)
  // 恢复上次选中的朝代（跨路由存活）；无记录或不在当前数据包时默认唐
  const saved = dataStore.mapDynastyId
  if (saved && dataStore.dynastyById.has(saved)) {
    currentId.value = saved
  } else {
    currentId.value = dataStore.dynastyById.get('d-tang') ? 'd-tang' : (dynastyList.value[0]?.id ?? '')
  }
  render()
  window.addEventListener('resize', onResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  chart?.dispose()
  chart = null
})

watch([currentId, () => dataStore.currentPackId], () => {
  render()
  void loadExternalTerritory()
  // 选中状态存入 store：进入事件/朝代页返回后保持不变
  dataStore.setMapDynasty(currentId.value)
  // 选中胶囊保持在可视区域内（居中），避免用 ‹ › 切换后焦点移出视野
  void nextTick(() => {
    const active = scrollerEl.value?.querySelector('.dyn-pill.active') as HTMLElement | null
    active?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
  })
})

/** 事件标注开关切换后重绘 */
watch(eventLabelsOn, () => {
  render()
  void loadExternalTerritory()
})

void findDynastyByTerritoryPoint
</script>

<template>
  <div class="sj-page map-page">
    <div class="map-toolbar">
      <button class="step-btn" title="上一个时期" @click="step(-1)">‹</button>
      <div ref="scrollerEl" class="dyn-scroller">
        <button
          v-for="d in dynastyList"
          :key="d.id"
          class="dyn-pill"
          :class="{ active: d.id === currentId || current?.id === d.parentDynastyId }"
          :style="d.id === currentId ? { background: d.color, borderColor: d.color } : { borderColor: d.color, color: d.color }"
          @click="onDynastyChange(d.id)"
        >
          {{ d.name }}
        </button>
      </div>
      <button class="step-btn" title="下一个时期" @click="step(1)">›</button>
    </div>

    <div class="map-wrap">
      <div ref="container" class="map-canvas" />

      <!-- 当前朝代信息卡 -->
      <div v-if="current" class="info-card" :style="{ '--dyn-color': current.color }">
        <div class="ic-name sj-serif">{{ current.name }}</div>
        <div class="ic-years">{{ formatYear(current.startYear) }} — {{ formatYear(current.endYear) }}</div>
        <div v-if="current.capital" class="ic-capital">都城：{{ current.capital }}</div>
        <div v-if="activeEvents.length" class="ic-count">{{ activeEvents.length }} 个事件已标注</div>
        <div class="ic-links">
          <button class="ic-link" @click="goDynasty(current.id)">朝代详情 →</button>
          <button v-if="hasAtlas" class="ic-link atlas-link" @click="openAtlas">📐 权威疆域图</button>
        </div>
      </div>

      <!-- 事件序号列表（右下角，开关控制） -->
      <div v-if="eventLabelsOn && numberedEvents.length" class="event-list-panel">
        <div class="elp-head">
          <span class="elp-title">本时期事件（按时序）</span>
          <button class="elp-toggle" @click="eventLabelsOn = false">收起 ×</button>
        </div>
        <div class="elp-items">
          <button v-for="(e, i) in numberedEvents" :key="e.id" class="elp-item" @click="goEvent(e)">
            <b class="elp-no">{{ i + 1 }}</b>
            <span class="elp-name">{{ e.name }}</span>
            <span class="elp-year">{{ formatYear(e.year) }}</span>
          </button>
        </div>
      </div>
      <button v-else class="toggle-labels" @click="eventLabelsOn = true">
        🏷 显示事件标注
      </button>

      <!-- 权威疆域图查看器（点击放大 + 滚轮缩放） -->
      <el-image-viewer
        v-if="atlasVisible"
        :url-list="[atlasUrl]"
        teleported
        @close="atlasVisible = false"
      />

      <div class="map-legend">
        <span class="lg-item">
          <i class="lg-block" :style="{ background: current?.color ?? '#888' }" />
          疆域（{{ externalLoaded === current?.id ? '外部精确边界' : '示意边界' }}）
        </span>
        <span class="lg-item"><i class="lg-dot lg-capital" />都城</span>
        <span class="lg-item"><i class="lg-dot lg-event" />事件地点（点越大越重大）</span>
      </div>

      <!-- 底图加载中：显示加载提示；真正缺失才报错 -->
      <div v-if="geoState === 'loading'" class="geo-loading sj-serif">正在展开历史舆图……</div>
      <div v-else-if="geoState === 'missing'" class="geo-missing">底图资源缺失（resources/geo/china.json）</div>
    </div>
  </div>
</template>

<style scoped>
.map-page {
  max-width: 1400px;
}

.map-toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}

.step-btn {
  width: 34px;
  height: 34px;
  flex-shrink: 0;
  border: 1px solid var(--sj-border);
  border-radius: 8px;
  background: var(--sj-card);
  color: var(--sj-gold);
  font-size: 20px;
  cursor: pointer;
}

.step-btn:hover {
  border-color: var(--sj-gold);
}

.dyn-scroller {
  flex: 1;
  display: flex;
  gap: 6px;
  overflow-x: auto;
  padding-bottom: 4px;
}

.dyn-pill {
  flex-shrink: 0;
  padding: 5px 14px;
  border-radius: 16px;
  border: 1px solid;
  background: transparent;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.15s;
}

.dyn-pill.active {
  color: #fff !important;
  font-weight: 600;
}

.map-wrap {
  position: relative;
  background: var(--sj-card);
  border: 1px solid var(--sj-border);
  border-radius: 12px;
  overflow: hidden;
}

.map-canvas {
  width: 100%;
  height: 640px;
}

.info-card {
  position: absolute;
  left: 16px;
  bottom: 16px;
  width: 220px;
  padding: 14px 16px;
  background: rgba(16, 16, 22, 0.88);
  border: 1px solid color-mix(in srgb, var(--dyn-color) 55%, var(--sj-border));
  border-radius: 10px;
  backdrop-filter: blur(4px);
}

.ic-name {
  font-size: 24px;
  font-weight: 700;
  letter-spacing: 4px;
  color: var(--dyn-color);
}

.ic-years {
  font-family: var(--sj-serif);
  font-size: 12px;
  color: var(--sj-text-soft);
  margin: 4px 0 6px;
}

.ic-capital,
.ic-count {
  font-size: 12px;
  color: var(--sj-text-dim);
  margin-bottom: 3px;
}

.ic-links {
  display: flex;
  gap: 12px;
  margin-top: 8px;
}

.ic-link {
  background: none;
  border: none;
  color: var(--sj-gold);
  font-size: 12px;
  cursor: pointer;
  padding: 0;
}

.ic-link:hover {
  text-decoration: underline;
}

.atlas-link {
  color: var(--sj-accent-soft);
}

.toggle-labels {
  position: absolute;
  right: 16px;
  bottom: 16px;
  padding: 8px 16px;
  border-radius: 18px;
  border: 1px solid var(--sj-border-light);
  background: rgba(16, 16, 22, 0.85);
  color: var(--sj-text-dim);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.15s;
}

.toggle-labels:hover {
  color: var(--sj-gold);
  border-color: var(--sj-gold);
}

/* 事件序号列表面板 */
.event-list-panel {
  position: absolute;
  right: 16px;
  bottom: 16px;
  width: 300px;
  max-height: 55%;
  display: flex;
  flex-direction: column;
  background: rgba(16, 16, 22, 0.92);
  border: 1px solid var(--sj-border-light);
  border-radius: 10px;
  backdrop-filter: blur(4px);
  overflow: hidden;
}

.elp-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  border-bottom: 1px solid var(--sj-border);
  flex-shrink: 0;
}

.elp-title {
  font-family: var(--sj-serif);
  font-size: 13px;
  letter-spacing: 1px;
  color: var(--sj-gold);
}

.elp-toggle {
  background: none;
  border: none;
  color: var(--sj-text-dim);
  font-size: 12px;
  cursor: pointer;
}

.elp-toggle:hover {
  color: var(--sj-accent-soft);
}

.elp-items {
  overflow-y: auto;
  padding: 6px;
}

.elp-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 6px 8px;
  background: none;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  text-align: left;
}

.elp-item:hover {
  background: var(--sj-card-hover);
}

.elp-no {
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: #f0e6c8;
  color: #15151c;
  border-radius: 50%;
  font-size: 11px;
}

.elp-name {
  flex: 1;
  min-width: 0;
  font-size: 12px;
  color: var(--sj-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.elp-year {
  flex-shrink: 0;
  font-size: 11px;
  color: var(--sj-text-dim);
  font-family: var(--sj-serif);
}

.map-legend {
  position: absolute;
  right: 16px;
  top: 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 14px;
  background: rgba(16, 16, 22, 0.75);
  border: 1px solid var(--sj-border);
  border-radius: 8px;
}

.lg-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--sj-text-soft);
}

.lg-block {
  width: 18px;
  height: 12px;
  border-radius: 2px;
  opacity: 0.6;
  border: 1px solid currentColor;
}

.lg-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
}

.lg-capital {
  background: #c9a063;
  border: 1.5px solid #fff;
}

.lg-event {
  background: #f0e6c8;
  border: 1px solid #87837a;
}

.geo-loading {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--sj-text-dim);
  font-size: 16px;
  letter-spacing: 4px;
  background: var(--sj-card);
  pointer-events: none;
}

.geo-missing {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--sj-accent-soft);
  background: var(--sj-card);
}
</style>
