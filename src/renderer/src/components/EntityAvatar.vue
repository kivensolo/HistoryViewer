<script setup lang="ts">
import { computed } from 'vue'
import { usePortraitStore } from '@/stores/portraits'

/**
 * 头像组件：
 * - shape="circle"：历史人物 —— 优先显示在线获取的真实画像，无缓存时显示姓氏圆章
 * - shape="square"：剧中人物 —— 方形剧风格徽章（作品类型色底 + 角色名首字）
 */
const props = withDefaults(
  defineProps<{
    figureId?: string
    name: string
    size?: number
    shape?: 'circle' | 'square'
    color?: string
    fontSize?: number
  }>(),
  { size: 42, shape: 'circle', color: undefined, fontSize: undefined }
)

const portraitStore = usePortraitStore()

const img = computed(() => (props.figureId ? portraitStore.get(props.figureId) : undefined))

/** 圆章显示姓名最后一个字（古人以名行世，如「李白」显「白」），单名显首字 */
const char = computed(() => {
  const n = props.name.replace(/[（(].*?[)）]/g, '').trim()
  return n.length >= 2 ? n[n.length - 1] : n[0] ?? '?'
})
</script>

<template>
  <div
    class="entity-avatar"
    :class="shape"
    :style="{
      width: size + 'px',
      height: size + 'px',
      borderColor: color ?? 'var(--sj-gold)',
      color: color ?? 'var(--sj-gold)',
      '--c': color ?? '#6b7f9e',
      fontSize: (fontSize ?? Math.round(size * 0.46)) + 'px'
    }"
  >
    <img v-if="img" :src="img" :alt="name" />
    <span v-else class="fallback-char">{{ char }}</span>
  </div>
</template>

<style scoped>
.entity-avatar {
  position: relative;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background: var(--sj-bg);
  font-family: var(--sj-serif);
  font-weight: 700;
}

.entity-avatar.circle {
  border: 2px solid;
  border-radius: 50%;
}

.entity-avatar.square {
  border-radius: 22%;
  background: color-mix(in srgb, var(--c, #6b7f9e) 30%, var(--sj-bg));
  color: #fff;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.5);
  border: 1px solid color-mix(in srgb, var(--c, #6b7f9e) 60%, transparent);
}

.entity-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.fallback-char {
  line-height: 1;
}
</style>
