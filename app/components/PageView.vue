<script setup lang="ts">
import type { MonitorGroup } from '~/constants/groups'
import { getMonitorGroup, getUrlHostname } from '~/constants/groups'

const userAgent = ref('')
const currentYear = ref(new Date().getFullYear())

// 前端自动刷新：30s 倒计时，页面不可见时暂停计时（数据仍来自 /api/status）
const AUTO_REFRESH_SECONDS = 30
const secondsUntilRefresh = ref(AUTO_REFRESH_SECONDS)
let refreshTimer: ReturnType<typeof setInterval> | undefined

onMounted(() => {
  if (navigator)
    userAgent.value = navigator.userAgent

  refreshTimer = setInterval(() => {
    if (document.visibilityState !== 'visible')
      return
    secondsUntilRefresh.value -= 1
    if (secondsUntilRefresh.value <= 0)
      refreshNow()
  }, 1000)
})

onUnmounted(() => clearInterval(refreshTimer))

const { data, status, refresh } = await useFetch<ProcessedMonitor[] | { error?: string }>('/api/status', {
  server: false,
})

// 接口异常时可能返回 { error } 对象而非数组，做防御处理
const monitors = computed(() => (Array.isArray(data.value) ? data.value : []))
const isLoading = computed(() => status.value === 'idle' || status.value === 'pending' || (status.value !== 'error' && !Array.isArray(data.value)))
const apiError = computed(() => status.value === 'error' || (!Array.isArray(data.value) && Boolean(data.value?.error)))

const isAllOk = computed(() => monitors.value.length > 0 && monitors.value.every(m => m.status === 'ok'))
const hasDown = computed(() => monitors.value.some(m => m.status === 'down'))
const statusVal = computed(() => {
  if (isLoading.value || apiError.value)
    return 'nodata'
  if (hasDown.value)
    return 'failure'
  if (isAllOk.value)
    return 'success'
  return 'nodata'
})

// 前端过滤状态（示例逻辑，数据来自 /api/status 真实接口）
const filter = ref<'all' | MonitorGroup | 'degraded'>('all')
const keyword = ref('')

const degradedCount = computed(() => monitors.value.filter(m => m.status === 'down').length)

// 组合过滤：分组筛选 + 关键词（域名/描述），纯前端逻辑
const filteredMonitors = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return monitors.value.filter((m) => {
    const host = getUrlHostname(m.url)
    const matchFilter
      = filter.value === 'all'
        || (filter.value === 'degraded' ? m.status === 'down' : getMonitorGroup(host) === filter.value)
    const matchKw = !kw || host.toLowerCase().includes(kw) || (m.description || '').toLowerCase().includes(kw) || m.name.toLowerCase().includes(kw)
    return matchFilter && matchKw
  })
})

const lastUpdated = computed(() => {
  if (status.value !== 'success')
    return ''
  return new Date().toLocaleString()
})

function refreshNow() {
  secondsUntilRefresh.value = AUTO_REFRESH_SECONDS
  refresh()
}

function clearFilters() {
  filter.value = 'all'
  keyword.value = ''
}
</script>

<template>
  <div class="is-boxed has-animations">
    <!-- 顶部一体化导航栏：标题整合至左侧，去除独立 Hero 区域 -->
    <header class="topbar">
      <div class="topbar-inner">
        <div class="brand">
          <img src="/logo.svg" alt="Logo" loading="eager">
          <span class="status-pulse" :class="{ bad: statusVal === 'failure' }" />
          <span class="brand-title">RYANUO'S PAGES STATUS</span>
          <span class="brand-meta">
            {{ monitors.length }} monitors · Last updated {{ lastUpdated }}
          </span>
        </div>
        <div class="top-actions">
          <DarkToggle />
          <a
            href="https://github.com/ryanuo/status" rel="nofollow" target="_blank"
            class="btn"
          >
            GitHub
          </a>
          <button type="button" class="btn" :disabled="isLoading" @click="refreshNow">
            ↻ Refresh
          </button>
        </div>
      </div>
    </header>

    <main class="container">
      <!-- 接口错误 -->
      <div v-if="apiError" class="empty-state">
        <div class="empty-icon">
          ⚠️
        </div>
        <p class="empty-title">
          数据加载失败
        </p>
        <p class="empty-sub">
          无法获取监控数据，请稍后重试。
        </p>
        <button type="button" class="btn empty-btn" @click="refreshNow">
          ↻ 重新加载
        </button>
      </div>

      <!-- 核心指标概览 -->
      <SummaryGrid
        v-if="monitors.length"
        :monitors="monitors"
        :overall-status="statusVal"
      />

      <!-- 筛选与搜索 -->
      <FilterToolbar
        v-if="monitors.length"
        v-model:filter="filter"
        v-model:keyword="keyword"
        :total="monitors.length"
        :degraded-count="degradedCount"
      />

      <!-- 监控卡片网格 -->
      <ClientOnly v-if="!apiError">
        <div id="pageContainer" class="pageContainer">
          <Loading v-if="isLoading" />
          <MonitorGrid v-else-if="filteredMonitors.length" :monitors="filteredMonitors" />
          <div v-else-if="monitors.length" class="empty-state">
            <div class="empty-icon">
              🔍
            </div>
            <p class="empty-title">
              没有匹配的监控项
            </p>
            <p class="empty-sub">
              换个关键词，或清除筛选条件后再试。
            </p>
            <button type="button" class="btn empty-btn" @click="clearFilters">
              清除筛选
            </button>
          </div>
          <div v-else class="empty-state">
            <div class="empty-icon">
              📭
            </div>
            <p class="empty-title">
              暂无监控项
            </p>
            <p class="empty-sub">
              当前没有可展示的监控数据。
            </p>
          </div>
        </div>
        <template #fallback>
          <Loading />
        </template>
      </ClientOnly>
    </main>

    <div id="clientInfo" class="clientInfo">
      <p><span id="uag">UA : {{ userAgent }}</span></p>
    </div>

    <footer text-xs>
      <p>
        Based on the <a href="https://dashboard.uptimerobot.com/monitors" target="_blank">UptimeRobot</a> API, with a check frequency of every 5 minutes.
      </p>
      <p class="copy-right mt-1">
        Copyright ©<span id="currentYear">{{ currentYear }}</span> <a href="https://github.com/ryanuo" target="_blank">ryanuo</a>. All Rights Reserved.
      </p>
      <p class="refresh-hint">
        Auto refresh in {{ secondsUntilRefresh }}s
      </p>
    </footer>
  </div>
</template>

<style>
@import url('../styles/index.css');
</style>

<style scoped>
.topbar {
  position: sticky;
  top: 0;
  z-index: 20;
  display: block;
  width: 100%;
  max-width: none;
  height: auto;
  margin: 0;
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--border);
}

.topbar-inner {
  width: 100%;
  max-width: var(--content-width);
  margin: 0 auto;
  padding: 12px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.brand img {
  width: 1.5rem;
  height: auto;
}

.status-pulse {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--green);
  box-shadow: 0 0 0 4px var(--green-bg);
}

.status-pulse.bad {
  background: var(--red);
  box-shadow: 0 0 0 4px #fef2f2;
}

.brand-title {
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.02em;
  color: var(--text-main);
}

.brand-meta {
  font-size: 12px;
  color: var(--text-sub);
  padding-left: 12px;
  border-left: 1px solid var(--border);
}

.top-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.btn {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 6px 12px;
  font-size: 12px;
  color: var(--text-main);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  text-decoration: none;
}

.btn:hover {
  background: var(--bg);
}

.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.container {
  max-width: var(--content-width);
  margin: 0 auto;
  padding: 20px 24px 48px;
  width: 100%;
}

.clientInfo {
  max-width: calc(var(--content-width) - 48px);
  width: calc(100% - 48px);
  margin: 0 auto 8px;
  padding: 10px 16px;
  border: 1px solid var(--border);
  box-shadow: 0 1px 2px rgb(15 23 42 / 4%);
}

.pageContainer {
  background: transparent;
  box-shadow: none;
  border-radius: 0;
  max-width: none;
  margin: 0;
  padding-bottom: 0;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 56px 24px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  text-align: center;
}

.empty-icon {
  font-size: 28px;
  line-height: 1;
  margin-bottom: 4px;
}

.empty-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-main);
}

.empty-sub {
  font-size: 13px;
  color: var(--text-sub);
}

.empty-btn {
  margin-top: 12px;
}

.refresh-hint {
  margin-top: 4px;
  font-size: 11px;
  color: var(--text-sub);
}

@media (max-width: 680px) {
  .brand-meta {
    display: none;
  }
}
</style>
