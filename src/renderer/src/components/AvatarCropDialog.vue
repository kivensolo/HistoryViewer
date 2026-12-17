<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { usePortraitStore } from '@/stores/portraits'

/**
 * 头像裁切手动微调：以 CSS（transform + object-position）实时预览，
 * 保存时由主进程 sharp 精确执行同等几何变换并覆盖缓存。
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

watch(visible, (v) => {
  if (v) {
    x.value = 0.5
    y.value = 0.5
    zoom.value = 1
  }
})

const imgSrc = computed(() => portraitStore.get(props.figureId))

const previewStyle = computed(() => ({
  objectFit: 'cover' as const,
  objectPosition: `${x.value * 100}% ${y.value * 100}%`,
  transform: `scale(${zoom.value})`
}))

function move(dx: number, dy: number, e?: MouseEvent): void {
  const step = e?.ctrlKey ? 0.015 : 0.06
  x.value = Math.min(Math.max(x.value + dx * step, 0), 1)
  y.value = Math.min(Math.max(y.value + dy * step, 0), 1)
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
  width: 180px;
  height: 180px;
  border-radius: 50%;
  border: 3px solid var(--sj-gold);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--sj-bg);
}

.preview-img {
  width: 100%;
  height: 100%;
  transition: transform 0.12s ease-out, object-position 0.12s ease-out;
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
