<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useDataStore } from '@/stores/data'
import { useUserStore } from '@/stores/user'
import { usePortraitStore } from '@/stores/portraits'
import type { DataPack } from '@shared/types'

const dataStore = useDataStore()
const userStore = useUserStore()
const portraitStore = usePortraitStore()
const importing = ref(false)

const packs = computed(() => dataStore.packs)
const importedPacks = computed(() => packs.value.filter((p) => !p.builtin))
const selectedPacks = computed(() => importedPacks.value.filter((p) => selected.value.includes(p.packId)))

// —— 人物头像批量获取 ——
const fetchingAll = ref(false)
const progressInfo = ref<{ done: number; total: number; current: string } | null>(null)

const portraitCount = computed(() => Object.keys(portraitStore.map).length)
/** 当前数据包中已有头像的人物数（头像缓存全局共享，展示按包统计而非缓存总数） */
const portraitCountOfCurrentPack = computed(
  () => dataStore.figures.filter((f) => portraitStore.get(f.id)).length
)
const figureCount = computed(() => dataStore.figures.length)

const unsubscribe = window.api.onPortraitProgress((p) => {
  progressInfo.value = p
})

onBeforeUnmount(() => {
  unsubscribe()
})

async function fetchAllPortraits(): Promise<void> {
  if (fetchingAll.value) return
  try {
    await ElMessageBox.confirm(
      `将联网为当前数据包的 ${figureCount.value} 位人物逐个获取头像（已获取 ${portraitCountOfCurrentPack.value} 位将跳过）。
来源依次尝试维基百科与百度百科，过程可能需要数分钟，取决于网络。`,
      '批量获取人物头像',
      { confirmButtonText: '开始获取', cancelButtonText: '取消' }
    )
  } catch {
    return
  }
  await runFetchAll(false)
}

async function refetchAllPortraits(): Promise<void> {
  if (fetchingAll.value) return
  try {
    await ElMessageBox.confirm(
      '将清空现有头像缓存，按智能裁切（立轴画像自动面部居中）重新获取全部人物。耗时约数分钟，确定继续？',
      '重新智能获取全部头像',
      { confirmButtonText: '清空并重取', cancelButtonText: '取消', type: 'warning' }
    )
  } catch {
    return
  }
  await window.api.clearPortraits()
  await portraitStore.refresh()
  await runFetchAll(true)
}

async function runFetchAll(_isRefetch: boolean): Promise<void> {
  fetchingAll.value = true
  progressInfo.value = { done: 0, total: figureCount.value, current: '' }
  try {
    const figures = dataStore.figures.map((f) => ({
      id: f.id,
      name: f.name,
      alts: [f.aliases?.chuoHao, ...(f.aliases?.other ?? [])].filter(Boolean) as string[]
    }))
    const r = await window.api.fetchAllPortraits(figures)
    await portraitStore.refresh()
    if (r.failed > 0) {
      ElMessage.warning(`完成：成功 ${r.done} 位，失败 ${r.failed} 位（如 ${r.failedNames.slice(0, 3).join('、')}…）`)
    } else {
      ElMessage.success(`全部完成！成功获取 ${r.done} 位人物头像`)
    }
  } catch (e) {
    ElMessage.error(`批量获取出错：${String(e)}`)
  } finally {
    fetchingAll.value = false
    progressInfo.value = null
  }
}

const progressPercent = computed(() =>
  progressInfo.value && progressInfo.value.total > 0
    ? Math.round((progressInfo.value.done / progressInfo.value.total) * 100)
    : 0
)

async function importPack(): Promise<void> {
  importing.value = true
  try {
    const res = await window.api.importPack()
    if (res.success) {
      ElMessage.success(res.message)
      await dataStore.reload()
    } else if (!res.message.includes('取消')) {
      ElMessage.error(res.message)
    }
  } finally {
    importing.value = false
  }
}

async function removePack(pack: DataPack): Promise<void> {
  await removePacks([pack])
}

/** 该包全部实体 id 集合（用于笔记归属判断） */
function entityIdsOf(pack: DataPack): Set<string> {
  const ids = new Set<string>()
  for (const d of pack.dynasties) ids.add(d.id)
  for (const f of pack.figures) ids.add(f.id)
  for (const e of pack.events) ids.add(e.id)
  for (const m of pack.media) ids.add(m.id)
  return ids
}

async function removePacks(list: DataPack[]): Promise<void> {
  if (!list.length) return
  const names = list.map((p) => `「${p.meta.name}」`).join('')
  // 统计关联数据量
  let favN = 0
  let masteredN = 0
  const noteIds = new Set<string>()
  for (const p of list) {
    favN += userStore.favorites.filter((f) => f.packId === p.packId).length
    masteredN += Object.keys(userStore.mastered).filter((k) => k.startsWith(`${p.packId}:`)).length
    for (const id of entityIdsOf(p)) noteIds.add(id)
  }
  const noteN = Object.keys(userStore.notes).filter((k) => noteIds.has(k.split(':')[1] ?? '')).length

  try {
    const { value } = await ElMessageBox.prompt(
      `确定删除 ${names}？\n\n关联数据：${favN} 条收藏 · ${noteN} 条笔记 · ${masteredN} 个已掌握事件\n` +
        `如需一并清理关联数据，请输入 yes；只删数据包请直接确定（收藏/笔记将保留但无法跳转）。`,
      `删除 ${list.length} 个数据包`,
      {
        type: 'warning',
        confirmButtonText: '删除',
        cancelButtonText: '取消',
        inputPlaceholder: '输入 yes 同时清理收藏/笔记/学习进度（可选）'
      }
    )
    const purge = String(value ?? '').trim().toLowerCase() === 'yes'
    for (const p of list) {
      await window.api.removePack(p.packId)
      if (purge) await userStore.purgeByPack(p.packId, entityIdsOf(p))
    }
    await dataStore.reload()
    selected.value = []
    ElMessage.success(`已删除 ${names}${purge ? '（含关联数据）' : ''}`)
  } catch {
    /* 用户取消 */
  }
}

// —— 多选 ——
const selected = ref<string[]>([])

</script>

<template>
  <div class="sj-page">
    <h1 class="sj-page-title">数据管理</h1>

    <div class="sj-section-title">已安装的数据包（{{ packs.length }}）</div>
    <div v-if="importedPacks.length" class="batch-bar">
      <el-checkbox-group v-model="selected">
        <el-checkbox v-for="p in importedPacks" :key="p.packId" :value="p.packId">{{ p.meta.name }}</el-checkbox>
      </el-checkbox-group>
      <el-button
        size="small"
        type="danger"
        :disabled="!selected.length"
        @click="removePacks(selectedPacks)"
      >
        批量删除（{{ selected.length }}）
      </el-button>
    </div>
    <div class="pack-list">
      <div v-for="p in packs" :key="p.packId" class="pack-card">
        <div class="pack-head">
          <span class="pack-name sj-serif">{{ p.meta.name }}</span>
          <el-tag v-if="p.builtin" size="small" type="info" effect="plain">内置（不可删除）</el-tag>
          <el-tag v-else size="small" type="warning" effect="plain">导入</el-tag>
          <span v-if="p.packId === dataStore.currentPackId" class="in-use">当前使用</span>
          <button v-if="!p.builtin" class="pack-remove" @click="removePack(p)">删除</button>
        </div>
        <div class="pack-desc">{{ p.meta.description }}</div>
        <div class="pack-stats">
          {{ p.dynasties.length }} 朝代 · {{ p.figures.length }} 人物 · {{ p.events.length }} 事件 ·
          {{ p.relationships.length }} 关系 · {{ p.media.length }} 影视
        </div>
      </div>
    </div>

    <div class="sj-section-title">人物头像</div>
    <div class="sj-card portrait-card">
      <div class="portrait-line">
        <span>
          当前数据包已有头像 <b class="c-gold">{{ portraitCountOfCurrentPack }}</b> / {{ figureCount }} 位人物。
          未获取的人物显示姓氏圆章；联网获取成功后将显示真实画像（来源于维基百科/百度百科，缓存到本地后离线可用）。
        </span>
      </div>
      <div v-if="progressInfo" class="portrait-progress">
        <el-progress :percentage="progressPercent" :stroke-width="10" />
        <div class="progress-label">
          正在获取：{{ progressInfo.current || '完成中…' }}（{{ progressInfo.done }} / {{ progressInfo.total }}）
        </div>
      </div>
      <div class="portrait-actions">
        <el-button type="primary" :loading="fetchingAll" @click="fetchAllPortraits">
          {{ fetchingAll ? '获取中…' : portraitCount > 0 ? '继续获取缺失头像' : '联网批量获取头像' }}
        </el-button>
        <el-button
          :disabled="fetchingAll || portraitCount === 0"
          title="清空现有头像，按智能裁切（立轴画像面部居中）重新获取全部"
          @click="refetchAllPortraits"
        >
          重新智能获取全部
        </el-button>
      </div>
    </div>

    <div class="sj-section-title">导入其他国家历史数据包</div>
    <div class="sj-card import-card">
      <p class="import-desc">
        历史数据以「数据包」文件夹的形式组织，内置中国史，你也可以自己制作其他国家（如日本史、罗马史）的数据包导入。
      </p>
      <el-button type="primary" :loading="importing" @click="importPack">
        {{ importing ? '导入中…' : '选择文件夹导入数据包' }}
      </el-button>
    </div>

    <div class="sj-section-title">数据包格式说明</div>
    <div class="sj-card format-card">
      <p>数据包是一个文件夹，内含以下 JSON 文件（同前缀的多个文件会自动合并，如 <code>figures-japan.json</code>）：</p>
      <ul>
        <li><code>meta.json</code> —— <b>必需</b>：数据包信息（id、name、description、起止年份）</li>
        <li><code>dynasties*.json</code> —— 时期/王朝：id、name、startYear（负数=公元前）、endYear、color、description，可选 capital、founderId、emperors（庙号/谥号/年号）、parentDynastyId、figureGroups（人物志分类：name + members[figureId, tagline?]）</li>
        <li><code>figures*.json</code> —— 人物：id、name、roles、dynastyIds、description，可选 aliases（字/号/庙号/谥号/绰号）、生卒年、quote</li>
        <li><code>events*.json</code> —— 事件：id、name、year、dynastyId、importance(1-3)、description，可选 background（历史背景：为什么会发生）、impact（历史影响）、participants（人物 id + 在事件中的角色）</li>
        <li><code>relationships*.json</code> —— 人物关系：fromFigureId、toFigureId、type、description</li>
        <li><code>media*.json</code> —— 影视：id、title、year、type、dynastyIds、description，可选 characterMappings（剧中人物↔历史人物对照）</li>
      </ul>
      <p class="hint">
        💡 推荐做法：把 <code>resources/data/china</code> 目录复制一份作为模板修改。导入时会自动校验所有 id 引用，
        校验通过后拷贝到用户数据目录并出现在顶部国家切换中。
      </p>
      <pre class="sample">{
  "id": "japan",
  "name": "日本",
  "description": "从绳文时代到幕末……",
  "startYear": -10000,
  "endYear": 1868
}</pre>
    </div>
  </div>
</template>

<style scoped>
.pack-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(380px, 1fr));
  gap: 10px;
}

.pack-card {
  background: var(--sj-card);
  border: 1px solid var(--sj-border);
  border-radius: 10px;
  padding: 16px 18px;
}

.pack-head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.pack-name {
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 2px;
  color: var(--sj-gold);
}

.in-use {
  font-size: 12px;
  color: var(--sj-accent-soft);
}

.batch-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  margin-bottom: 10px;
  background: var(--sj-card);
  border: 1px dashed var(--sj-border);
  border-radius: 10px;
}

.pack-remove {
  margin-left: auto;
  background: none;
  border: 1px solid var(--sj-border);
  border-radius: 6px;
  color: var(--sj-text-dim);
  font-size: 12px;
  padding: 2px 10px;
  cursor: pointer;
}

.pack-remove:hover {
  color: var(--sj-accent-soft);
  border-color: var(--sj-accent-soft);
}

.pack-desc {
  margin: 10px 0;
  font-size: 13px;
  color: var(--sj-text-soft);
  line-height: 1.7;
}

.pack-stats {
  font-size: 12px;
  color: var(--sj-text-dim);
}

.portrait-card {
  font-size: 13px;
  color: var(--sj-text-soft);
  line-height: 1.8;
}

.portrait-line {
  margin-bottom: 12px;
}

.c-gold {
  color: var(--sj-gold);
  font-size: 15px;
}

.portrait-progress {
  margin-bottom: 14px;
}

.portrait-actions {
  display: flex;
  gap: 10px;
}

.progress-label {
  font-size: 12px;
  color: var(--sj-text-dim);
  margin-top: 6px;
}

.import-card p {
  margin: 0 0 14px;
  font-size: 14px;
  color: var(--sj-text-soft);
  line-height: 1.8;
}

.format-card {
  font-size: 13px;
  color: var(--sj-text-soft);
  line-height: 1.9;
}

.format-card code {
  background: var(--sj-bg-soft);
  padding: 1px 6px;
  border-radius: 4px;
  color: var(--sj-gold);
  font-size: 12px;
}

.format-card ul {
  padding-left: 20px;
}

.format-card li {
  margin: 4px 0;
}

.hint {
  color: var(--sj-text-dim);
  font-size: 12px;
}

.sample {
  background: var(--sj-bg-soft);
  border: 1px solid var(--sj-border);
  border-radius: 8px;
  padding: 12px 16px;
  font-size: 12px;
  color: var(--sj-text-soft);
  overflow-x: auto;
}
</style>
