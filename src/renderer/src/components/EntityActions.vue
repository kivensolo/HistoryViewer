<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useUserStore, type EntityType } from '@/stores/user'
import { useDataStore } from '@/stores/data'
import { Star, StarFilled, EditPen } from '@element-plus/icons-vue'

const props = defineProps<{
  entityType: EntityType
  entityId: string
  title: string
}>()

const userStore = useUserStore()
const dataStore = useDataStore()

const isFav = computed(() =>
  userStore.isFavorite(props.entityType, dataStore.currentPackId, props.entityId)
)

function toggleFav(): void {
  void userStore.toggleFavorite({
    entityType: props.entityType,
    entityId: props.entityId,
    packId: dataStore.currentPackId,
    title: props.title
  })
}

// —— 笔记 ——
const noteVisible = ref(false)
const noteDraft = ref('')
const noteKey = computed(() => `${props.entityType}:${props.entityId}`)

watch(noteVisible, (v) => {
  if (v) noteDraft.value = userStore.getNote(props.entityType, props.entityId)
})

let saveTimer: ReturnType<typeof setTimeout> | null = null

function onNoteInput(): void {
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    void userStore.saveNote(props.entityType, props.entityId, noteDraft.value)
  }, 500)
}

const hasNote = computed(() => !!userStore.notes[noteKey.value])
</script>

<template>
  <div class="entity-actions">
    <el-tooltip :content="isFav ? '取消收藏' : '加入收藏'" placement="bottom">
      <button class="action-btn" :class="{ active: isFav }" @click="toggleFav">
        <el-icon><StarFilled v-if="isFav" /><Star v-else /></el-icon>
      </button>
    </el-tooltip>

    <el-tooltip :content="hasNote ? '编辑笔记（有内容）' : '写笔记'" placement="bottom">
      <button class="action-btn" :class="{ noted: hasNote }" @click="noteVisible = !noteVisible">
        <el-icon><EditPen /></el-icon>
      </button>
    </el-tooltip>

    <el-collapse-transition>
      <div v-show="noteVisible" class="note-editor">
        <div class="note-label">我的学习笔记（自动保存）</div>
        <el-input
          v-model="noteDraft"
          type="textarea"
          :rows="5"
          placeholder="记录你的理解、疑问、联想……每 0.5 秒自动保存到本地"
          @input="onNoteInput"
        />
      </div>
    </el-collapse-transition>
  </div>
</template>

<style scoped>
.entity-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: 1px solid var(--sj-border);
  border-radius: 8px;
  background: transparent;
  color: var(--sj-text-dim);
  cursor: pointer;
  font-size: 16px;
  transition: all 0.15s;
}

.action-btn:hover {
  color: var(--sj-gold);
  border-color: var(--sj-gold);
}

.action-btn.active {
  color: var(--sj-gold);
  border-color: var(--sj-gold);
  background: rgba(201, 160, 99, 0.12);
}

.action-btn.noted {
  color: var(--sj-accent-soft);
  border-color: var(--sj-accent-soft);
  background: rgba(192, 57, 43, 0.12);
}

.note-editor {
  width: 100%;
  margin-top: 10px;
}

.note-label {
  font-size: 12px;
  color: var(--sj-text-dim);
  margin-bottom: 6px;
}
</style>
