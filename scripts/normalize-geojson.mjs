#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

const [, , inputPath, outputPath, level = 'district', source = 'unknown', isFallback = 'false'] = process.argv

if (!inputPath || !outputPath) {
  console.error('Usage: node scripts/normalize-geojson.mjs <input> <output> [level] [source] [isFallback]')
  process.exit(1)
}

function normalizeAdcode(value) {
  return value == null ? '' : String(value)
}

function normalizeGeoJson(geojson, options) {
  return {
    ...geojson,
    metadata: {
      ...(geojson.metadata ?? {}),
      source: options.source,
      isFallback: options.isFallback,
      normalizedAt: new Date().toISOString(),
    },
    features: (geojson.features ?? []).map((feature) => {
      const { geom: _geom, ...props } = feature.properties ?? {}
      return {
        ...feature,
        properties: {
          ...props,
          name: props.name ?? props.fullname ?? props.NAME ?? props.Name ?? '未命名区域',
          adcode: normalizeAdcode(props.adcode ?? props.code ?? props.AD_CODE ?? props.id),
          level: props.level ?? options.level,
          source: props.source ?? options.source,
          isFallback: props.isFallback ?? options.isFallback,
        },
      }
    }),
  }
}

const input = JSON.parse(await readFile(inputPath, 'utf8'))
const normalized = normalizeGeoJson(input, {
  level,
  source,
  isFallback: isFallback === 'true',
})

await writeFile(path.resolve(outputPath), `${JSON.stringify(normalized, null, 2)}\n`)
