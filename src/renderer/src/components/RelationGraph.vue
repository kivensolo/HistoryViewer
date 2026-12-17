<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import * as echarts from 'echarts'
import type { Figure } from '@shared/types'
import { useDataStore, type RelatedFigureEntry } from '@/stores/data'

interface GraphNodeData {
  id: string
  name: string
  symbolSize: number
  itemStyle: { color: string }
  label: Record<string, unknown>
}

interface EdgeParams {
  data?: unknown
}

interface GraphLinkData {
  source: string
  target: string
  label: {
    show: true
    formatter: (params: EdgeParams) => string
    fontSize: number
    color: string
    backgroundColor: string
    padding: number[]
  }
  lineStyle: Record<string, unknown>
}

function findRelType(source: string, target: string): string {
  const rel = props.relations.find(
    (r) => r.rel.fromFigureId === source && r.rel.toFigureId === target
  )
  return rel?.rel.type ?? ''
}

function findRel(source: string, target: string): { type: string; description?: string } | null {
  const rel = props.relations.find(
    (r) => r.rel.fromFigureId === source && r.rel.toFigureId === target
  )
  return rel ? { type: rel.rel.type, description: rel.rel.description } : null
}

const props = defineProps<{
  center: Figure
  relations: RelatedFigureEntry[]
}>()

const dataStore = useDataStore()
const router = useRouter()

const container = ref<HTMLDivElement>()
let chart: echarts.ECharts | null = null

function buildOption(): echarts.EChartsOption {
  const center = props.center
  const nodes: GraphNodeData[] = [
    {
      id: center.id,
      name: center.name,
      symbolSize: 46,
      itemStyle: { color: '#c0392b' },
      label: { fontSize: 14, fontWeight: 700, color: '#fff' }
    }
  ]
  const links: GraphLinkData[] = []

  for (const { rel, other } of props.relations) {
    if (!nodes.some((n) => n.id === other.id)) {
      const dyn = other.dynastyIds?.[0]
        ? dataStore.dynastyById.get(other.dynastyIds[0])
        : undefined
      nodes.push({
        id: other.id,
        name: other.name,
        symbolSize: 32,
        itemStyle: { color: dyn?.color ?? '#8a8a9a' },
        label: { color: '#e8e4da' }
      })
    }
    links.push({
      source: rel.fromFigureId,
      target: rel.toFigureId,
      label: {
        show: true,
        formatter: (p: EdgeParams) => {
          const d = p.data as { source?: string; target?: string } | undefined
          return findRelType(d?.source ?? '', d?.target ?? '')
        },
        fontSize: 11,
        color: '#b5b0a4',
        backgroundColor: 'rgba(21,21,28,0.7)',
        padding: [2, 5]
      },
      lineStyle: { color: '#4a4a60', width: 1.5, curveness: 0.15 }
    })
  }

  return {
    backgroundColor: 'transparent',
    tooltip: {
      formatter: (params: unknown) => {
        const p = params as { dataType?: string; name?: string; data?: { source?: string; target?: string } }
        if (p.dataType === 'edge' && p.data?.source && p.data?.target) {
          const rel = findRel(p.data.source, p.data.target)
          if (!rel) return ''
          // 悬浮内容：关系类型在前，说明在后
          return `<b>【${rel.type}】</b><br/>${rel.description ?? rel.type}`
        }
        return p.name ?? ''
      }
    },
    series: [
      {
        type: 'graph',
        layout: 'force',
        data: nodes,
        links,
        roam: true,
        draggable: true,
        force: {
          repulsion: 260,
          edgeLength: [90, 160],
          gravity: 0.08
        },
        label: {
          show: true,
          position: 'bottom',
          fontSize: 12,
          color: '#e8e4da'
        },
        edgeSymbol: ['none', 'none'],
        emphasis: {
          focus: 'adjacency',
          lineStyle: { width: 3 }
        }
      }
    ]
  }
}

function render(): void {
  if (!container.value) return
  if (!chart) {
    chart = echarts.init(container.value)
    chart.on('click', (params: unknown) => {
      const p = params as { dataType?: string; data?: { id?: string } }
      if (p.dataType === 'node' && p.data?.id) {
        if (p.data.id !== props.center.id) router.push({ name: 'figure', params: { id: p.data.id } })
      }
    })
  }
  chart.setOption(buildOption())
}

function onResize(): void {
  chart?.resize()
}

onMounted(() => {
  render()
  window.addEventListener('resize', onResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  chart?.dispose()
  chart = null
})

watch(() => [props.center.id, props.relations.length], () => {
  render()
})
</script>

<template>
  <div class="relation-graph">
    <div v-if="relations.length === 0" class="graph-empty">
      该人物暂无收录的人物关系网络
    </div>
    <div v-show="relations.length > 0" ref="container" class="graph-canvas" />
    <div v-if="relations.length > 0" class="graph-hint">滚轮缩放 · 拖拽移动 · 点击节点跳转人物页 · 悬停连线看关系说明</div>
  </div>
</template>

<style scoped>
.relation-graph {
  position: relative;
}

.graph-canvas {
  width: 100%;
  height: 420px;
}

.graph-empty {
  height: 140px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--sj-text-dim);
  font-size: 13px;
}

.graph-hint {
  text-align: center;
  font-size: 12px;
  color: var(--sj-text-dim);
  margin-top: 4px;
}
</style>
