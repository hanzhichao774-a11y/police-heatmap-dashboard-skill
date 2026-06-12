<template>
  <footer class="time-axis">
    <button class="time-axis__arrow" type="button" aria-label="上一段日期" @click="move(-1)">
      <ChevronLeft :size="28" />
    </button>

    <div class="time-axis__content">
      <div class="time-axis__title">
        <CalendarDays :size="18" />
        <span>按天时间轴</span>
      </div>
      <div class="time-axis__selected">5月{{ currentDate }}日（今日）</div>
      <div class="time-axis__track">
        <button
          v-for="day in days"
          :key="day"
          type="button"
          class="time-node"
          :class="{ active: day === currentDate }"
          @click="$emit('update:currentDate', day)"
        >
          <span>{{ day }}日</span>
          <i />
        </button>
      </div>
    </div>

    <button class="time-axis__arrow" type="button" aria-label="下一段日期" @click="move(1)">
      <ChevronRight :size="28" />
    </button>
  </footer>
</template>

<script setup lang="ts">
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-vue-next'

const props = defineProps<{
  currentDate: number
}>()

const emit = defineEmits<{
  'update:currentDate': [date: number]
}>()

const days = Array.from({ length: 31 }, (_, index) => index + 1)

function move(offset: number) {
  const next = Math.min(31, Math.max(1, props.currentDate + offset))
  emit('update:currentDate', next)
}
</script>
