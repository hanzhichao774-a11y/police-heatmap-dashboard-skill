<template>
  <aside class="right-panel">
    <HudPanel title="态势分析" class="right-block">
      <div class="summary-grid">
        <div>
          <span>当日警情总数</span>
          <strong>{{ formatNumber(screen.summary.total) }}</strong>
        </div>
        <div>
          <span>环比</span>
          <strong :class="signedClass(screen.summary.mom)">{{ screen.summary.mom }}</strong>
        </div>
        <div>
          <span>同比</span>
          <strong :class="signedClass(screen.summary.yoy)">{{ screen.summary.yoy }}</strong>
        </div>
      </div>
      <div ref="trendRef" class="chart chart--trend" />
    </HudPanel>

    <HudPanel title="警情分类构成" class="right-block">
      <div class="pie-layout">
        <div class="pie-chart-wrap">
          <div ref="pieRef" class="chart chart--pie" />
          <div class="pie-center">
            <strong>{{ formatNumber(screen.summary.total) }}</strong>
            <span>总计（件）</span>
          </div>
        </div>
        <div class="category-legend">
          <div v-for="item in categoryLegend" :key="item.name" class="category-legend__item">
            <i :style="{ backgroundColor: item.color }" />
            <span>{{ item.name }}</span>
            <strong>{{ item.percent }}</strong>
          </div>
        </div>
      </div>
    </HudPanel>

    <HudPanel title="24小时分布" class="right-block">
      <div ref="barRef" class="chart chart--bar" />
    </HudPanel>

    <HudPanel class="right-block rank-block">
      <template #header>
        <div class="rank-header">
          <h2>{{ screen.rankTitle }}</h2>
          <span>{{ screen.rankSubtitle }}</span>
        </div>
      </template>
      <table class="rank-table">
        <thead>
          <tr>
            <th>排名</th>
            <th>辖区 / 派出所</th>
            <th>警情数</th>
            <th>占比</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in screen.hotRank" :key="item.rank">
            <td><span :class="`rank-medal rank-${item.rank}`">{{ item.rank }}</span></td>
            <td>{{ item.name }}</td>
            <td>{{ formatNumber(item.count) }}</td>
            <td>{{ item.percent }}</td>
          </tr>
        </tbody>
      </table>
    </HudPanel>
  </aside>
</template>

<script setup lang="ts">
import * as echarts from 'echarts'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { DashboardScreen } from '../types/dashboard'
import { formatNumber, signedClass } from '../utils/format'
import HudPanel from './HudPanel.vue'

const props = defineProps<{
  screen: DashboardScreen
  currentDate: number
}>()

const trendRef = ref<HTMLDivElement>()
const pieRef = ref<HTMLDivElement>()
const barRef = ref<HTMLDivElement>()
let trendChart: echarts.ECharts | undefined
let pieChart: echarts.ECharts | undefined
let barChart: echarts.ECharts | undefined

// 警情分类构成：占比按当天扇区实时计算，保证「扇区之和 = 中心总数」「占比与扇区一致」。
const categoryLegend = computed(() => {
  const total = props.screen.categories.reduce((sum, item) => sum + Math.max(item.value, 0), 0)
  return props.screen.categories.map((item) => ({
    name: item.name,
    color: item.color,
    percent: total > 0 ? `${((item.value / total) * 100).toFixed(1)}%` : '0.0%',
  }))
})

function initCharts() {
  if (trendRef.value && !trendChart) trendChart = echarts.init(trendRef.value)
  if (pieRef.value && !pieChart) pieChart = echarts.init(pieRef.value)
  if (barRef.value && !barChart) barChart = echarts.init(barRef.value)
  renderCharts()
}

function renderCharts() {
  const blue = '#17caff'
  const gridText = '#a9c9e8'
  const axisStyle = { color: '#5c84ad' }
  // 趋势图为本月每日真实序列，不再乘伪系数；仅高亮当天数据点。
  const trend = props.screen.trend30Days.map((value) => Math.round(value))
  const compare = props.screen.trendCompare.map((value) => Math.round(value))
  const highlightIndex = props.currentDate - 1

  trendChart?.setOption({
    animationDuration: 500,
    grid: { top: 22, right: 8, bottom: 20, left: 34 },
    tooltip: { trigger: 'axis', backgroundColor: '#061a31', borderColor: '#16caff', textStyle: { color: '#dff7ff' } },
    legend: { right: 8, top: 0, textStyle: { color: gridText, fontSize: 10 }, itemWidth: 13, itemHeight: 2 },
    xAxis: {
      type: 'category',
      data: Array.from({ length: 31 }, (_, index) => (index % 5 === 0 ? `5-${index + 1}` : '')),
      axisLine: { lineStyle: axisStyle },
      axisLabel: { color: gridText, fontSize: 9 },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      min: 0,
      splitNumber: 3,
      splitLine: { lineStyle: { color: 'rgba(54, 138, 202, .22)', type: 'dashed' } },
      axisLabel: { color: gridText, fontSize: 9 },
    },
    series: [
      {
        name: '本月',
        type: 'line',
        data: trend.map((value, index) =>
          index === highlightIndex
            ? { value, symbolSize: 9, itemStyle: { color: '#ffca2f', borderColor: '#fff', borderWidth: 1.5 } }
            : value,
        ),
        smooth: true,
        symbolSize: 4,
        lineStyle: { width: 2.4, color: blue },
        itemStyle: { color: blue },
        areaStyle: { color: 'rgba(23,202,255,.14)' },
      },
      {
        name: '上月',
        type: 'line',
        data: compare,
        smooth: true,
        symbol: 'none',
        lineStyle: { width: 2, color: '#b6c7e6', type: 'dashed' },
      },
    ],
  })

  pieChart?.setOption({
    animationDuration: 600,
    tooltip: { trigger: 'item', backgroundColor: '#061a31', borderColor: '#16caff', textStyle: { color: '#dff7ff' } },
    legend: { show: false },
    series: [
      {
        type: 'pie',
        radius: ['52%', '78%'],
        center: ['50%', '54%'],
        data: props.screen.categories.map((item) => ({
          name: item.name,
          value: item.value,
          itemStyle: { color: item.color },
        })),
        label: { show: false },
        emphasis: { scaleSize: 8 },
      },
    ],
  })

  barChart?.setOption({
    animationDuration: 500,
    grid: { top: 10, right: 8, bottom: 18, left: 34 },
    tooltip: { trigger: 'axis', backgroundColor: '#061a31', borderColor: '#16caff', textStyle: { color: '#dff7ff' } },
    xAxis: {
      type: 'category',
      data: Array.from({ length: 24 }, (_, index) => (index % 4 === 0 ? `${index}时` : '')),
      axisLine: { lineStyle: axisStyle },
      axisLabel: { color: gridText, fontSize: 9 },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      min: 0,
      splitNumber: 3,
      splitLine: { lineStyle: { color: 'rgba(54, 138, 202, .22)' } },
      axisLabel: { color: gridText, fontSize: 9 },
    },
    series: [
      {
        type: 'bar',
        data: props.screen.hourly.map((value) => Math.round(value)),
        barWidth: 7,
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#4ff4ff' },
            { offset: 0.55, color: '#1bb7ff' },
            { offset: 1, color: '#114cce' },
          ]),
        },
      },
    ],
  })
}

onMounted(() => {
  nextTick(initCharts)
  window.addEventListener('resize', resizeCharts)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', resizeCharts)
  trendChart?.dispose()
  pieChart?.dispose()
  barChart?.dispose()
})

function resizeCharts() {
  trendChart?.resize()
  pieChart?.resize()
  barChart?.resize()
}

watch(
  () => [props.screen, props.currentDate],
  () => nextTick(renderCharts),
  { deep: true },
)
</script>
