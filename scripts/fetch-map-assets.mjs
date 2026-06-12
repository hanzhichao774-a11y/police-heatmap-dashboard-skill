#!/usr/bin/env node
import { access, mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

const ROOT = process.cwd()
const MAPS_DIR = path.join(ROOT, 'public', 'maps')
const DEMO_DIR = path.join(MAPS_DIR, 'demo')
const SOURCES_DIR = path.join(MAPS_DIR, 'sources')
const DATAV_BEIJING_URL = 'https://geo.datav.aliyun.com/areas_v3/bound/110000_full.json'
const DATAV_CHAOYANG_FULL_URL = 'https://geo.datav.aliyun.com/areas_v3/bound/110105_full.json'
const LOCAL_CHAOYANG_SOURCE_PATH = path.resolve(
  process.env.CHAOYANG_STREET_GEOJSON ?? '/Users/zhichao.han/Downloads/110100/110105.json',
)
const LOCAL_CHAOYANG_SOURCE_LABEL = `paid local GeoJSON: ${LOCAL_CHAOYANG_SOURCE_PATH}`

async function ensureDirs() {
  await Promise.all(
    ['china', 'provinces', 'cities', 'districts', 'streets', 'demo', 'sources'].map((dir) =>
      mkdir(path.join(MAPS_DIR, dir), { recursive: true }),
    ),
  )
}

async function fetchJson(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url} returned ${response.status}`)
  const text = await response.text()
  return JSON.parse(text)
}

async function fileExists(filePath) {
  try {
    await access(filePath)
    return true
  } catch {
    return false
  }
}

async function readJsonFile(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'))
}

function normalizeFeature(feature, level, source, isFallback) {
  const { geom: _geom, ...props } = feature.properties ?? {}
  return {
    ...feature,
    properties: {
      ...props,
      name: props.name ?? props.fullname ?? props.NAME ?? '未命名区域',
      adcode: String(props.adcode ?? props.code ?? props.id ?? ''),
      level: props.level ?? level,
      source,
      isFallback,
    },
  }
}

function normalizeCollection(collection, level, source, isFallback) {
  return {
    type: 'FeatureCollection',
    name: collection.name,
    metadata: {
      source,
      isFallback,
      normalizedAt: new Date().toISOString(),
    },
    features: collection.features.map((feature) => normalizeFeature(feature, level, source, isFallback)),
  }
}

function polygonFeature(name, adcode, level, ring, source = 'demo', isFallback = true) {
  const closed = ring[0][0] === ring.at(-1)[0] && ring[0][1] === ring.at(-1)[1] ? ring : [...ring, ring[0]]
  return {
    type: 'Feature',
    properties: { name, adcode, level, source, isFallback },
    geometry: { type: 'Polygon', coordinates: [closed] },
  }
}

function eachPosition(geometry, visit) {
  if (geometry.type === 'Polygon') {
    geometry.coordinates.forEach((ring) => ring.forEach(visit))
    return
  }
  if (geometry.type === 'MultiPolygon') {
    geometry.coordinates.forEach((polygon) => polygon.forEach((ring) => ring.forEach(visit)))
  }
}

function getGeometryBounds(geometry) {
  const bounds = {
    minLng: Number.POSITIVE_INFINITY,
    minLat: Number.POSITIVE_INFINITY,
    maxLng: Number.NEGATIVE_INFINITY,
    maxLat: Number.NEGATIVE_INFINITY,
  }
  eachPosition(geometry, ([lng, lat]) => {
    bounds.minLng = Math.min(bounds.minLng, lng)
    bounds.minLat = Math.min(bounds.minLat, lat)
    bounds.maxLng = Math.max(bounds.maxLng, lng)
    bounds.maxLat = Math.max(bounds.maxLat, lat)
  })
  return bounds
}

function findFeatureByNameOrAdcode(collection, name, adcode) {
  return collection.features.find((feature) => {
    const props = feature.properties ?? {}
    return props.name === name || String(props.adcode ?? props.code ?? '') === adcode
  })
}

function createChaoyangDemo() {
  const features = [
    polygonFeature('望京街道', '110105026', 'street', [
      [116.42, 40.02],
      [116.53, 40.03],
      [116.56, 39.98],
      [116.47, 39.95],
      [116.39, 39.97],
    ]),
    polygonFeature('酒仙桥街道', '110105011', 'street', [
      [116.53, 39.99],
      [116.62, 39.98],
      [116.64, 39.91],
      [116.55, 39.88],
      [116.49, 39.93],
    ]),
    polygonFeature('三里屯街道', '110105004', 'street', [
      [116.40, 39.95],
      [116.47, 39.95],
      [116.49, 39.89],
      [116.43, 39.86],
      [116.37, 39.89],
    ]),
    polygonFeature('建外街道', '110105001', 'street', [
      [116.37, 39.89],
      [116.43, 39.86],
      [116.44, 39.8],
      [116.36, 39.79],
      [116.31, 39.84],
    ]),
    polygonFeature('双井街道', '110105016', 'street', [
      [116.49, 39.89],
      [116.56, 39.87],
      [116.57, 39.8],
      [116.49, 39.77],
      [116.44, 39.8],
    ]),
    polygonFeature('劲松街道', '110105017', 'street', [
      [116.43, 39.86],
      [116.49, 39.89],
      [116.49, 39.77],
      [116.41, 39.75],
      [116.36, 39.79],
    ]),
    polygonFeature('呼家楼街道', '110105003', 'street', [
      [116.47, 39.95],
      [116.53, 39.92],
      [116.55, 39.88],
      [116.49, 39.89],
      [116.47, 39.95],
    ]),
    polygonFeature('团结湖街道', '110105013', 'street', [
      [116.39, 39.97],
      [116.40, 39.95],
      [116.37, 39.89],
      [116.31, 39.91],
      [116.34, 39.97],
    ]),
    polygonFeature('麦子店街道', '110105012', 'street', [
      [116.49, 39.93],
      [116.55, 39.88],
      [116.53, 39.92],
      [116.47, 39.95],
      [116.47, 39.95],
    ]),
    polygonFeature('高碑店镇', '110105022', 'street', [
      [116.56, 39.8],
      [116.66, 39.8],
      [116.67, 39.72],
      [116.58, 39.7],
      [116.49, 39.77],
    ]),
  ]
  return {
    type: 'FeatureCollection',
    name: '朝阳区街道 fallback demo GeoJSON',
    metadata: {
      source: 'demo',
      isFallback: true,
      reason: 'No directly downloadable public real Chaoyang street GeoJSON was confirmed during source research.',
    },
    features,
  }
}

function createStreetInternalDemo(boundaryFeature, streetName = '三里屯街道', streetAdcode = '110105004') {
  const bounds = boundaryFeature?.geometry
    ? getGeometryBounds(boundaryFeature.geometry)
    : { minLng: 116.43756, minLat: 39.92549, maxLng: 116.45558, maxLat: 39.94621 }
  const x = (ratio) => Number((bounds.minLng + (bounds.maxLng - bounds.minLng) * ratio).toFixed(12))
  const y = (ratio) => Number((bounds.minLat + (bounds.maxLat - bounds.minLat) * ratio).toFixed(12))
  const rect = (left, bottom, right, top) => [
    [x(left), y(top)],
    [x(right), y(top)],
    [x(right), y(bottom)],
    [x(left), y(bottom)],
  ]
  const shortName = streetName.replace(/街道|地区|乡|镇/g, '')
  const areaNames =
    streetAdcode === '110105004'
      ? ['太古里南区', '酒吧街片区', '工体北路', '幸福三村', '使馆东街']
      : [`${shortName}核心片区`, `${shortName}西部片区`, `${shortName}东部片区`, `${shortName}北部片区`, `${shortName}南部片区`]
  const boxes = [
    rect(0.45, 0.32, 0.92, 0.62),
    rect(0.18, 0.18, 0.48, 0.5),
    rect(0.38, 0.08, 0.94, 0.3),
    rect(0.3, 0.6, 0.62, 0.82),
    rect(0.62, 0.64, 0.94, 0.88),
  ]
  const features = areaNames.map((name, index) =>
    polygonFeature(name, `${streetAdcode}${String(index + 1).padStart(3, '0')}`, 'street', boxes[index]),
  )
  return {
    type: 'FeatureCollection',
    name: `${streetName}片区 fallback demo GeoJSON`,
    metadata: {
      source: 'demo',
      isFallback: true,
      reason: `No public real ${streetName} grid GeoJSON was confirmed during source research.`,
    },
    features,
  }
}

function createStreetComposite(chaoyangCollection, streetName, streetAdcode) {
  const boundary = findFeatureByNameOrAdcode(chaoyangCollection, streetName, streetAdcode)
  if (!boundary) throw new Error(`${streetName} feature ${streetAdcode} not found in Chaoyang street GeoJSON.`)
  const normalizedBoundary = normalizeFeature(boundary, 'street', LOCAL_CHAOYANG_SOURCE_LABEL, false)
  const demo = createStreetInternalDemo(normalizedBoundary, streetName, streetAdcode)
  return {
    type: 'FeatureCollection',
    name: `${streetName}真实边界与内部片区 demo GeoJSON`,
    metadata: {
      source: LOCAL_CHAOYANG_SOURCE_LABEL,
      isFallback: false,
      hasPartialFallback: true,
      fallbackBadgeLabel: '内部片区 fallback demo',
      outerBoundary: 'real paid Chaoyang street boundary',
      innerAreas: `fallback demo generated within real ${streetName} bounds`,
      normalizedAt: new Date().toISOString(),
    },
    features: [
      {
        ...normalizedBoundary,
        properties: {
          ...normalizedBoundary.properties,
          source: LOCAL_CHAOYANG_SOURCE_LABEL,
          isFallback: false,
          layerRole: 'outerBoundary',
        },
      },
      ...demo.features.map((feature) => ({
        ...feature,
        properties: {
          ...feature.properties,
          source: 'demo',
          isFallback: true,
          layerRole: 'innerArea',
        },
      })),
    ],
  }
}

function getFeatureName(feature) {
  const props = feature.properties ?? {}
  return String(props.name ?? props.fullname ?? props.NAME ?? '未命名区域')
}

function getFeatureAdcode(feature) {
  const props = feature.properties ?? {}
  return String(props.adcode ?? props.code ?? props.id ?? '')
}

function getChaoyangDrillTargets(collection) {
  return collection.features
    .map((feature) => ({
      adcode: getFeatureAdcode(feature),
      name: getFeatureName(feature),
      level: 'street',
    }))
    .filter((target) => target.adcode && target.name)
}

async function writeJson(filePath, data) {
  await writeFile(filePath, `${JSON.stringify(data, null, 2)}\n`)
}

async function main() {
  await ensureDirs()

  const notes = []
  let beijingSource = 'DataV GeoAtlas areas_v3'
  let beijingIsFallback = false
  try {
    const beijing = await fetchJson(DATAV_BEIJING_URL)
    await writeJson(path.join(MAPS_DIR, '110000.geojson'), normalizeCollection(beijing, 'district', beijingSource, false))
    notes.push(`Downloaded Beijing district GeoJSON from ${DATAV_BEIJING_URL}`)
  } catch (error) {
    beijingSource = 'demo'
    beijingIsFallback = true
    notes.push(`Failed to download Beijing real GeoJSON: ${error.message}`)
    await writeJson(path.join(MAPS_DIR, '110000.geojson'), createChaoyangDemo())
  }

  let chaoyangStreetAvailable = false
  let chaoyangSource = 'demo'
  let chaoyangCollection = null
  try {
    if (await fileExists(LOCAL_CHAOYANG_SOURCE_PATH)) {
      chaoyangCollection = await readJsonFile(LOCAL_CHAOYANG_SOURCE_PATH)
      chaoyangSource = LOCAL_CHAOYANG_SOURCE_LABEL
      notes.push(`Loaded Chaoyang street GeoJSON from ${LOCAL_CHAOYANG_SOURCE_PATH}`)
    } else {
      chaoyangCollection = await fetchJson(DATAV_CHAOYANG_FULL_URL)
      chaoyangSource = 'DataV GeoAtlas areas_v3'
      notes.push(`Downloaded Chaoyang street GeoJSON from ${DATAV_CHAOYANG_FULL_URL}`)
    }
    await writeJson(path.join(MAPS_DIR, '110105.geojson'), normalizeCollection(chaoyangCollection, 'street', chaoyangSource, false))
    chaoyangStreetAvailable = true
  } catch (error) {
    notes.push(`Chaoyang street real GeoJSON unavailable: ${error.message}; using fallback demo.`)
  }

  const chaoyangDemo = createChaoyangDemo()
  const sanlitunDemo = createStreetInternalDemo()
  await writeJson(path.join(DEMO_DIR, '110105.demo.geojson'), chaoyangDemo)
  await writeJson(path.join(DEMO_DIR, '110105004.demo.geojson'), sanlitunDemo)
  let chaoyangDrillTargets = getChaoyangDrillTargets(chaoyangDemo)
  if (chaoyangStreetAvailable && chaoyangCollection) {
    chaoyangDrillTargets = getChaoyangDrillTargets(chaoyangCollection)
    await Promise.all(
      chaoyangDrillTargets.map((target) =>
        writeJson(
          path.join(MAPS_DIR, 'streets', `${target.adcode}.geojson`),
          createStreetComposite(chaoyangCollection, target.name, target.adcode),
        ),
      ),
    )
    await writeJson(path.join(MAPS_DIR, '110105004.geojson'), createStreetComposite(chaoyangCollection, '三里屯街道', '110105004'))
  }

  await writeFile(
    path.join(SOURCES_DIR, 'README.md'),
    `# Map Sources\n\n- Beijing district GeoJSON: ${beijingSource}${beijingIsFallback ? ' (fallback)' : ''}\n- Chaoyang street GeoJSON: ${chaoyangStreetAvailable ? chaoyangSource : 'fallback demo'}\n- Chaoyang street drill maps: ${chaoyangStreetAvailable ? '43 real street outer boundaries + fallback demo internal areas' : 'fallback demo'}\n\nGenerated by scripts/fetch-map-assets.mjs.\n`,
  )

  const streetRegions = chaoyangDrillTargets.map((target) => ({
    adcode: target.adcode,
    name: target.name,
    level: 'street',
    parentCode: '110105',
    geojsonPath: chaoyangStreetAvailable ? `/maps/streets/${target.adcode}.geojson` : `/maps/demo/110105004.demo.geojson`,
    fallbackGeojsonPath: '/maps/demo/110105004.demo.geojson',
    source: chaoyangStreetAvailable ? `${chaoyangSource} + demo internal areas` : 'demo',
    isFallback: !chaoyangStreetAvailable,
    hasPartialFallback: chaoyangStreetAvailable,
    fallbackBadgeLabel: chaoyangStreetAvailable ? '内部片区 fallback demo' : 'fallback demo GeoJSON',
    drillTarget: null,
    drillTargetName: null,
  }))

  const regionIndex = {
    generatedAt: new Date().toISOString(),
    notes,
    regions: [
      {
        adcode: '110000',
        name: '北京市',
        level: 'city',
        parentCode: '100000',
        geojsonPath: '/maps/110000.geojson',
        source: beijingSource,
        isFallback: beijingIsFallback,
        drillTarget: '110105',
        drillTargetName: '朝阳区',
      },
      {
        adcode: '110105',
        name: '朝阳区',
        level: 'district',
        parentCode: '110000',
        geojsonPath: chaoyangStreetAvailable ? '/maps/110105.geojson' : '/maps/demo/110105.demo.geojson',
        fallbackGeojsonPath: '/maps/demo/110105.demo.geojson',
        source: chaoyangStreetAvailable ? chaoyangSource : 'demo',
        isFallback: !chaoyangStreetAvailable,
        drillTarget: '110105004',
        drillTargetName: '三里屯街道',
        drillTargets: chaoyangDrillTargets,
      },
      ...streetRegions,
    ],
  }

  await writeJson(path.join(MAPS_DIR, 'region-index.json'), regionIndex)
  console.log('Map assets generated.')
  console.log(notes.join('\n'))
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
