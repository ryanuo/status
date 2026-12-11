<template>
  <div class="loading-skeleton" role="status" aria-live="polite" aria-label="正在加载监控数据">
    <div v-for="card in 9" :key="card" class="skeleton-card">
      <div class="skeleton-line skeleton-line--title" />
      <div class="skeleton-line skeleton-line--sub" />
      <div class="skeleton-line skeleton-line--bars" />
      <div class="skeleton-line skeleton-line--foot" />
    </div>
    <span class="skeleton-text">Loading monitors…</span>
  </div>
</template>

<style scoped>
.loading-skeleton {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  align-items: start;
}

.skeleton-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 13px 15px;
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.skeleton-line {
  border-radius: 5px;
  background: var(--border);
  opacity: 0.55;
}

.skeleton-line--title {
  width: 58%;
  height: 12px;
}

.skeleton-line--sub {
  width: 34%;
  height: 9px;
}

.skeleton-line--bars {
  width: 100%;
  height: 22px;
}

.skeleton-line--foot {
  width: 46%;
  height: 9px;
}

.skeleton-card,
.skeleton-line {
  animation: skeleton-pulse 1.6s ease-in-out infinite;
}

.skeleton-card:nth-child(3n + 2) {
  animation-delay: 0.15s;
}

.skeleton-card:nth-child(3n) {
  animation-delay: 0.3s;
}

.skeleton-text {
  grid-column: 1 / -1;
  text-align: center;
  font-size: 12px;
  letter-spacing: 0.08em;
  color: var(--text-sub);
  padding-top: 4px;
}

@keyframes skeleton-pulse {
  0%,
  100% {
    opacity: 0.45;
  }

  50% {
    opacity: 0.85;
  }
}

@media (prefers-reduced-motion: reduce) {
  .skeleton-card,
  .skeleton-line {
    animation: none;
  }
}

@media (max-width: 1024px) {
  .loading-skeleton {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 680px) {
  .loading-skeleton {
    grid-template-columns: 1fr;
  }

  .skeleton-card:nth-child(n + 4) {
    display: none;
  }
}
</style>
