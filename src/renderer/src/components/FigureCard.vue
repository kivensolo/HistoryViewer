<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import type { Figure } from '@shared/types'
import EntityAvatar from '@/components/EntityAvatar.vue'

const props = defineProps<{
  figure: Figure
  dynastyColor?: string
}>()

const router = useRouter()

function go(): void {
  router.push({ name: 'figure', params: { id: props.figure.id } })
}

const aliasText = computed(() => {
  const a = props.figure.aliases
  if (!a) return ''
  return a.chuoHao || a.zi || ''
})
</script>

<template>
  <div class="figure-card" @click="go">
    <EntityAvatar :figure-id="figure.id" :name="figure.name" :size="44" :color="dynastyColor" />
    <div class="info">
      <div class="name">{{ figure.name }}</div>
      <div class="sub">
        <span v-if="aliasText" class="alias">{{ aliasText }}</span>
        <span class="roles">{{ figure.roles.slice(0, 2).join(' · ') }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.figure-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  background: var(--sj-card);
  border: 1px solid var(--sj-border);
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.15s;
}

.figure-card:hover {
  background: var(--sj-card-hover);
  transform: translateY(-2px);
}

.name {
  font-weight: 600;
  font-size: 15px;
}

.sub {
  font-size: 12px;
  color: var(--sj-text-dim);
  margin-top: 2px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.alias {
  color: var(--sj-gold);
}
</style>
