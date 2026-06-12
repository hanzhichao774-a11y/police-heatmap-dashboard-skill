import type { DrillLevel, HeatConfig, HeatPoint, RegionHeatValue } from '../types/dashboard'
import type { GeoJsonBounds, SvgFeaturePath } from '../types/map'
import { projectCoordinate } from './geojson'

export function heatLayerClass(level: DrillLevel, config?: HeatConfig): string {
  return `heatmap-js-layer ${config?.className ?? level}`
}

export interface HeatmapJsPoint {
  x: number
  y: number
  value: number
  radius: number
}

export interface HeatmapJsModel {
  min: number
  max: number
  points: HeatmapJsPoint[]
  radius: number
  blur: number
  opacity: number
  gradient: Record<string, string>
}

const heatGradient = {
  0.0: 'rgba(15,38,110,0)',
  0.12: 'rgb(78,52,226)',
  0.26: 'rgb(34,114,228)',
  0.42: 'rgb(23,190,226)',
  0.58: 'rgb(81,219,148)',
  0.72: 'rgb(238,237,58)',
  0.86: 'rgb(255,148,35)',
  1.0: 'rgb(226,36,51)',
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function findFeature(
  features: SvgFeaturePath[],
  matcher: Pick<HeatPoint, 'adcode' | 'name'> | Pick<RegionHeatValue, 'adcode' | 'name'>,
): SvgFeaturePath | undefined {
  return features.find((feature) => {
    if (matcher.adcode && feature.adcode === matcher.adcode) return true
    if (matcher.name && feature.name === matcher.name) return true
    return false
  })
}

export function resolveHeatPointPosition(
  point: HeatPoint,
  bounds: GeoJsonBounds | undefined,
  features: SvgFeaturePath[],
  width: number,
  height: number,
): { x: number; y: number } | null {
  if (typeof point.x === 'number' && typeof point.y === 'number') {
    return { x: clamp(point.x, 0, 100), y: clamp(point.y, 0, 100) }
  }

  if (typeof point.lng === 'number' && typeof point.lat === 'number' && bounds) {
    const projected = projectCoordinate([point.lng, point.lat], bounds, width, height)
    return {
      x: clamp((projected.x / width) * 100, 0, 100),
      y: clamp((projected.y / height) * 100, 0, 100),
    }
  }

  const feature = findFeature(features, point)
  if (feature) {
    return {
      x: clamp((feature.centroid.x / width) * 100, 0, 100),
      y: clamp((feature.centroid.y / height) * 100, 0, 100),
    }
  }

  return null
}

function regionValuesToHeatPoints(
  config: HeatConfig | undefined,
  features: SvgFeaturePath[],
  activeCategory?: string | null,
): HeatPoint[] {
  if (!config) return []
  if (config.regionValues?.length) {
    // 分类筛选：取各街道该分类计数，在当前分类内重新归一化到 0-100。
    let categoryMax = 0
    let hasCategoryData = false
    if (activeCategory) {
      for (const rv of config.regionValues) {
        if (rv.categoryValues) hasCategoryData = true
        categoryMax = Math.max(categoryMax, rv.categoryValues?.[activeCategory] ?? 0)
      }
    }
    // 区分两种「该分类无热区」：
    //  - 该屏完全没有 categoryValues 字段（如城市级）→ 退回全量，避免误空屏；
    //  - 有分类数据但该分类计数全为 0（如「其他警情」=0）→ 正常显示空热区。
    const useCategory = Boolean(activeCategory) && hasCategoryData
    return config.regionValues
      .map((regionValue) => {
        let value = regionValue.value
        if (useCategory && activeCategory) {
          const catCount = regionValue.categoryValues?.[activeCategory] ?? 0
          value = categoryMax > 0 ? Math.round((catCount / categoryMax) * 100) : 0
        }
        return {
          name: regionValue.name,
          adcode: regionValue.adcode,
          value,
          depth: regionValue.depth,
          x: regionValue.x,
          y: regionValue.y,
          lng: regionValue.lng,
          lat: regionValue.lat,
          radius: regionValue.radius,
          tier: regionValue.tier,
          opacity: regionValue.opacity,
          core: regionValue.core,
          falloff: regionValue.falloff,
          spread: regionValue.spread,
        }
      })
      .filter((point) => point.value > 0)
  }
  if (config.heatPoints?.length) return config.heatPoints
  return (config.hotAreas ?? []).map((name) => ({
    name,
    value: findFeature(features, { name }) ? 74 : 0,
  }))
}

function defaultRadius(level: DrillLevel, strength: number): number {
  const base = level === 'city' ? 18 : level === 'district' ? 13 : 16
  return base * (1.08 - strength * 0.22)
}

function seedFromText(value: string): number {
  let seed = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    seed ^= value.charCodeAt(index)
    seed = Math.imul(seed, 16777619)
  }
  return seed >>> 0
}

function seededNoise(seed: number): () => number {
  let state = seed || 1
  return () => {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    return ((state >>> 0) % 10000) / 10000
  }
}

function sampleCount(level: DrillLevel, strength: number): number {
  const base = level === 'city' ? 15 : level === 'district' ? 17 : 14
  return Math.round(base + strength * 20)
}

function tierBoost(tier: HeatPoint['tier']): number {
  if (tier === 'critical') return 1.18
  if (tier === 'high') return 1.04
  if (tier === 'medium') return 0.9
  return 0.78
}

function buildDensitySamples(
  point: HeatPoint,
  center: { x: number; y: number },
  width: number,
  height: number,
  level: DrillLevel,
  minValue: number,
  maxValue: number,
  radiusScale: number,
  intensity: number,
): HeatmapJsPoint[] {
  const value = clamp(point.value, minValue, maxValue)
  const strength = clamp((value - minValue) / Math.max(maxValue - minValue, 1), 0, 1)
  const depth = clamp(point.depth ?? strength, 0.08, 1.6)
  const core = clamp(point.core ?? strength, 0, 1.4)
  const spread = clamp(point.spread ?? 1, 0.45, 1.9)
  const pointRadiusPercent = point.radius ?? defaultRadius(level, strength)
  const radius = clamp((pointRadiusPercent / 100) * Math.min(width, height) * radiusScale, 12, Math.min(width, height) * 0.28)
  const baseValue = value * (0.62 + depth * 0.44) * tierBoost(point.tier) * intensity
  const centerX = (center.x / 100) * width
  const centerY = (center.y / 100) * height
  const seed = seedFromText(`${point.adcode ?? ''}:${point.name ?? ''}:${point.x ?? ''}:${point.y ?? ''}:${value}`)
  const noise = seededNoise(seed)
  const samples: HeatmapJsPoint[] = []

  samples.push({
    x: Math.round(centerX),
    y: Math.round(centerY),
    value: Math.round(baseValue * (1.05 + core * 0.36)),
    radius: Math.round(radius * (0.56 + core * 0.12)),
  })

  const count = sampleCount(level, strength)
  for (let index = 0; index < count; index += 1) {
    const angle = noise() * Math.PI * 2
    const distance = Math.sqrt(noise()) * radius * spread * (0.22 + noise() * 0.78)
    const oval = 0.72 + noise() * 0.62
    const wobble = (noise() - 0.5) * radius * 0.16
    const x = clamp(centerX + Math.cos(angle) * distance * oval + wobble, 0, width)
    const y = clamp(centerY + Math.sin(angle) * distance * (1.18 - oval * 0.28) - wobble * 0.35, 0, height)
    const fade = 1 - clamp(distance / Math.max(radius * spread, 1), 0, 1)
    samples.push({
      x: Math.round(x),
      y: Math.round(y),
      value: Math.round(baseValue * (0.18 + fade * 0.7) * (0.78 + noise() * 0.34)),
      radius: Math.round(radius * (0.55 + noise() * 0.38)),
    })
  }

  if (core > 0.22) {
    const coreCount = Math.round(3 + core * 8)
    for (let index = 0; index < coreCount; index += 1) {
      const angle = noise() * Math.PI * 2
      const distance = Math.sqrt(noise()) * radius * 0.22
      samples.push({
        x: Math.round(clamp(centerX + Math.cos(angle) * distance, 0, width)),
        y: Math.round(clamp(centerY + Math.sin(angle) * distance, 0, height)),
        value: Math.round(baseValue * (0.7 + core * 0.56)),
        radius: Math.round(radius * (0.24 + noise() * 0.16)),
      })
    }
  }

  return samples.filter((sample) => sample.value > 0 && sample.radius > 0)
}

export function buildHeatmapJsModel(
  level: DrillLevel,
  config: HeatConfig | undefined,
  bounds: GeoJsonBounds | undefined,
  features: SvgFeaturePath[],
  width: number,
  height: number,
  activeCategory?: string | null,
): HeatmapJsModel {
  const minValue = config?.visualScale?.minValue ?? 0
  const maxValue = config?.visualScale?.maxValue ?? 100
  const radiusScale = config?.visualScale?.radiusScale ?? 1
  const opacityScale = config?.visualScale?.opacity ?? 1
  const intensity = clamp(config?.intensity ?? 1, 0.2, 1.8)

  const points = regionValuesToHeatPoints(config, features, activeCategory)
    .flatMap((point) => {
      const position = resolveHeatPointPosition(point, bounds, features, width, height)
      if (!position) return []
      return buildDensitySamples(point, position, width, height, level, minValue, maxValue, radiusScale, intensity)
    })

  return {
    min: minValue,
    max: maxValue,
    points,
    radius: Math.round((defaultRadius(level, 0.6) / 100) * Math.min(width, height) * radiusScale),
    blur: clamp(config?.visualScale?.falloff ?? 0.72, 0.5, 0.88),
    opacity: clamp((0.86 + intensity * 0.08) * opacityScale, 0.72, 1),
    gradient: heatGradient,
  }
}

export function getRegionHeatValue(feature: SvgFeaturePath, config?: HeatConfig): number {
  const explicit = config?.regionValues?.find((item) => {
    if (item.adcode && item.adcode === feature.adcode) return true
    if (item.name && item.name === feature.name) return true
    return false
  })
  if (explicit) return clamp(explicit.value, 0, 100)
  return config?.hotAreas?.includes(feature.name) ? 72 : 0
}

export function getRegionHeatLevel(feature: SvgFeaturePath, config?: HeatConfig): string {
  const value = getRegionHeatValue(feature, config)
  if (value >= 88) return 'heat-critical'
  if (value >= 68) return 'heat-high'
  if (value >= 42) return 'heat-mid'
  if (value > 0) return 'heat-low'
  return ''
}
