import type {
  GeoJsonBounds,
  GeoJsonFeature,
  GeoJsonFeatureCollection,
  GeoJsonMultiPolygon,
  GeoJsonPolygon,
  GeoJsonPosition,
  SvgFeaturePath,
} from '../types/map'

function eachPosition(geojson: GeoJsonFeatureCollection, visit: (position: GeoJsonPosition) => void): void {
  for (const feature of geojson.features) {
    const { geometry } = feature
    if (geometry.type === 'Polygon') {
      for (const ring of geometry.coordinates as GeoJsonPolygon) {
        ring.forEach(visit)
      }
    }
    if (geometry.type === 'MultiPolygon') {
      for (const polygon of geometry.coordinates as GeoJsonMultiPolygon) {
        for (const ring of polygon) {
          ring.forEach(visit)
        }
      }
    }
  }
}

export function getGeoJsonBounds(geojson: GeoJsonFeatureCollection): GeoJsonBounds {
  const bounds: GeoJsonBounds = {
    minLng: Number.POSITIVE_INFINITY,
    minLat: Number.POSITIVE_INFINITY,
    maxLng: Number.NEGATIVE_INFINITY,
    maxLat: Number.NEGATIVE_INFINITY,
  }

  eachPosition(geojson, ([lng, lat]) => {
    bounds.minLng = Math.min(bounds.minLng, lng)
    bounds.minLat = Math.min(bounds.minLat, lat)
    bounds.maxLng = Math.max(bounds.maxLng, lng)
    bounds.maxLat = Math.max(bounds.maxLat, lat)
  })

  return bounds
}

export function projectCoordinate(
  [lng, lat]: GeoJsonPosition,
  bounds: GeoJsonBounds,
  width: number,
  height: number,
  padding = 28,
): { x: number; y: number } {
  const lngSpan = bounds.maxLng - bounds.minLng || 1
  const latSpan = bounds.maxLat - bounds.minLat || 1
  const mapWidth = width - padding * 2
  const mapHeight = height - padding * 2
  const x = padding + ((lng - bounds.minLng) / lngSpan) * mapWidth
  const y = height - padding - ((lat - bounds.minLat) / latSpan) * mapHeight
  return { x, y }
}

function projectRing(ring: GeoJsonPosition[], bounds: GeoJsonBounds, width: number, height: number): string {
  return ring
    .map((position, index) => {
      const point = projectCoordinate(position, bounds, width, height)
      return `${index === 0 ? 'M' : 'L'}${point.x.toFixed(2)} ${point.y.toFixed(2)}`
    })
    .join(' ')
    .concat(' Z')
}

function featureToPath(feature: GeoJsonFeature, bounds: GeoJsonBounds, width: number, height: number): string {
  if (feature.geometry.type === 'Polygon') {
    return (feature.geometry.coordinates as GeoJsonPolygon)
      .map((ring) => projectRing(ring, bounds, width, height))
      .join(' ')
  }
  return (feature.geometry.coordinates as GeoJsonMultiPolygon)
    .flatMap((polygon) => polygon.map((ring) => projectRing(ring, bounds, width, height)))
    .join(' ')
}

export function getFeatureCentroid(
  feature: GeoJsonFeature,
  bounds?: GeoJsonBounds,
  width = 1000,
  height = 640,
): { x: number; y: number } {
  const positions: GeoJsonPosition[] = []
  if (feature.geometry.type === 'Polygon') {
    ;(feature.geometry.coordinates as GeoJsonPolygon).forEach((ring) => positions.push(...ring))
  } else {
    ;(feature.geometry.coordinates as GeoJsonMultiPolygon).forEach((polygon) =>
      polygon.forEach((ring) => positions.push(...ring)),
    )
  }

  const center: GeoJsonPosition = [
    positions.reduce((sum, [lng]) => sum + lng, 0) / Math.max(positions.length, 1),
    positions.reduce((sum, [, lat]) => sum + lat, 0) / Math.max(positions.length, 1),
  ]

  if (!bounds) return { x: center[0], y: center[1] }
  return projectCoordinate(center, bounds, width, height)
}

export function geojsonToSvgPaths(
  geojson: GeoJsonFeatureCollection,
  width = 1000,
  height = 640,
): SvgFeaturePath[] {
  const bounds = getGeoJsonBounds(geojson)
  return geojson.features.map((feature, index) => {
    const adcode = String(feature.properties.adcode ?? feature.properties.name ?? index)
    const name = String(feature.properties.name ?? adcode)
    return {
      id: `${adcode}-${index}`,
      name,
      adcode,
      path: featureToPath(feature, bounds, width, height),
      centroid: getFeatureCentroid(feature, bounds, width, height),
      source: feature.properties.source ? String(feature.properties.source) : undefined,
      isFallback: Boolean(feature.properties.isFallback),
    }
  })
}
