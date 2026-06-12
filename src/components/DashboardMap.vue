<template>
  <HudPanel variant="map" class="map-shell">
    <div class="map-toolbar">
      <BreadcrumbNav :breadcrumb="screen.breadcrumb" @select="$emit('jump', $event)" />
      <button v-if="screen.breadcrumb.length > 1" class="back-button" type="button" @click="$emit('back')">
        <ArrowLeft :size="16" />
        返回上级
      </button>
      <span v-if="fallbackBadgeLabel" class="fallback-badge">{{ fallbackBadgeLabel }}</span>
    </div>

    <div class="map-canvas">
      <div class="map-grid" />
      <div class="map-scale map-scale--lat" aria-hidden="true">
        <span>40.6°N</span>
        <span>40.4°N</span>
        <span>40.2°N</span>
        <span>40.0°N</span>
        <span>39.8°N</span>
        <span>39.6°N</span>
      </div>
      <div :class="heatLayerClass(screen.level, screen.heatConfig)" :style="heatLayerStyle">
        <div class="heatmap-cold-base" />
        <div class="heatmap-js-canvas-wrap">
          <div ref="heatmapContainer" class="heatmap-js-canvas" />
        </div>
        <div class="heatmap-texture" />
      </div>

      <div v-if="screen.level !== 'city'" class="mini-map">
        <span>北京市行政区划</span>
        <svg viewBox="0 0 280 150" aria-hidden="true">
          <path v-for="path in miniPaths" :key="path.id" :d="path.path" :class="{ active: path.adcode === '110105' }" />
        </svg>
        <strong>当前辖区：{{ screen.name }}</strong>
      </div>

      <div class="compass">
        <span>N</span>
        <i />
      </div>

      <svg class="geo-svg" :viewBox="`0 0 ${svgSize.width} ${svgSize.height}`" role="img" :aria-label="screen.mapTitle">
        <defs>
          <filter id="regionGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <g class="region-glow-layer">
          <path
            v-for="feature in paths"
            :key="`${feature.id}-glow`"
            :d="feature.path"
            class="region-path-glow"
            :class="{ outer: !feature.isFallback }"
          />
        </g>
        <g class="region-layer">
          <path
            v-for="feature in paths"
            :key="feature.id"
            :d="feature.path"
            class="region-path"
            :class="{
              [regionHeatClass(feature)]: Boolean(regionHeatClass(feature)),
              target: Boolean(getFeatureDrillTarget(feature)),
              hovered: hoveredAdcode === feature.adcode,
            }"
            @mouseenter="hoveredAdcode = feature.adcode"
            @mouseleave="hoveredAdcode = null"
            @click="handleFeatureClick(feature)"
          />
        </g>
        <g class="label-layer">
          <text
            v-for="feature in paths"
            :key="`${feature.id}-label`"
            :x="feature.centroid.x"
            :y="feature.centroid.y"
            class="map-label"
          >
            {{ feature.name }}
          </text>
        </g>
      </svg>

      <div class="callout-layer">
        <div
          v-for="callout in callouts"
          :key="callout.label"
          class="map-callout"
          :class="callout.side"
          :style="{
            left: `${callout.x}%`,
            top: `${callout.y}%`,
            '--line-length': `${callout.line ?? 92}px`,
            '--line-angle': `${callout.angle ?? 0}deg`,
          }"
        >
          <ShieldCheck :size="16" />
          <span>{{ callout.label }}</span>
        </div>
      </div>

      <div class="map-footer">
        <span>115.6°E</span>
        <span>116.0°E</span>
        <span>116.4°E</span>
        <span>116.8°E</span>
        <span>117.2°E</span>
      </div>
    </div>
  </HudPanel>
</template>

<script setup lang="ts">
import h337, { type HeatmapInstance } from 'heatmap.js'
import { ArrowLeft, ShieldCheck } from 'lucide-vue-next'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { DashboardScreen, MapCallout } from '../types/dashboard'
import type { GeoJsonBounds, GeoJsonFeatureCollection, RegionRecord, SvgFeaturePath } from '../types/map'
import { loadRegionGeoJson } from '../services/mapAssetResolver'
import {
  buildHeatmapJsModel,
  getRegionHeatLevel,
  heatLayerClass,
  resolveHeatPointPosition,
} from '../utils/heatmap'
import { geojsonToSvgPaths, getGeoJsonBounds } from '../utils/geojson'
import BreadcrumbNav from './BreadcrumbNav.vue'
import HudPanel from './HudPanel.vue'

const props = defineProps<{
  screen: DashboardScreen
  currentDate: number
  activeCategory?: string | null
}>()

const emit = defineEmits<{
  drill: [adcode: string]
  jump: [adcode: string]
  back: []
}>()

const svgSize = { width: 1000, height: 640 }
const paths = ref<SvgFeaturePath[]>([])
const miniPaths = ref<SvgFeaturePath[]>([])
const bounds = ref<GeoJsonBounds>()
const region = ref<RegionRecord>()
const hoveredAdcode = ref<string | null>(null)
const heatmapContainer = ref<HTMLElement>()
let heatmapInstance: HeatmapInstance | null = null

const heatMaskImage = computed(() => {
  if (!paths.value.length) return 'none'
  const pathMarkup = paths.value
    .map((feature) => `<path d="${feature.path}" fill="white" stroke="white" stroke-width="10"/>`)
    .join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgSize.width} ${svgSize.height}">${pathMarkup}</svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
})
const heatmapModel = computed(() => {
  const width = heatmapContainer.value?.clientWidth || svgSize.width
  const height = heatmapContainer.value?.clientHeight || svgSize.height
  return buildHeatmapJsModel(props.screen.level, props.screen.heatConfig, bounds.value, paths.value, width, height, props.activeCategory ?? null)
})
// 热力层位置稳定，不再随日期抖动；联动完全由当天 heatConfig.regionValues 数据驱动。
const heatLayerStyle = computed(() => ({
  '--heat-x': '0px',
  '--heat-y': '0px',
  '--heat-opacity': String(heatmapModel.value.opacity),
  maskImage: heatMaskImage.value,
  WebkitMaskImage: heatMaskImage.value,
}))
const fallbackBadgeLabel = computed(() => {
  if (!region.value) return ''
  if (region.value.fallbackBadgeLabel) return region.value.fallbackBadgeLabel
  return region.value.isFallback ? 'fallback demo GeoJSON' : ''
})

const callouts = computed(() => props.screen.mapCallouts.map(resolveCallout).filter((callout): callout is RequiredPositionCallout => Boolean(callout)))

type RequiredPositionCallout = MapCallout & { x: number; y: number }

function resolveCallout(callout: MapCallout): RequiredPositionCallout | null {
  const position = resolveHeatPointPosition(
    {
      name: callout.name,
      adcode: callout.adcode,
      x: callout.x,
      y: callout.y,
      lng: callout.lng,
      lat: callout.lat,
      value: 1,
    },
    bounds.value,
    paths.value,
    svgSize.width,
    svgSize.height,
  )
  if (!position) return null
  return { ...callout, x: position.x, y: position.y }
}

function getFeatureDrillTarget(feature: SvgFeaturePath): string | null {
  const currentRegion = region.value
  if (!currentRegion) return null

  const target = currentRegion.drillTargets?.find((item) => item.adcode === feature.adcode || item.name === feature.name)
  if (target) return target.adcode

  if (
    currentRegion.drillTarget &&
    (feature.adcode === currentRegion.drillTarget || feature.name === currentRegion.drillTargetName)
  ) {
    return currentRegion.drillTarget
  }

  return null
}

function handleFeatureClick(feature: SvgFeaturePath) {
  const target = getFeatureDrillTarget(feature)
  if (target) emit('drill', target)
}

function regionHeatClass(feature: SvgFeaturePath): string {
  return getRegionHeatLevel(feature, props.screen.heatConfig)
}

async function renderHeatmap() {
  await nextTick()
  const container = heatmapContainer.value
  if (!container || !paths.value.length) return
  const width = Math.max(Math.round(container.clientWidth), 1)
  const height = Math.max(Math.round(container.clientHeight), 1)
  const model = buildHeatmapJsModel(props.screen.level, props.screen.heatConfig, bounds.value, paths.value, width, height, props.activeCategory ?? null)
  const values = model.points.map((point) => point.value)
  const peakValue = Math.max(...values, 1)
  const renderMax = Math.max(model.max * 0.42, peakValue * 0.72, 1)

  container.dataset.heatPoints = String(model.points.length)
  container.dataset.heatPeak = String(peakValue)
  container.dataset.heatMax = String(Math.round(renderMax))

  if (!heatmapInstance) {
    container.innerHTML = ''
    heatmapInstance = h337.create({
      container,
      width,
      height,
      radius: model.radius,
      blur: model.blur,
      minOpacity: 0,
      maxOpacity: 1,
      gradient: model.gradient,
    })
  } else {
    heatmapInstance.configure({
      container,
      width,
      height,
      radius: model.radius,
      blur: model.blur,
      minOpacity: 0,
      maxOpacity: 1,
      gradient: model.gradient,
    })
  }

  heatmapInstance.setData({
    min: 0,
    max: renderMax,
    data: model.points,
  })
  heatmapInstance.repaint()
}

async function loadMap() {
  const loaded = await loadRegionGeoJson(props.screen.adcode)
  region.value = loaded.region
  bounds.value = getGeoJsonBounds(loaded.geojson)
  paths.value = geojsonToSvgPaths(loaded.geojson, svgSize.width, svgSize.height)
  renderHeatmap()
}

async function loadMiniMap() {
  if (props.screen.level === 'city') return
  try {
    const loaded = await loadRegionGeoJson('110000')
    miniPaths.value = geojsonToSvgPaths(loaded.geojson as GeoJsonFeatureCollection, 280, 150)
  } catch (error) {
    console.warn('[DashboardMap] Mini map unavailable:', error)
  }
}

onMounted(() => {
  loadMap()
  loadMiniMap()
})

onBeforeUnmount(() => {
  heatmapInstance = null
})

watch(
  () => props.screen.adcode,
  () => {
    hoveredAdcode.value = null
    heatmapInstance = null
    if (heatmapContainer.value) heatmapContainer.value.innerHTML = ''
    loadMap()
    loadMiniMap()
  },
)

watch(
  () => [props.screen.heatConfig, props.currentDate, props.activeCategory, bounds.value, paths.value],
  () => renderHeatmap(),
  { deep: true },
)
</script>
