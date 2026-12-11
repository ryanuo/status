<script setup lang="ts">
import { getMonitorGroup, getUrlHostname, GROUP_TITLES, normalizeMonitorUrl } from '~/constants/groups'

const props = withDefaults(defineProps<{
  monitor?: ProcessedMonitor
}>(), {
  monitor: () => ({
    id: '',
    name: '',
    url: '',
    average: '0.00',
    daily: [],
    total: { times: 0, duration: 0 },
    status: 'unknow',
    description: '',
  }),
})

// 状态条展示最近 60 天；down.times > 0 的日期标红
const BAR_DAYS = 60
const bars = computed(() => {
  const daily = props.monitor.daily || []
  return Array.from({ length: BAR_DAYS }, (_, i) => {
    // 接口按“今天 → 更早”返回，这里翻转为“最早 → 今天”，与两端时间标注一致
    const item = daily[BAR_DAYS - 1 - i]
    return {
      down: Boolean(item && item.down && item.down.times > 0),
      title: item ? `${item.date}: ${item.uptime}%` : '',
    }
  })
})

const isDown = computed(() => props.monitor.status === 'down')

const groupLabel = computed(() => {
  const host = getUrlHostname(props.monitor.url)
  return host ? GROUP_TITLES[getMonitorGroup(host)] : ''
})

const monitorHref = computed(() => normalizeMonitorUrl(props.monitor.url))
</script>

<template>
  <div class="monitor-card">
    <div class="card-top">
      <div class="domain-wrap">
        <span class="dot" :class="{ degraded: isDown }" />
        <a
          :href="monitorHref || undefined"
          target="_blank"
          rel="noopener"
          class="domain"
        >{{ monitor.name }}</a>
      </div>
      <div class="uptime-text">
        {{ monitor.average }}%<span> · 60d</span>
      </div>
    </div>
    <div class="card-sub">
      <span v-if="groupLabel" class="tag">{{ groupLabel }}</span>
      <span v-if="monitor.description" class="desc">
        {{ monitor.description }}
      </span>
    </div>
    <div class="bars-wrap">
      <div class="bars">
        <span
          v-for="(bar, i) in bars"
          :key="i"
          class="bar"
          :class="{ down: bar.down }"
          :title="bar.title || undefined"
        />
      </div>
      <div class="bars-meta">
        <span>60 days ago</span>
        <span>Today</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.monitor-card {
  display: flex;
  flex-direction: column;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 12px 14px;
  text-align: left;
  transition: border-color 0.15s;
}

.monitor-card:hover {
  border-color: #cbd5e1;
}

.card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}

.domain-wrap {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
  background: var(--green);
}

.dot.degraded {
  background: var(--red);
}

.domain {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-main);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  text-decoration: none;
}

.domain:hover {
  color: var(--green);
}

.desc {
  font-size: 11px;
  color: var(--text-sub);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}

.uptime-text {
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  flex-shrink: 0;
  color: var(--text-main);
}

.uptime-text span {
  color: var(--text-sub);
  font-weight: 400;
}

.card-sub {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  margin: -2px 0 8px;
}

.bars-wrap {
  min-width: 0;
  margin-top: auto;
}

.bars {
  display: grid;
  grid-template-columns: repeat(60, 1fr);
  gap: 1px;
  height: 16px;
}

.bar {
  background: var(--green);
  border-radius: 2px;
  opacity: 0.9;
}

.bar.down {
  background: var(--red);
}

.bars-meta {
  display: flex;
  justify-content: space-between;
  font-size: 10px;
  color: var(--text-sub);
  margin-top: 4px;
  line-height: 1;
}

.tag {
  font-size: 11px;
  color: var(--text-sub);
  background: color-mix(in srgb, var(--border) 50%, var(--surface));
  padding: 2px 7px;
  border-radius: 4px;
  white-space: nowrap;
  flex-shrink: 0;
}
</style>
