<script setup lang="ts">
import { computed, ref, watch, type CSSProperties } from 'vue'
import { ElMessage } from 'element-plus'
import { usePortraitStore } from '@/stores/portraits'
import { computeCropRect, defaultCropAdjust } from '@shared/crop'

/**
 * 头像裁切手动微调：
 * 预览直接复刻主进程 sharp 的裁切几何（computeCropRect，同一函数），
 * 用 translate + scale 把裁切窗映射到圆形预览框里 —— 所见即所得。
 * 注：缓存头像本身是 200×200 方图，object-fit: cover 下图片与圆框宽高比相同，
 *     object-position 没有任何可移动余量（旧实现「移动无效」的根因）。
 */
const props = defineProps<{
  figureId: string
  name: string
}>()

const emit = defineEmits<{ close: [] }>()

const portraitStore = usePortraitStore()

const visible = defineModel<boolean>({ required: true })

const x = ref(0.5)
const y = ref(0.5)
const zoom = ref(1)

/** 原图尺寸（用于把裁切窗换算成预览的位移/缩放） */
const natSize = ref({ w: 200, h: 200 })

/** 预览图（优先原图，无原图退回缓存缩略图） */
const imgSrc = ref<string | null>(null)
const loadingOriginal = ref(false)

watch(visible, (v) => {
  if (v) {
    loadingOriginal.value = true
    imgSrc.value = portraitStore.get(props.figureId) ?? null
    natSize.value = { w: 200, h: 200 } // 缩略图固定 200×200 方图
    x.value = 0.5
    y.value = 0.5
    zoom.value = 1
    void window.api.getPortraitOriginal(props.figureId).then((src) => {
      if (!src) return
      const probe = new Image()
      probe.onload = () => {
        natSize.value = { w: probe.naturalWidth || 200, h: probe.naturalHeight || 200 }
        // 初始参数复刻默认裁切（立轴画像取顶部 4% 起），保证「打开后直接保存」不变
        const d = defaultCropAdjust(natSize.value.w, natSize.value.h)
        x.value = d.x
        y.value = d.y
        zoom.value = d.zoom
        imgSrc.value = src
        loadingOriginal.value = false
      }
      probe.onerror = () => {
        loadingOriginal.value = false
      }
      probe.src = src
    })
  }
})

/** 与主进程一致的裁切窗（原图像素坐标） */
const cropRect = computed(() =>
  computeCropRect(natSize.value.w, natSize.value.h, { x: x.value, y: y.value, zoom: zoom.value })
)

/**
 * 预览：把原图按「裁切窗 → 圆形预览框」的映射渲染。
 * 图片显示为 w×h * (框边长/裁切窗边长)，偏移 -left/top × 同比例 ——
 * 与主进程 sharp 的 extract + resize 完全等价，所见即所得。
 */
const previewStyle = computed<CSSProperties>(() => {
  const { w, h } = natSize.value
  const { left, top, size } = cropRect.value
  const k = 180 / size
  return {
    position: 'absolute',
    left: `${-left * k}px`,
    top: `${-top * k}px`,
    width: `${w * k}px`,
    height: `${h * k}px`,
    maxWidth: 'none',
    transition: 'left 0.1s ease-out, top 0.1s ease-out, width 0.1s ease-out, height 0.1s ease-out'
  }
})

function move(dx: number, dy: number, e?: MouseEvent): void {
  const step = e?.ctrlKey ? 0.015 : 0.06
  // 移动范围：裁切窗中心可在 [size/2, w-size/2] 内移动 → 归一化到 x/y 的 [min, max]
  const { w, h } = natSize.value
  const { size } = cropRect.value
  const half = size / 2
  const minX = half / w
  const maxX = 1 - half / w
  const minY = half / h
  const maxY = 1 - half / h
  x.value = Math.min(Math.max(x.value + dx * step, minX), maxX)
  y.value = Math.min(Math.max(y.value + dy * step, minY), maxY)
}

function scale(delta: number): void {
  zoom.value = Math.min(Math.max(zoom.value + delta, 1), 3)
}

const saving = ref(false)

async function save(): Promise<void> {
  saving.value = true
  try {
    const r = await window.api.recropPortrait(props.figureId, { x: x.value, y: y.value, zoom: zoom.value })
    if (r.success) {
      await portraitStore.refresh()
      ElMessage.success('头像已更新')
      visible.value = false
    } else {
      ElMessage.error(r.message)
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <el-dialog v-model="visible" width="380px" :title="`调整「${name}」的头像`" append-to-body>
    <div class="crop-dialog">
      <div class="preview-circle">
        <img v-if="imgSrc" :src="imgSrc" :alt="name" class="preview-img" :style="previewStyle" />
        <span v-else class="no-img">暂无头像</span>
      </div>
      <div class="controls">
        <div class="ctrl-row">
          <span class="ctrl-label">移动</span>
          <div class="dpad">
            <button class="dp up" @click="move(0, -1, $event)">↑</button>
            <button class="dp left" @click="move(-1, 0, $event)">←</button>
            <button class="dp right" @click="move(1, 0, $event)">→</button>
            <button class="dp down" @click="move(0, 1, $event)">↓</button>
          </div>
          <span class="fine-tune" title="按住 Ctrl 点击微调 1%">（Ctrl+点击微调）</span>
        </div>

        <div class="ctrl-row">
          <span class="ctrl-label">缩放</span>
          <el-button size="small" @click="scale(-0.2)">－</el-button>
          <span class="zoom-val">{{ zoom.toFixed(1) }}x</span>
          <el-button size="small" @click="scale(0.2)">＋</el-button>
        </div>
      </div>

      <div class="hint">目标：让人物面部位于圆形头像的中心。调整满意后保存。</div>
    </div>

    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="saving" @click="save">保存</el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.crop-dialog {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18px;
}

.preview-circle {
  position: relative;
  width: 180px;
  height: 180px;
  border-radius: 50%;
  border: 3px solid var(--sj-gold);
  overflow: hidden;
  background: var(--sj-bg);
  flex-shrink: 0;
}

/* 预览图由 inline style 控制绝对定位与尺寸（与主进程裁切几何等价） */
.preview-img {
  display: block;
  max-width: none;
}

.no-img {
  color: var(--sj-text-dim);
  font-size: 13px;
}

.controls {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.ctrl-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.ctrl-label {
  width: 36px;
  color: var(--sj-text-dim);
  font-size: 13px;
}

.dpad {
  display: grid;
  grid-template-columns: repeat(3, 32px);
  grid-template-rows: repeat(2, 32px);
  gap: 3px;
}

.dp {
  border: 1px solid var(--sj-border);
  background: var(--sj-card);
  color: var(--sj-text-soft);
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
}

.dp:hover {
  border-color: var(--sj-gold);
  color: var(--sj-gold);
}

.dp.up { grid-column: 2; grid-row: 1; }
.dp.left { grid-column: 1; grid-row: 2; }
.dp.right { grid-column: 3; grid-row: 2; }
.dp.down { grid-column: 2; grid-row: 2; }

.fine-tune {
  font-size: 11px;
  color: var(--sj-text-dim);
}

.zoom-val {
  min-width: 44px;
  text-align: center;
  font-size: 13px;
  color: var(--sj-text-soft);
}

.hint {
  font-size: 12px;
  color: var(--sj-text-dim);
  text-align: center;
  line-height: 1.7;
}
</style>
