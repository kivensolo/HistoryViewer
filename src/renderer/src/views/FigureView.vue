<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useDataStore, formatYear, type RelatedFigureEntry, type FigureMediaEntry, type FigureEventEntry } from '@/stores/data'
import { usePortraitStore } from '@/stores/portraits'
import RelationGraph from '@/components/RelationGraph.vue'
import EntityActions from '@/components/EntityActions.vue'
import EntityAvatar from '@/components/EntityAvatar.vue'
import AvatarCropDialog from '@/components/AvatarCropDialog.vue'

const route = useRoute()
const router = useRouter()
const dataStore = useDataStore()
const portraitStore = usePortraitStore()

const fetchingPortrait = ref(false)
const cropVisible = ref(false)

/** 备选称谓（常见称呼比本名更易搜到画像，如「武曌」→「武则天」） */
const altNames = computed(() => {
  const f = figure.value
  if (!f?.aliases) return []
  return [f.aliases.chuoHao, ...(f.aliases.other ?? [])].filter(Boolean) as string[]
})

async function fetchPortrait(): Promise<void> {
  if (!figure.value || fetchingPortrait.value) return
  fetchingPortrait.value = true
  try {
    const r = await portraitStore.fetchOne(figure.value.id, figure.value.name, altNames.value)
    if (r.success) ElMessage.success(r.message)
    else ElMessage.error(r.message)
  } finally {
    fetchingPortrait.value = false
  }
}

const hasPortrait = computed(() =>
  figure.value ? !!portraitStore.get(figure.value.id) : false
)

const figure = computed(() => dataStore.figureById.get(route.params.id as string))
const dynasties = computed(() =>
  (figure.value?.dynastyIds ?? [])
    .map((id) => dataStore.dynastyById.get(id))
    .filter(Boolean)
)

const lifeSpan = computed(() => {
  const f = figure.value
  if (!f) return ''
  const birth = f.birthYear !== undefined ? formatYear(f.birthYear) : '？'
  const death = f.deathYear !== undefined ? formatYear(f.deathYear) : '？'
  return `${birth} — ${death}`
})

const relations = computed<RelatedFigureEntry[]>(() =>
  figure.value ? dataStore.figureRelations(figure.value.id) : []
)

const figureEvents = computed<FigureEventEntry[]>(() =>
  figure.value ? dataStore.figureEvents(figure.value.id) : []
)

const figureMedia = computed<FigureMediaEntry[]>(() =>
  figure.value ? dataStore.figureMedia(figure.value.id) : []
)

/** 称呼徽章列表 */
const aliasBadges = computed(() => {
  const a = figure.value?.aliases
  if (!a) return [] as { label: string; value: string; kind: string }[]
  const out: { label: string; value: string; kind: string }[] = []
  if (a.zi) out.push({ label: '字', value: a.zi, kind: 'zi' })
  if (a.hao) out.push({ label: '号', value: a.hao, kind: 'hao' })
  if (a.miaoHao) out.push({ label: '庙号', value: a.miaoHao, kind: 'miao' })
  if (a.shiHao) out.push({ label: '谥号', value: a.shiHao, kind: 'shi' })
  if (a.chuoHao) out.push({ label: '称谓', value: a.chuoHao, kind: 'chuo' })
  for (const o of a.other ?? []) out.push({ label: '别名', value: o, kind: 'other' })
  return out
})

function goFigure(id: string): void {
  router.push({ name: 'figure', params: { id } })
}

function goEvent(id: string): void {
  router.push({ name: 'event', params: { id } })
}

function goDynasty(id: string): void {
  router.push({ name: 'dynasty', params: { id } })
}

function goMedia(id: string): void {
  router.push({ name: 'media', params: { id } })
}
</script>

<template>
  <div v-if="figure" class="sj-page">
    <!-- 人物头部 -->
    <div class="fig-header">
      <div class="fig-avatar-wrap">
        <EntityAvatar
          :figure-id="figure.id"
          :name="figure.name"
          :size="88"
          :color="dynasties[0]?.color"
        />
        <button
          class="fetch-portrait-btn"
          :class="{ has: hasPortrait }"
          :title="hasPortrait ? '重新获取真实画像' : '联网获取真实画像（维基百科/百度百科）'"
          :disabled="fetchingPortrait"
          @click="fetchPortrait"
        >
          {{ fetchingPortrait ? '…' : hasPortrait ? '↻' : '🖼' }}
        </button>
        <button
          v-if="hasPortrait"
          class="crop-portrait-btn"
          title="调整头像裁切（让面部居中）"
          @click="cropVisible = true"
        >
          ⤢
        </button>
        <AvatarCropDialog v-model="cropVisible" :figure-id="figure.id" :name="figure.name" />
      </div>

      <div class="fig-head-body">
        <div class="fig-title-row">
          <h1 class="fig-name sj-serif">{{ figure.name }}</h1>
          <div class="fig-roles">
            <el-tag v-for="r in figure.roles" :key="r" size="small" effect="plain" round>{{ r }}</el-tag>
          </div>
        </div>

        <div class="fig-meta">
          <span class="life">{{ lifeSpan }}</span>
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

        <!-- 称呼徽章 -->
        <div v-if="aliasBadges.length" class="alias-row">
          <div v-for="(b, i) in aliasBadges" :key="i" class="alias-badge" :class="b.kind">
            <span class="alias-label">{{ b.label }}</span>
            <span class="alias-value">{{ b.value }}</span>
          </div>
        </div>
      </div>

      <EntityActions entity-type="figure" :entity-id="figure.id" :title="figure.name" />
    </div>

    <blockquote v-if="figure.quote" class="fig-quote">
      <span class="quote-mark">❝</span>
      {{ figure.quote }}
    </blockquote>

    <!-- 双栏主体：左半生平/评价/事件/影视，右半关系网络 -->
    <div class="fig-body">
      <div class="fig-left">
        <div class="sj-section-title">生平</div>
        <p class="fig-desc">{{ figure.description }}</p>

        <!-- 后世评价 -->
        <template v-if="figure.assessment">
          <div class="sj-section-title">后世评价与历史影响</div>
          <blockquote class="fig-assessment">
            <span class="quote-mark">❝</span>
            {{ figure.assessment }}
          </blockquote>
        </template>

        <!-- 参与事件 -->
        <template v-if="figureEvents.length">
          <div class="sj-section-title">亲历事件（{{ figureEvents.length }}）</div>
          <div class="evt-list">
            <div v-for="{ event, role } in figureEvents" :key="event.id" class="evt-item" @click="goEvent(event.id)">
              <span class="evt-year">{{ formatYear(event.year) }}</span>
              <span class="evt-name">{{ event.name }}</span>
              <span class="evt-role">{{ role }}</span>
            </div>
          </div>
        </template>

        <!-- 相关影视 -->
        <template v-if="figureMedia.length">
          <div class="sj-section-title">影视形象（{{ figureMedia.length }}）—— 剧中角色与史实对照</div>
          <div class="media-rel-list">
            <div v-for="{ work, mapping } in figureMedia" :key="work.id + mapping.mediaCharacter" class="media-rel" @click="goMedia(work.id)">
              <div class="mr-title">
                《{{ work.title }}》（{{ work.year }} · {{ work.type }}）
                <span v-if="work.rating" class="mr-rate">★ {{ work.rating }}</span>
              </div>
              <div class="mr-role">
                剧中角色：<b>{{ mapping.mediaCharacter }}</b>
                <el-tag size="small" :type="mapping.matchType === '虚构人物' ? 'info' : 'warning'" effect="plain" round>
                  {{ mapping.matchType }}
                </el-tag>
              </div>
              <div v-if="mapping.note" class="mr-note">{{ mapping.note }}</div>
            </div>
          </div>
        </template>
      </div>

      <div class="fig-right">
        <!-- 关系图 -->
        <div class="sj-section-title">人物关系网络</div>
        <RelationGraph :center="figure" :relations="relations" />

        <template v-if="relations.length">
          <div class="sj-section-title">关系明细（{{ relations.length }}）</div>
          <div class="rel-list">
            <div v-for="{ rel, other } in relations" :key="other.id + rel.type" class="rel-item" @click="goFigure(other.id)">
              <span class="rel-other">{{ other.name }}</span>
              <span class="rel-type" :class="{ hostile: rel.type.includes('敌') || rel.type.includes('杀') || rel.type.includes('冤') }">
                {{ rel.type }}
              </span>
              <span class="rel-desc">{{ rel.description }}</span>
            </div>
          </div>
        </template>
      </div>
    </div>
  </div>
    <template v-if="figureEvents.length">
      <div class="sj-section-title">亲历事件（{{ figureEvents.length }}）</div>
      <div class="evt-list">
        <div v-for="{ event, role } in figureEvents" :key="event.id" class="evt-item" @click="goEvent(event.id)">
          <span class="evt-year">{{ formatYear(event.year) }}</span>
          <span class="evt-name">{{ event.name }}</span>
          <span class="evt-role">{{ role }}</span>
        </div>
      </div>
    </template>

    <!-- 相关影视 -->
    <template v-if="figureMedia.length">
      <div class="sj-section-title">影视形象（{{ figureMedia.length }}）—— 剧中角色与史实对照</div>
      <div class="media-rel-list">
        <div v-for="{ work, mapping } in figureMedia" :key="work.id + mapping.mediaCharacter" class="media-rel" @click="goMedia(work.id)">
          <div class="mr-title">
            《{{ work.title }}》（{{ work.year }} · {{ work.type }}）
            <span v-if="work.rating" class="mr-rate">★ {{ work.rating }}</span>
          </div>
          <div class="mr-role">
            剧中角色：<b>{{ mapping.mediaCharacter }}</b>
            <el-tag size="small" :type="mapping.matchType === '虚构人物' ? 'info' : 'warning'" effect="plain" round>
              {{ mapping.matchType }}
            </el-tag>
          </div>
          <div v-if="mapping.note" class="mr-note">{{ mapping.note }}</div>
        </div>
      </div>
    </template>
  </div>

  <div v-else class="sj-page">
    <el-empty description="未找到该人物（可能已切换数据包）" />
  </div>
</template>

<style scoped>
.fig-header {
  display: flex;
  gap: 20px;
  align-items: flex-start;
  background: var(--sj-card);
  border: 1px solid var(--sj-border);
  border-radius: 14px;
  padding: 22px 26px;
  margin-top: 8px;
}

.fig-avatar-wrap {
  position: relative;
  flex-shrink: 0;
}

.fetch-portrait-btn {
  position: absolute;
  right: -6px;
  bottom: -2px;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  border: 1px solid var(--sj-border-light);
  background: var(--sj-bg);
  color: var(--sj-text-dim);
  font-size: 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s;
}

.fetch-portrait-btn:hover {
  color: var(--sj-gold);
  border-color: var(--sj-gold);
}

.fetch-portrait-btn.has {
  color: var(--sj-gold);
}

.fetch-portrait-btn:disabled {
  cursor: wait;
}

.crop-portrait-btn {
  position: absolute;
  left: -6px;
  bottom: -2px;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  border: 1px solid var(--sj-border-light);
  background: var(--sj-bg);
  color: var(--sj-text-dim);
  font-size: 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s;
}

.crop-portrait-btn:hover {
  color: var(--sj-gold);
  border-color: var(--sj-gold);
}

.fig-head-body {
  flex: 1;
  min-width: 0;
}

.fig-title-row {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
}

.fig-name {
  font-size: 32px;
  font-weight: 700;
  letter-spacing: 4px;
  margin: 0;
}

.fig-roles {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.fig-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 10px;
  flex-wrap: wrap;
}

.life {
  font-family: var(--sj-serif);
  color: var(--sj-text-soft);
  font-size: 14px;
}

.dyn-tag {
  background: transparent;
  border: 1px solid;
  border-radius: 12px;
  padding: 2px 12px;
  font-size: 12px;
  cursor: pointer;
}

.alias-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}

.alias-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px;
  border-radius: 6px;
  background: var(--sj-bg-soft);
  border: 1px solid var(--sj-border);
}

.alias-label {
  font-size: 11px;
  color: var(--sj-text-dim);
}

.alias-value {
  font-size: 13px;
  color: var(--sj-gold);
  font-family: var(--sj-serif);
}

.alias-badge.chuo .alias-value {
  color: var(--sj-accent-soft);
}

.fig-quote {
  margin: 18px 0 0;
  padding: 14px 20px;
  border-left: 3px solid var(--sj-gold);
  background: rgba(201, 160, 99, 0.06);
  border-radius: 0 10px 10px 0;
  font-family: var(--sj-serif);
  font-size: 16px;
  color: var(--sj-gold);
  line-height: 1.8;
}

.quote-mark {
  margin-right: 8px;
  opacity: 0.6;
}

.fig-desc {
  line-height: 2;
  color: var(--sj-text-soft);
  font-size: 14px;
  max-width: 860px;
}

.fig-assessment {
  margin: 0;
  padding: 16px 22px;
  border-left: 3px solid var(--sj-accent);
  background: rgba(192, 57, 43, 0.06);
  border-radius: 0 10px 10px 0;
  font-size: 14.5px;
  color: var(--sj-text-soft);
  line-height: 2;
  max-width: 860px;
}

.rel-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
  gap: 8px;
}

.rel-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  background: var(--sj-card);
  border: 1px solid var(--sj-border);
  border-radius: 8px;
  cursor: pointer;
  font-size: 13px;
}

.rel-item:hover {
  background: var(--sj-card-hover);
}

.rel-other {
  font-weight: 600;
  white-space: nowrap;
}

.rel-type {
  flex-shrink: 0;
  font-size: 12px;
  color: var(--sj-gold);
  border: 1px solid var(--sj-gold);
  padding: 1px 8px;
  border-radius: 10px;
  white-space: nowrap;
}

.rel-type.hostile {
  color: var(--sj-accent-soft);
  border-color: var(--sj-accent-soft);
}

.rel-desc {
  color: var(--sj-text-dim);
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.evt-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.evt-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  background: var(--sj-card);
  border: 1px solid var(--sj-border);
  border-radius: 8px;
  cursor: pointer;
  font-size: 13px;
}

.evt-item:hover {
  background: var(--sj-card-hover);
}

.evt-year {
  font-family: var(--sj-serif);
  color: var(--sj-text-dim);
  flex-shrink: 0;
  width: 90px;
}

.evt-name {
  font-weight: 600;
}

.evt-role {
  margin-left: auto;
  font-size: 12px;
  color: var(--sj-accent-soft);
  flex-shrink: 0;
}

.media-rel-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(420px, 1fr));
  gap: 10px;
}

.media-rel {
  padding: 14px 16px;
  background: var(--sj-card);
  border: 1px solid var(--sj-border);
  border-radius: 10px;
  cursor: pointer;
}

.media-rel:hover {
  background: var(--sj-card-hover);
}

.mr-title {
  font-weight: 600;
  font-size: 14px;
  margin-bottom: 6px;
}

.mr-rate {
  font-size: 12px;
  color: #e0a94e;
  margin-left: 6px;
}

.mr-role {
  font-size: 13px;
  color: var(--sj-text-soft);
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.mr-note {
  margin-top: 6px;
  font-size: 12px;
  color: var(--sj-text-dim);
  line-height: 1.7;
}
</style>
