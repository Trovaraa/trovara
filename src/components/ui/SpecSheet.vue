<script setup lang="ts">
import type { ProductSpecRow } from '../../types'

defineProps<{
  specs: ProductSpecRow[]
  title?: string
}>()
</script>

<template>
  <div>
    <h2 v-if="title" class="farm-title text-3xl mb-5">{{ title }}</h2>
    <dl class="border-y border-(--tv-border) divide-y divide-(--tv-border)">
      <div
        v-for="row in specs"
        :key="row.label"
        class="grid grid-cols-1 sm:grid-cols-[9rem_1fr] gap-1 sm:gap-4 py-3.5"
      >
        <dt class="text-sm font-semibold">{{ row.label }}</dt>
        <dd class="text-sm leading-6 text-(--tv-note) wrap-anywhere">{{ row.value }}</dd>
      </div>
    </dl>
  </div>
</template>
