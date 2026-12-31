<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'

/**
 * 详情页右键导航菜单（仿浏览器）：返回 / 前进。
 * 位置为 fixed，会自动 clamp 到视口内；点击菜单外、Esc、滚动、路由变化、窗口失焦均关闭。
 */
const props = defineProps<{
  visible: boolean
  x: number
  y: number
  canBack: boolean
  canForward: boolean
}>()

const emit = defineEmits<{
  back: []
  forward: []
  close: []
}>()

const menuEl = ref<HTMLElement>()
const pos = ref({ left: 0, top: 0 })

/** 依据实际菜单尺寸把坐标夹进视口，避免菜单溢出屏幕 */
function place(): void {
  const el = menuEl.value
  if (!el) return
  const pad = 8
  const w = el.offsetWidth || 180
  const h = el.offsetHeight || 90
  const left = Math.min(Math.max(props.x, pad), window.innerWidth - w - pad)
  const top = Math.min(Math.max(props.y, pad), window.innerHeight - h - pad)
  pos.value = { left, top }
}

function onDocPointerDown(e: MouseEvent): void {
  if (menuEl.value && !menuEl.value.contains(e.target as Node)) emit('close')
}

function onKeydown(e: KeyboardEvent): void {
  if (e.key === 'Escape') emit('close')
}

function onAnyScroll(): void {
  emit('close')
}

function attach(): void {
  void nextTick(place)
  document.addEventListener('mousedown', onDocPointerDown, true)
  document.addEventListener('contextmenu', onDocPointerDown, true)
  document.addEventListener('keydown', onKeydown, true)
  window.addEventListener('blur', close)
  window.addEventListener('resize', close)
  // 延迟一帧再监听滚动：打开菜单的那次点击可能伴随 scrollIntoView 的异步 scroll 事件，
  // 若同步注册会被立即误关（滚动关闭仅对「打开后用户主动滚动」生效）
  requestAnimationFrame(() => {
    if (props.visible) window.addEventListener('scroll', onAnyScroll, true)
  })
}

function detach(): void {
  document.removeEventListener('mousedown', onDocPointerDown, true)
  document.removeEventListener('contextmenu', onDocPointerDown, true)
  document.removeEventListener('keydown', onKeydown, true)
  window.removeEventListener('blur', close)
  window.removeEventListener('resize', close)
  window.removeEventListener('scroll', onAnyScroll, true)
}

function close(): void {
  emit('close')
}

watch(
  () => props.visible,
  (v) => {
    if (v) attach()
    else detach()
  }
)

// 右键位置变化时重新定位
watch(
  () => [props.x, props.y],
  () => {
    if (props.visible) void nextTick(place)
  }
)

onBeforeUnmount(detach)

function pick(kind: 'back' | 'forward'): void {
  if (kind === 'back' && props.canBack) emit('back')
  else if (kind === 'forward' && props.canForward) emit('forward')
  else emit('close')
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="visible"
      ref="menuEl"
      class="sj-context-menu"
      :style="{ left: pos.left + 'px', top: pos.top + 'px' }"
      role="menu"
      @contextmenu.prevent
    >
      <button
        class="ctx-item"
        :class="{ disabled: !canBack }"
        role="menuitem"
        :disabled="!canBack"
        @click="pick('back')"
      >
        <span class="ctx-label">返回</span>
        <span class="ctx-kbd">Alt + ←</span>
      </button>
      <button
        class="ctx-item"
        :class="{ disabled: !canForward }"
        role="menuitem"
        :disabled="!canForward"
        @click="pick('forward')"
      >
        <span class="ctx-label">前进</span>
        <span class="ctx-kbd">Alt + →</span>
      </button>
    </div>
  </Teleport>
</template>

<style scoped>
.sj-context-menu {
  position: fixed;
  z-index: 3000;
  min-width: 176px;
  padding: 6px;
  background: var(--sj-card);
  border: 1px solid var(--sj-border-light);
  border-radius: 10px;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.5);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.ctx-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 8px 12px;
  border: none;
  border-radius: 7px;
  background: transparent;
  color: var(--sj-text);
  font-family: var(--sj-sans);
  font-size: 14px;
  text-align: left;
  cursor: pointer;
  transition: background 0.12s;
}

.ctx-item:hover:not(.disabled) {
  background: color-mix(in srgb, var(--sj-gold) 16%, transparent);
  color: var(--sj-gold);
}

.ctx-item.disabled {
  color: var(--sj-text-dim);
  opacity: 0.45;
  cursor: default;
}

.ctx-kbd {
  font-size: 12px;
  color: var(--sj-text-dim);
}

.ctx-item:hover:not(.disabled) .ctx-kbd {
  color: var(--sj-gold);
}
</style>
