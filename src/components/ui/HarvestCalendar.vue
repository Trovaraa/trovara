<script setup lang="ts">
export interface HarvestWindow {
  product: string
  period: string
  status: 'available' | 'forecast' | 'planting' | 'waitlist'
  note?: string
}

defineProps<{
  windows: HarvestWindow[]
}>()

const statusLabels: Record<HarvestWindow['status'], string> = {
  available: 'Available',
  forecast: 'Forecast',
  planting: 'Planting',
  waitlist: 'Waitlist',
}
</script>

<template>
  <div class="overflow-x-auto border-y border-(--tv-border)">
    <table class="w-full text-left text-sm">
      <thead>
        <tr class="border-b border-gray-100 bg-trovara-cream/60">
          <th class="px-1 sm:px-5 py-4 font-bold text-trovara-dark">Product</th>
          <th class="px-1 sm:px-5 py-4 font-bold text-trovara-dark">Supply window</th>
          <th class="px-1 sm:px-5 py-4 font-bold text-trovara-dark">Status</th>
          <th class="px-1 sm:px-5 py-4 font-bold text-trovara-dark hidden md:table-cell">Notes</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="row in windows"
          :key="`${row.product}-${row.period}`"
          class="border-b border-(--tv-border) last:border-0"
        >
          <td class="px-1 sm:px-5 py-4 font-semibold text-trovara-dark">{{ row.product }}</td>
          <td class="px-1 sm:px-5 py-4 text-gray-600">{{ row.period }}</td>
          <td class="px-1 sm:px-5 py-4">
            {{ statusLabels[row.status] }}
          </td>
          <td class="px-1 sm:px-5 py-4 text-gray-500 hidden md:table-cell">{{ row.note ?? '-' }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
