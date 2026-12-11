<script setup lang="ts">
import type { MonitorGroup } from '~/constants/groups'
import { GROUP_TITLES } from '~/constants/groups'

const props = defineProps<{
  total: number
  degradedCount: number
}>()

const filter = defineModel<'all' | MonitorGroup | 'degraded'>('filter', { default: 'all' })
const keyword = defineModel<string>('keyword', { default: '' })

const tabs = computed(() => [
  { key: 'all', label: `All (${props.total})` },
  { key: 'api', label: GROUP_TITLES.api },
  { key: 'storage', label: GROUP_TITLES.storage },
  { key: 'web', label: GROUP_TITLES.web },
  { key: 'degraded', label: `Degraded (${props.degradedCount})` },
] as const)
</script>

<template>
  <section class="toolbar">
    <div class="tabs">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        type="button"
        class="tab"
        :class="{ active: filter === tab.key }"
        :aria-pressed="filter === tab.key"
        @click="filter = tab.key"
      >
        {{ tab.label }}
      </button>
    </div>
    <div class="search-box">
      <label class="sr-only" for="monitor-search">搜索监控项</label>
      <input
        id="monitor-search"
        v-model="keyword"
        type="text"
        placeholder="Search domain or label..."
      >
    </div>
  </section>
</template>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 18px;
}

.tabs {
  display: flex;
  gap: 6px;
  background: color-mix(in srgb, var(--border) 55%, var(--surface));
  padding: 4px;
  border-radius: 8px;
  flex-wrap: wrap;
}

.tab {
  border: none;
  background: transparent;
  padding: 6px 12px;
  font-size: 12px;
  font-weight: 500;
  color: var(--text-sub);
  border-radius: 6px;
  cursor: pointer;
}

.tab.active {
  background: var(--surface);
  color: var(--text-main);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
}

.search-box input {
  width: 240px;
  padding: 7px 12px;
  font-size: 13px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  outline: none;
}

.search-box input:focus {
  border-color: #94a3b8;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

@media (max-width: 680px) {
  .search-box {
    flex: 1 1 100%;
  }

  .search-box input {
    width: 100%;
  }
}
</style>
