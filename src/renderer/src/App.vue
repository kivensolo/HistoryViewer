<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import { useDataStore } from '@/stores/data'
import { useUserStore } from '@/stores/user'
import { usePortraitStore } from '@/stores/portraits'
import SearchDialog from '@/components/SearchDialog.vue'
import ContextMenu from '@/components/ContextMenu.vue'
import { ArrowLeft } from '@element-plus/icons-vue'

const dataStore = useDataStore()
const userStore = useUserStore()
const portraitStore = usePortraitStore()
const router = useRouter()
const route = useRoute()

const searchDialog = ref<InstanceType<typeof SearchDialog>>()

/** 是否有上一页可返回（vue-router hash 模式：history.state.position > 0） */
const canGoBack = computed(() => {
  void route.fullPath // 建立对路由的响应式依赖，导航后重新计算
  return (window.history.state?.position ?? 0) > 0
})

/** 是否有下一页可前进（vue-router 在离开历史条目时写入 forward 字段） */
const canGoForward = computed(() => {
  void route.fullPath
  return !!window.history.state?.forward
})

function goBack(): void {
  router.back()
}

function goForward(): void {
  router.forward()
}

// ---------- 滚动位置记忆 ----------
// 滚动容器 .content 跨路由复用（不是 window 滚动），因此需要手动记录/恢复：
// push 进新页面 → 回到顶部；back/forward 回旧页面 → 恢复离开时的位置。
// key 用 vue-router 写入 history.state.position 的历史条目序号，天然区分
// 「同一路由不同参数」的多次访问。
const contentEl = ref<HTMLElement>()
const scrollPositions = new Map<number, number>()
/** 当前展示页面对应的 history position（离开前用于保存 scrollTop） */
let currentPos: number | null = null
let restoring = false

function currentPosition(): number | null {
  const p = window.history.state?.position
  return typeof p === 'number' ? p : null
}

function onContentScroll(): void {
  if (restoring) return
  if (currentPos != null && contentEl.value) {
    scrollPositions.set(currentPos, contentEl.value.scrollTop)
  }
}

// 离开任何页面前：把当前 scrollTop 记到当前条目序号下
router.beforeEach(() => {
  if (currentPos != null && contentEl.value) {
    scrollPositions.set(currentPos, contentEl.value.scrollTop)
  }
})

// 导航完成后：按目标条目序号恢复位置（无记录则回顶部）
router.afterEach((_to, _from, failure) => {
  if (failure) return
  currentPos = currentPosition()
  const target = currentPos != null ? (scrollPositions.get(currentPos) ?? 0) : 0
  restoreScroll(target)
})

/**
 * 恢复/重置滚动位置：内容（图片、字体、懒加载组件）渲染可能晚于路由切换，
 * 用 rAF 重试若干帧直到 scrollTop 稳定命中目标或超时。
 */
function restoreScroll(target: number): void {
  const el = contentEl.value
  if (!el) return
  restoring = true
  el.scrollTop = target
  let frames = 0
  const tick = (): void => {
    if (!contentEl.value) {
      restoring = false
      return
    }
    const cur = contentEl.value
    // 目标位置超过当前可滚动高度时无法达到，以当前高度为上限
    const max = Math.max(0, cur.scrollHeight - cur.clientHeight)
    const want = Math.min(target, max)
    if (Math.abs(cur.scrollTop - want) > 1 && frames < 30) {
      cur.scrollTop = want
      frames++
      requestAnimationFrame(tick)
    } else {
      restoring = false
    }
  }
  requestAnimationFrame(tick)
}

// ---------- 导航右键菜单 ----------
const DETAIL_ROUTES = new Set(['dynasty', 'figure', 'event', 'media'])
const menuVisible = ref(false)
const menuX = ref(0)
const menuY = ref(0)

function closeMenu(): void {
  menuVisible.value = false
}

function isEditableTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  if (!el || !el.closest) return false
  return !!el.closest('input, textarea, select, [contenteditable="true"]')
}

function onContentContextMenu(e: MouseEvent): void {
  // 仅详情页启用导航菜单；输入框等可编辑区域保留系统默认菜单
  if (!route.name || !DETAIL_ROUTES.has(String(route.name))) return
  if (isEditableTarget(e.target)) return
  e.preventDefault()
  menuX.value = e.clientX
  menuY.value = e.clientY
  menuVisible.value = true
}

function onMenuBack(): void {
  closeMenu()
  router.back()
}

function onMenuForward(): void {
  closeMenu()
  router.forward()
}

onMounted(() => {
  void dataStore.init()
  void userStore.init()
  void portraitStore.init()
  window.addEventListener('keydown', onGlobalKeydown)
  currentPos = currentPosition()
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onGlobalKeydown)
})

function onGlobalKeydown(e: KeyboardEvent): void {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    searchDialog.value?.open()
  }
  // Alt + ← 返回上一级
  if (e.altKey && e.key === 'ArrowLeft') {
    e.preventDefault()
    goBack()
  }
  // Alt + → 前进
  if (e.altKey && e.key === 'ArrowRight') {
    e.preventDefault()
    goForward()
  }
}

function onPackChange(packId: string): void {
  dataStore.selectPack(packId)
  if (route.name !== 'home') router.push({ name: 'home' })
}
</script>

<template>
  <div class="app-shell">
    <aside class="sidebar">
      <div class="logo sj-serif">
        <span class="logo-mark">鉴</span>
        <span class="logo-text">史鉴</span>
      </div>

      <nav class="nav">
        <RouterLink to="/" class="nav-item" exact-active-class="active">
          <span class="nav-icon">⏳</span>总览时间线
        </RouterLink>
        <RouterLink to="/map" class="nav-item" active-class="active">
          <span class="nav-icon">🗺️</span>历史地图
        </RouterLink>
        <RouterLink to="/events" class="nav-item" active-class="active">
          <span class="nav-icon">📖</span>大事学习
        </RouterLink>
        <RouterLink to="/gallery" class="nav-item" active-class="active">
          <span class="nav-icon">🎬</span>影视馆
        </RouterLink>
        <RouterLink to="/search" class="nav-item" active-class="active">
          <span class="nav-icon">🔍</span>搜索
        </RouterLink>
        <RouterLink to="/favorites" class="nav-item" active-class="active">
          <span class="nav-icon">⭐</span>收藏与笔记
        </RouterLink>
        <RouterLink to="/manage" class="nav-item" active-class="active">
          <span class="nav-icon">📚</span>数据管理
        </RouterLink>
      </nav>

      <div class="sidebar-footer">
        <span class="kbd-hint">Ctrl + K 搜索 · Alt + ← 返回</span>
      </div>
    </aside>

    <div class="main-area">
      <header class="topbar">
        <button
          class="back-btn"
          :disabled="!canGoBack"
          title="返回上一级（Alt + ←）"
          @click="goBack"
        >
          <el-icon><ArrowLeft /></el-icon>
        </button>
        <div class="topbar-title sj-serif">{{ dataStore.pack?.meta.name ?? '史鉴' }}</div>
        <div class="topbar-right">
          <el-select
            v-if="dataStore.packs.length > 1"
            :model-value="dataStore.currentPackId"
            size="default"
            class="pack-select"
            @update:model-value="onPackChange"
          >
            <el-option
              v-for="p in dataStore.packs"
              :key="p.packId"
              :value="p.packId"
              :label="p.meta.name + (p.builtin ? '' : '（导入）')"
            />
          </el-select>
        </div>
      </header>

      <main
        ref="contentEl"
        class="content"
        @scroll.passive="onContentScroll"
        @contextmenu="onContentContextMenu"
      >
        <div v-if="!dataStore.ready" class="boot-loading">
          <span class="sj-serif">正在加载历史长卷……</span>
        </div>
        <RouterView v-else />
      </main>
    </div>

    <SearchDialog ref="searchDialog" />
    <ContextMenu
      :visible="menuVisible"
      :x="menuX"
      :y="menuY"
      :can-back="canGoBack"
      :can-forward="canGoForward"
      @back="onMenuBack"
      @forward="onMenuForward"
      @close="closeMenu"
    />
  </div>
</template>

<style scoped>
.app-shell {
  display: flex;
  height: 100%;
}

.sidebar {
  width: 210px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  background: var(--sj-bg-soft);
  border-right: 1px solid var(--sj-border);
}

.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 22px 20px 18px;
  font-size: 22px;
  letter-spacing: 6px;
  color: var(--sj-text);
}

.logo-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  background: var(--sj-accent);
  color: #fff;
  font-size: 18px;
  border-radius: 8px;
  letter-spacing: 0;
}

.logo-text {
  color: var(--sj-gold);
}

.nav {
  flex: 1;
  padding: 8px 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border-radius: 8px;
  color: var(--sj-text-soft);
  text-decoration: none;
  font-size: 14px;
  transition: all 0.15s;
}

.nav-item:hover {
  background: var(--sj-card-hover);
  color: var(--sj-text);
}

.nav-item.active {
  background: rgba(192, 57, 43, 0.18);
  color: var(--sj-accent-soft);
}

.nav-icon {
  width: 20px;
  text-align: center;
}

.sidebar-footer {
  padding: 14px 20px;
  border-top: 1px solid var(--sj-border);
}

.kbd-hint {
  font-size: 12px;
  color: var(--sj-text-dim);
}

.main-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.topbar {
  height: 52px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 14px;
  justify-content: space-between;
  padding: 0 24px;
  border-bottom: 1px solid var(--sj-border);
  background: var(--sj-bg);
}

.back-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border: 1px solid var(--sj-border);
  border-radius: 8px;
  background: transparent;
  color: var(--sj-gold);
  cursor: pointer;
  font-size: 16px;
  transition: all 0.15s;
}

.back-btn:hover:not(:disabled) {
  background: rgba(201, 160, 99, 0.12);
  border-color: var(--sj-gold);
}

.back-btn:disabled {
  color: var(--sj-text-dim);
  opacity: 0.35;
  cursor: default;
}

.topbar-title {
  font-size: 16px;
  letter-spacing: 2px;
  color: var(--sj-text-soft);
}

.pack-select {
  width: 180px;
}

.content {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
}

.boot-loading {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--sj-text-dim);
  letter-spacing: 3px;
  font-size: 16px;
}
</style>
