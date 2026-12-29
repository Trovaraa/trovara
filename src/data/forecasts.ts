import { computed, shallowRef } from 'vue'
import type { Product } from '../types'

type ProductId = Exclude<Product['category'], 'coming-soon'>
const names = { plantain: 'plantain', 'palm-oil': 'palm oil', poultry: 'chicken', eggs: 'eggs', coconut: 'coconut' }
const ids = Object.keys(names) as ProductId[]
const months = shallowRef<Partial<Record<ProductId, string>>>({})
const displayMonth = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
let latestRequest = 0

export async function refreshAvailability() {
  const request = ++latestRequest
  const next: Partial<Record<ProductId, string>> = {}
  try {
    const response = await fetch('/availability-api', { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(6000) })
    if (!response.ok) throw new Error('Availability unavailable')
    const data = (await response.json()).availabilityMonths
    for (const id of ids) {
      const month = data?.[id]
      if (typeof month === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(month)) next[id] = month
    }
  } catch {
    // A withdrawn month must not reappear from a previous build or a failed request.
  }
  if (request === latestRequest) months.value = next
}

function forecast(id: ProductId) {
  const period = computed(() => {
    const month = months.value[id]
    return month ? displayMonth.format(new Date(month + '-01T00:00:00Z')) : ''
  })
  return {
    get period() { return period.value || 'Date to be confirmed' },
    get note() { return period.value ? 'Expected ' + period.value : 'Date to be confirmed' },
    get status() { return period.value ? 'forecast' as const : 'waitlist' as const },
    get print() { return this.note },
  }
}

export const forecasts = {
  plantain: forecast('plantain'),
  'palm-oil': forecast('palm-oil'),
  poultry: forecast('poultry'),
  eggs: forecast('eggs'),
  coconut: forecast('coconut'),
}

export const supplySummary = computed(() => {
  const groups = new Map<string, string[]>()
  for (const id of ids) {
    const month = months.value[id]
    if (month) groups.set(month, [...(groups.get(month) ?? []), names[id]])
  }
  if (!groups.size) return 'We’ll share expected supply dates here as we confirm them.'
  const list = (items: string[]) => items.length === 1 ? items[0] : items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1]
  return [...groups.keys()].sort().map(month =>
    'We expect ' + list(groups.get(month)!) + ' in ' + displayMonth.format(new Date(month + '-01T00:00:00Z')) + '.'
  ).join(' ')
})
