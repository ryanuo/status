// 监控项分组配置（纯分类规则，按域名前缀映射到分组，未命中默认 web）
export type MonitorGroup = 'api' | 'storage' | 'web'

export const GROUP_TITLES: Record<MonitorGroup, string> = {
  api: 'API Services',
  storage: 'Storage & CDN',
  web: 'Websites & Docs',
}

const GROUP_ORDER: MonitorGroup[] = ['api', 'storage', 'web']

const GROUP_RULES: Array<{ prefix: string, group: MonitorGroup }> = [
  { prefix: 'api.', group: 'api' },
  { prefix: 'b2.', group: 'storage' },
  { prefix: 'cloud.', group: 'storage' },
]

export function getMonitorGroup(domain: string): MonitorGroup {
  const d = domain.toLowerCase()
  for (const rule of GROUP_RULES) {
    if (d.startsWith(rule.prefix))
      return rule.group
  }
  return 'web'
}

// 兼容 UptimeRobot 中不带协议头的地址（如 "cloud.ryanuo.cc"），解析失败返回空串避免渲染崩溃
export function getUrlHostname(url: string): string {
  if (!url)
    return ''
  try {
    return new URL(url).hostname
  }
  catch {
    try {
      return new URL(`https://${url.replace(/^\/+/, '')}`).hostname
    }
    catch {
      return ''
    }
  }
}

// 生成可点击的绝对地址；无法解析时原样返回
export function normalizeMonitorUrl(url: string): string {
  if (!url)
    return ''
  try {
    return new URL(url).toString()
  }
  catch {
    try {
      return new URL(`https://${url.replace(/^\/+/, '')}`).toString()
    }
    catch {
      return url
    }
  }
}

export const GROUP_KEYS: MonitorGroup[] = GROUP_ORDER
