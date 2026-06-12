import type { DailySlice, DashboardInput, DashboardScreen, RankItem, RegionHeatValue } from '../types/dashboard'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function mergeRecord<T>(base: T, patch: unknown): T {
  if (!isRecord(base) || !isRecord(patch)) {
    return (patch === undefined ? base : patch) as T
  }

  const result: Record<string, unknown> = { ...base }
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue
    result[key] = isRecord(result[key]) && isRecord(value) ? mergeRecord(result[key], value) : value
  }
  return result as T
}

export function mergeDashboard(base: DashboardInput, patch: Partial<DashboardInput>): DashboardInput {
  const next: DashboardInput = {
    ...base,
    currentAdcode: patch.currentAdcode ?? base.currentAdcode,
    currentDate: patch.currentDate ?? base.currentDate,
    screens: { ...base.screens },
  }

  if (patch.screens) {
    for (const [adcode, screenPatch] of Object.entries(patch.screens)) {
      const baseScreen = base.screens[adcode] as DashboardScreen | undefined
      next.screens[adcode] = baseScreen ? mergeRecord(baseScreen, screenPatch) : screenPatch
    }
  }

  return normalizeDashboard(next)
}

function heatRankName(item: RegionHeatValue): string {
  return item.rankLabel ?? item.name ?? item.adcode ?? '未命名热区'
}

function heatRankCount(item: RegionHeatValue, total: number, valueTotal: number): number {
  if (typeof item.count === 'number') return item.count
  if (valueTotal <= 0) return 0
  return Math.round((item.value / valueTotal) * total)
}

function heatRankPercent(item: RegionHeatValue, count: number, total: number): string {
  if (item.percent) return item.percent
  if (total <= 0) return '0.0%'
  return `${((count / total) * 100).toFixed(1)}%`
}

function deriveHotRank(screen: DashboardScreen): RankItem[] {
  const regionValues = screen.heatConfig?.regionValues ?? []
  if (!regionValues.length) return screen.hotRank ?? []

  const total = screen.summary?.total ?? regionValues.reduce((sum, item) => sum + (item.count ?? item.value), 0)
  const valueTotal = regionValues.reduce((sum, item) => sum + Math.max(item.value, 0), 0)

  return [...regionValues]
    .sort((left, right) => (right.count ?? right.value) - (left.count ?? left.value))
    .slice(0, 5)
    .map((item, index) => {
      const count = heatRankCount(item, total, valueTotal)
      return {
        rank: index + 1,
        name: heatRankName(item),
        count,
        percent: heatRankPercent(item, count, total),
      }
    })
}

function normalizeScreen(screen: DashboardScreen): DashboardScreen {
  return {
    ...screen,
    hotRank: deriveHotRank(screen),
  }
}

/**
 * 方案A 核心：取屏级 screen + 当天切片，合并出"当天生效"的 screen。
 * 当天切片覆盖 summary/categories/hourly/heatConfig/hotRank/legendDesc；
 * 缺省字段回退屏级静态值。合并后重新派生 hotRank，保证榜单与当天 regionValues 一致。
 */
export function resolveDailyScreen(screen: DashboardScreen, currentDate: number): DashboardScreen {
  const slice: DailySlice | undefined = screen.days?.[currentDate]
  if (!slice) return screen

  const merged: DashboardScreen = {
    ...screen,
    summary: slice.summary ?? screen.summary,
    categories: slice.categories ?? screen.categories,
    hourly: slice.hourly ?? screen.hourly,
    heatConfig: slice.heatConfig ? mergeRecord(screen.heatConfig, slice.heatConfig) : screen.heatConfig,
    legendDesc: slice.legendDesc ?? screen.legendDesc,
    hotRank: slice.hotRank ?? screen.hotRank,
  }
  // 当天 regionValues 变了，榜单需随之重算（除非切片显式给了 hotRank）。
  return slice.hotRank ? merged : { ...merged, hotRank: deriveHotRank(merged) }
}

export function normalizeDashboard(input: DashboardInput): DashboardInput {
  const screens = Object.fromEntries(
    Object.entries(input.screens).map(([adcode, screen]) => [adcode, normalizeScreen(screen as DashboardScreen)]),
  )
  return {
    ...input,
    screens,
  }
}
