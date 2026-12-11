<script setup lang="ts">
// 顶部核心指标概览：总可用率 / 监控总数 / 当前状态
// 数据全部来自 /api/status 真实数据；可用率取各监控 average 均值
const props = defineProps<{
  monitors: ProcessedMonitor[]
  overallStatus: 'success' | 'failure' | 'nodata'
}>()

const total = computed(() => props.monitors.length)

const operational = computed(() => props.monitors.filter(m => m.status === 'ok').length)
const degraded = computed(() => total.value - operational.value)

const overallUptime = computed(() => {
  if (!props.monitors.length)
    return '—'
  const sum = props.monitors.reduce((acc, m) => acc + (Number(m.average) || 0), 0)
  return `${(sum / props.monitors.length).toFixed(2)}%`
})

const statusText = computed(() => {
  if (props.overallStatus === 'failure')
    return 'Some Systems Are Experiencing Issues'
  if (props.overallStatus === 'nodata')
    return 'Loading Status'
  return 'All Systems Operational'
})

const statusBadgeClass = computed(() => {
  if (props.overallStatus === 'failure')
    return 'badge-bad'
  if (props.overallStatus === 'nodata')
    return 'badge-idle'
  return 'badge-ok'
})
</script>

<template>
  <section class="summary-grid">
    <div class="summary-item">
      <div class="summary-label">
        Overall Uptime
      </div>
      <div class="summary-value">
        {{ overallUptime }}
        <span class="badge-ok">60d</span>
      </div>
      <div class="summary-sub">
        Rolling 60-day availability
      </div>
    </div>
    <div class="summary-item">
      <div class="summary-label">
        Total Monitors
      </div>
      <div class="summary-value">
        {{ total }}
      </div>
      <div class="summary-sub">
        {{ operational }} Operational · {{ degraded }} Degraded
      </div>
    </div>
    <div class="summary-item">
      <div class="summary-label">
        Current Status
      </div>
      <div class="summary-value">
        <span :class="statusBadgeClass">{{ statusText }}</span>
      </div>
      <div class="summary-sub">
        {{ degraded > 0 ? `${degraded} service with degradation` : 'No active issues' }}
      </div>
    </div>
  </section>
</template>

<style scoped>
.summary-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  text-align: left;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 18px 24px;
  margin-bottom: 18px;
}

.summary-item + .summary-item {
  border-left: 1px solid var(--border);
  padding-left: 24px;
}

.summary-label {
  font-size: 12px;
  color: var(--text-sub);
  margin-bottom: 4px;
}

.summary-value {
  font-size: 24px;
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 10px;
}

.badge-ok {
  font-size: 12px;
  font-weight: 600;
  color: #059669;
  background: var(--green-bg);
  padding: 3px 10px;
  border-radius: 999px;
}

.badge-bad {
  font-size: 12px;
  font-weight: 600;
  color: #b91c1c;
  background: #fef2f2;
  padding: 3px 10px;
  border-radius: 999px;
}

.badge-idle {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-sub);
  background: var(--bg);
  padding: 3px 10px;
  border-radius: 999px;
}

.summary-sub {
  font-size: 12px;
  color: var(--text-sub);
  margin-top: 4px;
}

@media (max-width: 680px) {
  .summary-grid {
    grid-template-columns: 1fr;
  }

  .summary-item + .summary-item {
    border-left: none;
    padding-left: 0;
    border-top: 1px solid var(--border);
    padding-top: 12px;
  }
}
</style>
