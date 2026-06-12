<template>
  <nav class="breadcrumb-nav" aria-label="地图层级导航">
    <button
      v-for="(item, index) in breadcrumb"
      :key="item.adcode"
      type="button"
      class="breadcrumb-nav__item"
      :class="{ active: index === breadcrumb.length - 1 }"
      @click="$emit('select', item.adcode)"
    >
      {{ item.name }}
    </button>
  </nav>
</template>

<script setup lang="ts">
import type { BreadcrumbItem } from '../types/dashboard'

defineProps<{
  breadcrumb: BreadcrumbItem[]
}>()

defineEmits<{
  select: [adcode: string]
}>()
</script>
