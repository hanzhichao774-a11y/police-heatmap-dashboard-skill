export type DrillLevel = 'city' | 'district' | 'street'

export interface BreadcrumbItem {
  name: string
  adcode: string
  level: DrillLevel
}

export interface CategoryItem {
  name: string
  value: number
  percent: string
  color: string
}

export interface RankItem {
  rank: number
  name: string
  count: number
  percent: string
}

export interface SummaryData {
  total: number
  mom: string
  yoy: string
}

export type HeatTier = 'low' | 'medium' | 'high' | 'critical'

export interface HeatPoint {
  name?: string
  adcode?: string
  x?: number
  y?: number
  lng?: number
  lat?: number
  value: number
  radius?: number
  tier?: HeatTier
  depth?: number
  opacity?: number
  core?: number
  falloff?: number
  spread?: number
}

export interface RegionHeatValue {
  name?: string
  adcode?: string
  value: number
  count?: number
  percent?: string
  rankLabel?: string
  // 该区域各警情分类的案件数（key = 分类名）。用于左侧分类筛选时按类重算热力。
  categoryValues?: Record<string, number>
  x?: number
  y?: number
  lng?: number
  lat?: number
  radius?: number
  tier?: HeatTier
  depth?: number
  opacity?: number
  core?: number
  falloff?: number
  spread?: number
}

export interface HeatConfig {
  className: 'city' | 'district' | 'street'
  hotAreas?: string[]
  intensity?: number
  visualScale?: HeatVisualScale
  heatPoints?: HeatPoint[]
  regionValues?: RegionHeatValue[]
}

export interface HeatVisualScale {
  minValue?: number
  maxValue?: number
  opacity?: number
  radiusScale?: number
  coreScale?: number
  falloff?: number
}

export interface MapCallout {
  label: string
  x?: number
  y?: number
  lng?: number
  lat?: number
  adcode?: string
  name?: string
  side: 'line-left' | 'line-right'
  line?: number
  angle?: number
  icon?: 'shield' | 'pin'
}

/**
 * 按天数据切片：方案A 下 currentDate 真正驱动的当日维度数据。
 * 切天时这些字段会覆盖屏级同名字段，让热力图/榜单/态势/分类/24h 全部联动。
 * 留空的字段回退到屏级静态值。
 */
export interface DailySlice {
  summary?: SummaryData
  categories?: CategoryItem[]
  hourly?: number[]
  hotRank?: RankItem[]
  heatConfig?: HeatConfig
  legendDesc?: string
}

export interface DashboardScreen {
  level: DrillLevel
  adcode: string
  name: string
  title: string
  subtitle: string
  breadcrumb: BreadcrumbItem[]
  summary: SummaryData
  legendDesc: string
  mapTitle: string
  rankTitle: string
  rankSubtitle: string
  categories: CategoryItem[]
  // 趋势图为月度序列（本月每日 / 上月每日），属屏级静态数据；切天只高亮当天，不重算。
  trend30Days: number[]
  trendCompare: number[]
  hourly: number[]
  hotRank: RankItem[]
  heatConfig: HeatConfig
  mapCallouts: MapCallout[]
  // 按天数据切片，key 为日（1-31）。存在时切天联动；缺省时为静态月度快照。
  days?: Record<number, DailySlice>
}

export interface DashboardInput {
  currentAdcode: string
  currentDate: number
  screens: Record<string, Partial<DashboardScreen> | DashboardScreen>
}
