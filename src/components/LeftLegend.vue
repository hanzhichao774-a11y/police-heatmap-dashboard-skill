<template>
  <HudPanel title="警情分类筛选" class="legend-panel">
    <div class="legend-list">
      <article
        class="filter-card"
        :class="{ active: activeCategory === null }"
        role="button"
        tabindex="0"
        @click="$emit('select-category', null)"
        @keydown.enter.prevent="$emit('select-category', null)"
        @keydown.space.prevent="$emit('select-category', null)"
      >
        <div class="filter-card__icon" :style="{ '--accent': '#2aa9ff' }">
          <LayoutGrid :size="26" />
        </div>
        <h3>全部警情</h3>
        <span class="filter-card__count">{{ formatNumber(total) }}</span>
        <Check v-if="activeCategory === null" class="filter-card__check" :size="16" />
      </article>

      <article
        v-for="item in items"
        :key="item.name"
        class="filter-card"
        :class="{ active: activeCategory === item.name }"
        :style="{ '--accent': item.color }"
        role="button"
        tabindex="0"
        @click="$emit('select-category', item.name)"
        @keydown.enter.prevent="$emit('select-category', item.name)"
        @keydown.space.prevent="$emit('select-category', item.name)"
      >
        <div class="filter-card__icon">
          <component :is="item.icon" :size="26" />
        </div>
        <h3>{{ item.name }}</h3>
        <span class="filter-card__count">{{ formatNumber(item.value) }}</span>
        <Check v-if="activeCategory === item.name" class="filter-card__check" :size="16" />
      </article>
    </div>

    <div class="density">
      <h3>核密度图例（警情密度）</h3>
      <div class="density__bar" />
      <div class="density__labels">
        <span>低</span>
        <span>高</span>
      </div>
    </div>
  </HudPanel>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Car, Check, Flame, Grid2X2, HandHeart, LayoutGrid, Shield, Siren, UsersRound } from 'lucide-vue-next'
import HudPanel from './HudPanel.vue'
import type { CategoryItem } from '../types/dashboard'
import { formatNumber } from '../utils/format'

const props = defineProps<{
  categories: CategoryItem[]
  total: number
  activeCategory: string | null
}>()

defineEmits<{
  'select-category': [name: string | null]
}>()

// 分类名由真实数据驱动，图标用「关键词→图标」弱映射，命中不到给默认网格图标。
const iconRules: Array<{ icon: typeof Shield; keywords: string[] }> = [
  { icon: Shield, keywords: ['治安', '扰序', '滋事', '噪音', '醉酒'] },
  { icon: UsersRound, keywords: ['纠纷', '矛盾', '邻里'] },
  { icon: Car, keywords: ['交通', '事故', '车'] },
  { icon: Siren, keywords: ['刑事', '诈骗', '盗窃', '抢劫', '伤害', '犯罪'] },
  { icon: HandHeart, keywords: ['求助', '救助', '走失'] },
  { icon: Flame, keywords: ['火灾', '火情', '消防'] },
]

function iconForCategory(name: string): typeof Shield {
  return iconRules.find((rule) => rule.keywords.some((kw) => name.includes(kw)))?.icon ?? Grid2X2
}

// 以 screen.categories 为准（含当日数量/颜色），补上图标。
const items = computed(() =>
  props.categories.map((item) => ({
    ...item,
    icon: iconForCategory(item.name),
  })),
)
</script>
