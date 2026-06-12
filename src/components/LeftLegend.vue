<template>
  <HudPanel title="警情分类图例说明" class="legend-panel">
    <div class="legend-list">
      <article v-for="item in legendItems" :key="item.name" class="legend-card">
        <div class="legend-card__icon" :style="{ '--accent': item.color }">
          <component :is="item.icon" :size="30" />
        </div>
        <div class="legend-card__copy">
          <h3>{{ item.name }}</h3>
          <p>{{ item.desc }}</p>
        </div>
        <span class="legend-card__swatch" :style="{ backgroundColor: item.color }" />
      </article>
    </div>

    <p class="legend-note">说明：{{ legendDesc }}</p>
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
import { Car, Flame, Grid2X2, HandHeart, Shield, Siren, UsersRound } from 'lucide-vue-next'
import HudPanel from './HudPanel.vue'

defineProps<{
  legendDesc: string
}>()

const legendItems = [
  { name: '治安警情', desc: '治安巡逻、扰乱秩序等', color: '#1677ff', icon: Shield },
  { name: '纠纷警情', desc: '矛盾纠纷、邻里纠纷等', color: '#7c4dff', icon: UsersRound },
  { name: '交通警情', desc: '交通事故、交通违法等', color: '#22d7e8', icon: Car },
  { name: '刑事警情', desc: '刑事案件、违法犯罪等', color: '#ff5a1f', icon: Siren },
  { name: '求助警情', desc: '群众求助、紧急救助等', color: '#73df33', icon: HandHeart },
  { name: '火灾警情', desc: '火灾报警、消防救援等', color: '#ffca2f', icon: Flame },
  { name: '其他警情', desc: '其他类型、综合类警情', color: '#9aa8b6', icon: Grid2X2 },
]
</script>
