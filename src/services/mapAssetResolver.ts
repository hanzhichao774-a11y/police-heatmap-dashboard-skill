import type { GeoJsonFeatureCollection, RegionIndex, RegionRecord } from '../types/map'

let regionIndexPromise: Promise<RegionIndex> | null = null

export async function loadRegionIndex(): Promise<RegionIndex> {
  if (!regionIndexPromise) {
    regionIndexPromise = fetch('/maps/region-index.json', { cache: 'no-cache' }).then(async (response) => {
      if (!response.ok) throw new Error(`Unable to load region-index.json: ${response.status}`)
      return (await response.json()) as RegionIndex
    })
  }
  return regionIndexPromise
}

export async function resolveRegion(adcode: string): Promise<RegionRecord> {
  const index = await loadRegionIndex()
  const region = index.regions.find((item) => item.adcode === adcode)
  if (!region) throw new Error(`No region configured for adcode ${adcode}`)
  return region
}

async function fetchGeoJson(path: string): Promise<GeoJsonFeatureCollection> {
  const response = await fetch(path, { cache: 'no-cache' })
  if (!response.ok) throw new Error(`Unable to load ${path}: ${response.status}`)
  return (await response.json()) as GeoJsonFeatureCollection
}

export async function loadRegionGeoJson(adcode: string): Promise<{
  region: RegionRecord
  geojson: GeoJsonFeatureCollection
}> {
  const region = await resolveRegion(adcode)
  try {
    return { region, geojson: await fetchGeoJson(region.geojsonPath) }
  } catch (error) {
    if (!region.fallbackGeojsonPath) throw error
    console.warn(`[mapAssetResolver] Falling back to ${region.fallbackGeojsonPath}`, error)
    return { region, geojson: await fetchGeoJson(region.fallbackGeojsonPath) }
  }
}
