#!/usr/bin/env node
/**
 * 每月同步脚本：DNS 子域名 → UptimeRobot 监控 → status 页展示用描述 JSON
 *
 * 描述来源：直接从 Cloudflare DNS 记录的 comment 拉取，仓库内不再保存描述源文件。
 * 流程：
 *   1. 拉取 Cloudflare DNS 记录，筛出 A/AAAA/CNAME 类型的子域名
 *   2. 以各记录的 comment 作为描述（云端即源，无需本地文件）
 *   3. 拉取 UptimeRobot 现有监控，计算差集
 *   4. 对差集创建监控（需要写权限 Key；缺失时打印清单，不自动创建）
 *   5. 生成 status 页展示用的 monitor-descriptions.json（域名 → 描述）
 *
 * 用法：
 *   CLOUDFLARE_API_TOKEN=xxx UR_API_KEY=xxx node scripts/sync-monitors.mjs --dry-run
 *   CLOUDFLARE_API_TOKEN=xxx UR_API_KEY=xxx UR_WRITE_API_KEY=xxx node scripts/sync-monitors.mjs
 *
 * 环境变量：
 *   CLOUDFLARE_API_TOKEN  Cloudflare API Token（DNS 编辑权限）
 *   UR_API_KEY            UptimeRobot API Key（只读，拉取监控列表）
 *   UR_WRITE_API_KEY      UptimeRobot Main API Key（可选，创建监控；只读 Key 会 401）
 *   CF_ZONE               Cloudflare zone（默认 ryanuo.cc）
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const CF_API = 'https://api.cloudflare.com/client/v4'
const UR_API = 'https://api.uptimerobot.com/v3'

// status 仓库位置（默认本机路径，可用环境变量覆盖）
const STATUS_REPO = process.env.STATUS_REPO || resolve(dirname(fileURLToPath(import.meta.url)), '..')
const OUT_FILE = resolve(STATUS_REPO, 'server/data/monitor-descriptions.json')
const ZONE = process.env.CF_ZONE || 'ryanuo.cc'

// 本地运行时自动加载 .env（GitHub Actions 无此文件，自动跳过；已设置的环境变量优先）
try {
  const envRaw = readFileSync(resolve(STATUS_REPO, '.env'), 'utf-8')
  for (const line of envRaw.split('\n')) {
    const match = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=(.*)$/)
    if (!match)
      continue
    const [, key, rawValue] = match
    if (process.env[key] === undefined)
      process.env[key] = rawValue.trim().replace(/^["']|["']$/g, '')
  }
}
catch {
  // .env 不存在（如 CI），直接使用已注入的环境变量
}

const DRY_RUN = process.argv.includes('--dry-run')
const CF_TOKEN = process.env.CLOUDFLARE_API_TOKEN
const UR_KEY = process.env.UR_API_KEY
const UR_WRITE_KEY = process.env.UR_WRITE_API_KEY

// 不做 HTTP 监控的子域名（内网/隧道类服务，公网探测会误报）
const EXCLUDED = new Set(['board.ryanuo.cc'])

if (!CF_TOKEN || !UR_KEY) {
  console.error('缺少 CLOUDFLARE_API_TOKEN 或 UR_API_KEY')
  process.exit(1)
}

async function cf(path) {
  const res = await fetch(`${CF_API}${path}`, { headers: { Authorization: `Bearer ${CF_TOKEN}` } })
  const body = await res.json()
  if (!res.ok || body.success === false)
    throw new Error(`Cloudflare API ${res.status}: ${JSON.stringify(body.errors || body)}`)
  return body
}

async function ur(path, options = {}) {
  const res = await fetch(`${UR_API}${path}`, {
    ...options,
    headers: {
      'Authorization': `Bearer ${UR_WRITE_KEY || UR_KEY}`,
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok)
    throw new Error(`UptimeRobot API ${res.status}: ${JSON.stringify(body.message || body.errors || body)}`)
  return body
}

function hostnameOf(url) {
  try {
    return new URL(url).hostname.toLowerCase()
  }
  catch {
    return ''
  }
}

console.log(`模式：${DRY_RUN ? 'DRY-RUN（不创建监控）' : '正式执行'}`)

// 1. Cloudflare DNS 记录（分页拉全），描述取各记录的 comment
const zoneRes = await cf(`/zones?name=${ZONE}`)
const zoneInfo = zoneRes.result?.[0]
if (!zoneInfo) {
  console.error(`未找到 zone：${ZONE}`)
  process.exit(1)
}
const dnsRecords = []
for (let page = 1; page <= 5; page++) {
  const res = await cf(`/zones/${zoneInfo.id}/dns_records?per_page=200&page=${page}`)
  dnsRecords.push(...res.result)
  if (page >= res.result_info.total_pages)
    break
}
// 子域名 → 描述（仅 A/AAAA/CNAME，描述为云端 comment）
const descriptions = {}
for (const r of dnsRecords) {
  if (!['A', 'AAAA', 'CNAME'].includes(r.type))
    continue
  const name = r.name.toLowerCase()
  if (EXCLUDED.has(name))
    continue
  if (r.comment && r.comment.trim())
    descriptions[name] = r.comment.trim()
}
console.log(`DNS 记录：${dnsRecords.length} 条，有描述的子域名：${Object.keys(descriptions).length} 个`)

// 2. UptimeRobot 现有监控
const urMonitors = []
let cursor
do {
  const qs = new URLSearchParams({ limit: '100' })
  if (cursor)
    qs.set('cursor', cursor)
  const res = await ur(`/monitors?${qs}`)
  urMonitors.push(...res.data)
  cursor = res.nextLink ? new URL(res.nextLink).searchParams.get('cursor') : null
} while (cursor)
const existingHosts = new Set(urMonitors.map(m => hostnameOf(m.url)).filter(Boolean))
console.log(`UptimeRobot 监控：${urMonitors.length} 个`)

// 3. 差集：需要新建监控（有描述的子域名中尚未监控的）
const missing = Object.keys(descriptions).filter(h => !existingHosts.has(h)).sort()
console.log(`\n需要新增监控：${missing.length} 个`)
for (const host of missing)
  console.log(`  - https://${host}  # ${descriptions[host]}`)

if (missing.length && !UR_WRITE_KEY) {
  console.warn(`\n当前 UR_WRITE_API_KEY 未提供（或只读 Key 无写权限），跳过自动创建。`)
  console.warn('在 UptimeRobot 手动添加，或提供 Main API Key 后重跑本脚本。')
}

if (!DRY_RUN && missing.length) {
  for (const host of missing) {
    try {
      const res = await ur('/monitors', {
        method: 'POST',
        body: JSON.stringify({ type: 'HTTP', url: `https://${host}`, friendlyName: host, interval: 300, timeout: 30, followRedirections: true }),
      })
      console.log(`[成功] 已创建监控 ${host}（id=${res.data?.id ?? '未知'}）`)
    }
    catch (e) {
      console.warn(`[失败] 创建 ${host} 失败：${e.message}`)
    }
  }
}

// 4. 生成 status 页展示用描述 JSON（域名 → 描述；无描述的现有监控留空）
const merged = {}
for (const host of Object.keys(descriptions))
  merged[host] = descriptions[host]
for (const host of existingHosts) {
  if (descriptions[host])
    merged[host] = descriptions[host]
  else if (!merged[host])
    merged[host] = ''
}
const output = {
  updated_at: new Date().toISOString(),
  source: 'cloudflare-dns-comment',
  descriptions: merged,
}
mkdirSync(dirname(OUT_FILE), { recursive: true })
writeFileSync(OUT_FILE, `${JSON.stringify(output, null, 2)}\n`)
console.log(`\n展示用描述 JSON 已写入：${OUT_FILE}（${Object.keys(merged).length} 条）`)
console.log('完成。')
