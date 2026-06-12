# GeoJSON Source Research

Research date: 2026-06-11

## DataV GeoAtlas

- Source: https://atlas.datav.aliyun.com/maptool/tools
- Runtime URL tested: `https://geo.datav.aliyun.com/areas_v3/bound/110000_full.json`
- Result: usable. It returns a FeatureCollection with 16 Beijing district features.
- Adopted: yes, used for `public/maps/110000.geojson`.
- Notes: `https://geo.datav.aliyun.com/areas_v3/bound/110105.json` returns only the Chaoyang district boundary, not street boundaries. `110105_full.json` returned 404 during research.

## DataV_GeoJSON

- Source: https://github.com/Civitasv/DataV_GeoJSON
- Usefulness: suitable as a county/district-level candidate. The project documents national/province/city/county GeoJSON and GCJ-02 coordinates.
- Adopted: not directly copied in this template because DataV live URL was enough for Beijing.

## ChinaGeoJson

- Source: https://github.com/zhChuXiao/ChinaGeoJson
- Usefulness: suitable for province/city/county DataV-derived assets and batch download workflow.
- Adopted: not directly copied. Its structure is useful for future nationwide expansion.

## AreaCity-JsSpider-StatsGov

- Source: https://github.com/xiangyuecn/AreaCity-JsSpider-StatsGov
- Usefulness: strong research source for province/city/county/town administrative data and boundary conversion workflow.
- Street-level status: the project documents town/street-level data and conversion tooling. This template currently uses the user-provided paid local Chaoyang street file instead of this source.
- Adopted: documented as future real street-boundary integration path.

## modood/Administrative-divisions-of-China

- Source: https://github.com/modood/Administrative-divisions-of-China
- Usefulness: administrative code/name hierarchy.
- Boundary status: not a GeoJSON boundary source.
- Adopted: reference only for adcode/name indexing.

## Current Demo Adoption

- `110000`: real Beijing district GeoJSON from DataV GeoAtlas.
- `110105`: real Chaoyang street/town GeoJSON from the paid local download at `/Users/zhichao.han/Downloads/110100/110105.json`, included after user confirmation that it may be packaged with this project.
- `110105001` through all available Chaoyang street/town adcodes: real street outer boundaries from the paid Chaoyang file, plus fallback demo internal areas generated inside each real street bounds under `public/maps/streets/{adcode}.geojson`.
- `110105004`: real Sanlitun street outer boundary from the paid Chaoyang file, plus fallback demo internal areas. It remains the Sanlitun adcode.
- `110105001`: real Jianwai Street code in the paid Chaoyang source; it must not be used for Sanlitun.

All full or partial fallback assets are marked in `region-index.json`, GeoJSON metadata, and feature properties.
