import type { DrillLevel } from './dashboard'

export type GeoJsonPosition = [number, number]
export type GeoJsonRing = GeoJsonPosition[]
export type GeoJsonPolygon = GeoJsonRing[]
export type GeoJsonMultiPolygon = GeoJsonPolygon[]

export interface GeoJsonGeometry {
  type: 'Polygon' | 'MultiPolygon'
  coordinates: GeoJsonPolygon | GeoJsonMultiPolygon
}

export interface GeoJsonFeature {
  type: 'Feature'
  properties: {
    name?: string
    adcode?: string | number
    level?: DrillLevel | string
    source?: string
    isFallback?: boolean
    [key: string]: unknown
  }
  geometry: GeoJsonGeometry
}

export interface GeoJsonFeatureCollection {
  type: 'FeatureCollection'
  name?: string
  metadata?: Record<string, unknown>
  features: GeoJsonFeature[]
}

export interface GeoJsonBounds {
  minLng: number
  minLat: number
  maxLng: number
  maxLat: number
}

export interface RegionRecord {
  adcode: string
  name: string
  level: DrillLevel
  parentCode: string | null
  geojsonPath: string
  fallbackGeojsonPath?: string
  source: string
  isFallback: boolean
  hasPartialFallback?: boolean
  fallbackBadgeLabel?: string
  drillTarget: string | null
  drillTargetName: string | null
  drillTargets?: DrillTargetRecord[]
}

export interface RegionIndex {
  generatedAt: string
  notes: string[]
  regions: RegionRecord[]
}

export interface DrillTargetRecord {
  adcode: string
  name: string
  level: DrillLevel
}

export interface SvgFeaturePath {
  id: string
  name: string
  adcode: string
  path: string
  centroid: { x: number; y: number }
  source?: string
  isFallback?: boolean
}
