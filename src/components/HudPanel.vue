<template>
  <section class="hud-panel" :class="variant">
    <header v-if="title || $slots.header" class="hud-panel__header">
      <slot name="header">
        <h2>{{ title }}</h2>
      </slot>
    </header>
    <div class="hud-panel__body">
      <slot />
    </div>
  </section>
</template>

<script setup lang="ts">
defineProps<{
  title?: string
  variant?: 'compact' | 'map' | 'plain'
}>()
</script>
