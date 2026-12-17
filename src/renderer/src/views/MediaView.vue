<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDataStore } from '@/stores/data'
import type { MatchType } from '@shared/types'
import EntityActions from '@/components/EntityActions.vue'
import EntityAvatar from '@/components/EntityAvatar.vue'

const route = useRoute()
const router = useRouter()
const dataStore = useDataStore()

const collapsed = ref(false)

const work = computed(() => dataStore.mediaById.get(route.params.id as string))

const dynasties = computed(() =>
  (work.value?.dynastyIds ?? [])
    .map((id) => dataStore.dynastyById.get(id))
    .filter(Boolean)
)

const filter = ref<'全部' | MatchType>('全部')

const mappings = computed(() => {
  if (filter.value === '全部') return work.value?.characterMappings ?? []
  return (work.value?.characterMappings ?? []).filter((c) => c.matchType === filter.value)
})

const realCount = computed(
  () => (work.value?.characterMappings ?? []).filter((c) => c.matchType !== '虚构人物').length
)
const fictionCount = computed(
  () => (work.value?.characterMappings ?? []).filter((c) => c.matchType === '虚构人物').length
)

const FILTERS: ('全部' | MatchType)[] = ['全部', '真实人物', '化名改编', '综合原型', '虚构人物']

function goFigure(id: string): void {
  router.push({ name: 'figure', params: { id } })
}

function goDynasty(id: string): void {
  router.push({ name: 'dynasty', params: { id } })
}

function tagType(m: MatchType): 'success' | 'warning' | 'info' | 'primary' {
  if (m === '真实人物') return 'success'
  if (m === '虚构人物') return 'info'
  return 'warning'
}

const TYPE_COLORS: Record<string, string> = {
  电视剧: '#9dbd6f',
  电影: '#6fb3d2',
  纪录片: '#c9a063'
}

const typeColor = computed(() => TYPE_COLORS[work.value?.type ?? ''] ?? '#6b7f9e')
</script>

<template>
  <div v-if="work" class="sj-page">
    <!-- 作品头部（可折叠） -->
    <div class="media-header" :class="{ collapsed }">
      <div class="media-title-row">
        <h1 class="media-title sj-serif">《{{ work.title }}》</h1>
        <el-tag effect="dark" round>{{ work.type }}</el-tag>
        <span class="media-year">{{ work.year }}</span>
        <span v-if="work.rating" class="media-rate">★ 豆瓣 {{ work.rating.toFixed(1) }}</span>
        <button class="collapse-btn" @click="collapsed = !collapsed">
          {{ collapsed ? '展开介绍 ▼' : '收起介绍 ▲' }}
        </button>
      </div>

      <el-collapse-transition>
        <div v-show="!collapsed">
          <div class="media-meta">
            <button
              v-for="d in dynasties"
              :key="d!.id"
              class="dyn-tag"
              :style="{ color: d!.color, borderColor: d!.color }"
              @click="goDynasty(d!.id)"
            >
              {{ d!.name }}
            </button>
          </div>
          <p class="media-desc">{{ work.description }}</p>
          <EntityActions entity-type="media" :entity-id="work.id" :title="work.title" />
        </div>
      </el-collapse-transition>

      <div v-show="collapsed" class="media-brief" :title="work.description">
        {{ work.description }}
      </div>
    </div>

    <!-- 人物对照表 -->
    <template v-if="work.characterMappings?.length">
      <div class="sj-section-title">
        剧中人物 ↔ 历史人物对照（{{ work.characterMappings.length }} 位）
      </div>
      <div class="map-summary">
        其中 <b class="c-real">{{ realCount }}</b> 位有真实历史对应，<b class="c-fic">{{ fictionCount }}</b> 位为纯虚构角色。
        点击人物名可跳转查看真实人物的一生。
      </div>

      <div class="filter-row">
        <el-radio-group v-model="filter">
          <el-radio-button v-for="f in FILTERS" :key="f" :value="f">{{ f }}</el-radio-button>
        </el-radio-group>
      </div>

      <div class="map-table">
        <div class="map-row map-head">
          <div class="col-char">剧中人物</div>
          <div class="col-real">历史原型</div>
          <div class="col-type">类型</div>
          <div class="col-note">对照说明</div>
        </div>
        <div
          v-for="c in mappings"
          :key="c.mediaCharacter"
          class="map-row"
          :class="{ clickable: !!c.figureId }"
          @click="c.figureId && goFigure(c.figureId)"
        >
          <div class="col-char">
            <EntityAvatar
              shape="square"
              :name="c.mediaCharacter"
              :size="34"
              :color="typeColor"
            />
            <span class="char-name">{{ c.mediaCharacter }}</span>
          </div>
          <div class="col-real" :class="{ linked: !!c.figureId }">
            <template v-if="c.figureId">
              <EntityAvatar :figure-id="c.figureId" :name="dataStore.figureById.get(c.figureId)?.name ?? ''" :size="34" />
              <span class="real-name">
                {{ dataStore.figureById.get(c.figureId)?.name }}
                <span v-if="dataStore.figureById.get(c.figureId)?.aliases?.chuoHao" class="real-alias">
                  （{{ dataStore.figureById.get(c.figureId)?.aliases?.chuoHao }}）
                </span>
              </span>
            </template>
            <template v-else>
              <span class="no-figure">—</span>
            </template>
          </div>
          <div class="col-type">
            <el-tag size="small" :type="tagType(c.matchType)" effect="plain" round>{{ c.matchType }}</el-tag>
          </div>
          <div class="col-note">{{ c.note || '—' }}</div>
        </div>
      </div>
    </template>

    <el-alert
      v-else
      type="info"
      :closable="false"
      title="该作品暂未收录人物对照表"
      description="纪录片类作品通常直接讲述历史本身，无需角色对照。"
      class="no-map"
    />
  </div>

  <div v-else class="sj-page">
    <el-empty description="未找到该影视作品（可能已切换数据包）" />
  </div>
</template>

<style scoped>
.media-header {
  background: var(--sj-card);
  border: 1px solid var(--sj-border);
  border-radius: 14px;
  padding: 22px 26px;
  margin-top: 8px;
}

.media-title-row {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.collapse-btn {
  margin-left: auto;
  background: transparent;
  border: 1px solid var(--sj-border);
  border-radius: 14px;
  padding: 3px 14px;
  color: var(--sj-text-dim);
  font-size: 12px;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.15s;
}

.collapse-btn:hover {
  color: var(--sj-gold);
  border-color: var(--sj-gold);
}

.media-brief {
  margin-top: 4px;
  font-size: 13px;
  color: var(--sj-text-dim);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.media-title {
  font-size: 28px;
  font-weight: 700;
  letter-spacing: 2px;
  margin: 0;
  color: var(--sj-gold);
}

.media-year {
  font-family: var(--sj-serif);
  color: var(--sj-text-soft);
}

.media-rate {
  color: #e0a94e;
  font-size: 13px;
}

.media-meta {
  display: flex;
  gap: 8px;
  margin-top: 10px;
  flex-wrap: wrap;
}

.dyn-tag {
  background: transparent;
  border: 1px solid;
  border-radius: 12px;
  padding: 2px 12px;
  font-size: 12px;
  cursor: pointer;
}

.media-desc {
  margin: 12px 0;
  line-height: 1.9;
  color: var(--sj-text-soft);
  font-size: 14px;
}

.map-summary {
  font-size: 13px;
  color: var(--sj-text-dim);
  margin-bottom: 10px;
  line-height: 1.8;
}

.c-real {
  color: #67c23a;
}

.c-fic {
  color: var(--sj-text-dim);
}

.filter-row {
  margin-bottom: 12px;
}

.map-table {
  border: 1px solid var(--sj-border);
  border-radius: 10px;
  overflow: hidden;
}

.map-row {
  display: grid;
  grid-template-columns: 170px 200px 100px 1fr;
  border-bottom: 1px solid var(--sj-border);
  font-size: 14px;
}

.map-row:last-child {
  border-bottom: none;
}

.map-head {
  background: var(--sj-bg-soft);
  color: var(--sj-text-dim);
  font-size: 14px;
  font-weight: 600;
}

.map-row > div {
  padding: 11px 14px;
  line-height: 1.7;
}

.map-row.clickable {
  cursor: pointer;
}

.map-row.clickable:hover {
  background: var(--sj-card-hover);
}

.col-char {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 600;
  color: var(--sj-text);
}

.col-real {
  display: flex;
  align-items: center;
  gap: 10px;
}

.col-real.linked {
  color: var(--sj-gold);
  cursor: pointer;
  font-weight: 600;
}

.map-row.clickable:hover .col-real.linked {
  text-decoration: underline;
}

.real-alias {
  font-size: 13px;
  color: var(--sj-text-dim);
  font-weight: normal;
}

.no-figure {
  color: var(--sj-text-dim);
}

.col-note {
  color: var(--sj-text-soft);
}

.no-map {
  margin-top: 20px;
}

@media (max-width: 900px) {
  .map-row {
    grid-template-columns: 1fr 1fr;
  }

  .map-head {
    display: none;
  }

  .col-type,
  .col-note {
    grid-column: 1 / -1;
    border-top: 1px dashed var(--sj-border);
  }
}
</style>
