<script setup lang="ts">
import type { MonitorGroup } from '~/constants/groups'
import { getMonitorGroup, getUrlHostname, GROUP_KEYS } from '~/constants/groups'

const props = defineProps<{
  monitors: ProcessedMonitor[]
}>()

// 统一网格铺排：异常项优先，其余按分类顺序、域名排序，避免按分类分列造成长短板
const sortedMonitors = computed(() => {
  const groupRank = new Map<MonitorGroup, number>(
    GROUP_KEYS.map((group, index) => [group, index]),
  )

  return [...props.monitors].sort((a, b) => {
    const aBad = a.status === 'down' ? 1 : 0
    const bBad = b.status === 'down' ? 1 : 0
    if (aBad !== bBad)
      return bBad - aBad

    const aGroup = getMonitorGroup(getUrlHostname(a.url))
    const bGroup = getMonitorGroup(getUrlHostname(b.url))
    const aRank = groupRank.get(aGroup) ?? GROUP_KEYS.length
    const bRank = groupRank.get(bGroup) ?? GROUP_KEYS.length
    if (aRank !== bRank)
      return aRank - bRank

    return a.name.localeCompare(b.name)
  })
})
</script>

<template>
  <section class="monitors-grid">
    <MonitorComponent
      v-for="monitor in sortedMonitors"
      :key="monitor.id"
      :monitor="monitor"
    />
  </section>
</template>

<style scoped>
.monitors-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  align-items: stretch;
}

@media (max-width: 1024px) {
  .monitors-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 680px) {
  .monitors-grid {
    grid-template-columns: 1fr;
  }
}
</style>
