<template>
  <header class="header-bar">
    <div class="header-wing header-wing--left">
      <Clock3 :size="18" />
      <span>2025-05-{{ paddedDate }}</span>
      <span>10:30:45</span>
      <i />
      <span>星期五</span>
    </div>

    <div class="header-title">
      <h1>{{ screen.title }}</h1>
      <p>{{ screen.subtitle }}</p>
    </div>

    <div class="header-wing header-wing--right">
      <CloudSun :size="18" />
      <span>18~26℃</span>
      <span>多云转晴</span>
      <span>东北风 2级</span>
      <span>空气优 32</span>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Clock3, CloudSun } from 'lucide-vue-next'
import type { DashboardScreen } from '../types/dashboard'

const props = defineProps<{
  screen: DashboardScreen
  currentDate: number
}>()

const paddedDate = computed(() => String(props.currentDate).padStart(2, '0'))
</script>
