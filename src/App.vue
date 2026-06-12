<template>
  <main class="dashboard-app">
    <HeaderBar :screen="currentScreen" :current-date="dashboard.currentDate" />

    <section class="dashboard-layout">
      <LeftLegend
        :categories="currentScreen.categories"
        :total="currentScreen.summary.total"
        :active-category="activeCategory"
        @select-category="setActiveCategory"
      />
      <DashboardMap
        :screen="currentScreen"
        :current-date="dashboard.currentDate"
        :active-category="activeCategory"
        @drill="setAdcode"
        @jump="setAdcode"
        @back="goBack"
      />
      <RightPanel :screen="currentScreen" :current-date="dashboard.currentDate" />
    </section>

    <TimeAxis v-model:current-date="dashboard.currentDate" />
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import HeaderBar from './components/HeaderBar.vue'
import LeftLegend from './components/LeftLegend.vue'
import DashboardMap from './components/DashboardMap.vue'
import RightPanel from './components/RightPanel.vue'
import TimeAxis from './components/TimeAxis.vue'
import { createFallbackStreetScreen, defaultDashboard } from './data/defaultDashboard'
import { loadDashboard } from './services/dashboardLoader'
import { registerDashboardRenderer } from './services/dashboardRenderer'
import { resolveRegion } from './services/mapAssetResolver'
import type { DashboardInput, DashboardScreen } from './types/dashboard'
import { mergeDashboard, normalizeDashboard, resolveDailyScreen } from './utils/mergeDashboard'

const dashboard = reactive<DashboardInput>(structuredClone(normalizeDashboard(defaultDashboard)))

const currentScreen = computed(() => {
  const screen = (dashboard.screens[dashboard.currentAdcode] ?? dashboard.screens['110000']) as DashboardScreen
  // 方案A：按当天切片覆盖屏级字段，让热力/榜单/态势/分类/24h 随时间轴联动。
  return resolveDailyScreen(screen, dashboard.currentDate)
})

// 警情分类筛选（null = 全部警情，默认）。仅驱动地图热区按分类重新分布，地图配色不变。
const activeCategory = ref<string | null>(null)
function setActiveCategory(name: string | null) {
  activeCategory.value = name
}

function replaceDashboard(next: DashboardInput) {
  dashboard.currentAdcode = next.currentAdcode
  dashboard.currentDate = next.currentDate
  dashboard.screens = next.screens
}

async function setAdcode(adcode: string) {
  if (dashboard.screens[adcode]) {
    dashboard.currentAdcode = adcode
    return
  }

  try {
    const region = await resolveRegion(adcode)
    if (region.level === 'street') {
      dashboard.screens[adcode] = normalizeDashboard({
        currentAdcode: adcode,
        currentDate: dashboard.currentDate,
        screens: { [adcode]: createFallbackStreetScreen(region) },
      }).screens[adcode]
      dashboard.currentAdcode = adcode
    }
  } catch (error) {
    console.warn(`[App] No dashboard screen or region configured for ${adcode}`, error)
  }
}

function goBack() {
  const breadcrumb = currentScreen.value.breadcrumb
  if (breadcrumb.length <= 1) return
  dashboard.currentAdcode = breadcrumb[breadcrumb.length - 2].adcode
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') goBack()
}

onMounted(async () => {
  const loaded = await loadDashboard()
  replaceDashboard(loaded)
  registerDashboardRenderer((data) => {
    replaceDashboard(mergeDashboard(dashboard, data))
  })
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>
