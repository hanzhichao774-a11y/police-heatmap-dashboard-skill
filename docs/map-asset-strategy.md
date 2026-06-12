# Map Asset Strategy

This skill loads map assets by `adcode`; it does not bundle a nationwide GeoJSON dataset into the frontend.

## Current Assets

- `110000`: Beijing district boundary, real GeoJSON.
- `110105`: Chaoyang street/town boundary, real paid GeoJSON packaged with user confirmation.
- `110105001` through all available Chaoyang street/town adcodes: street maps with real outer boundaries and fallback demo internal areas under `public/maps/streets/{adcode}.geojson`.

## Directory Strategy

```text
public/maps/
  region-index.json
  china/
  provinces/
  cities/
  districts/
  streets/
  demo/
  sources/
```

## Index Rules

Every region record must include:

- `adcode`
- `name`
- `level`
- `parentCode`
- `geojsonPath`
- `source`
- `isFallback`
- `hasPartialFallback` when only part of the map uses demo data
- `fallbackBadgeLabel` when the UI should explain a full or partial fallback
- `drillTarget`
- `drillTargetName`
- `drillTargets` when a region supports multiple child drill targets

If an asset is demo-only, both the index and GeoJSON metadata must set `isFallback: true`. If only internal areas are demo data, set `hasPartialFallback: true` and provide a clear `fallbackBadgeLabel`.

## Expansion

For nationwide expansion, add one region at a time to the correct directory and then update `region-index.json`. Keep assets lazy-loaded by path. Do not import large GeoJSON files into the JavaScript bundle.
