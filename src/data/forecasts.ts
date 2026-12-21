import type { Product } from '../types'

type ProductId = Exclude<Product['category'], 'coming-soon'>

function forecast(label: 'First harvest' | 'First supply', period: string) {
  return {
    period,
    note: `${label} forecast for ${period}`,
    spec: { label, value: `${period} (forecast)` },
    print: `${label} · ${period}`,
  }
}

const firstSupply = 'March 2027'

export const forecasts = {
  plantain: forecast('First harvest', firstSupply),
  'palm-oil': forecast('First harvest', firstSupply),
  poultry: forecast('First supply', firstSupply),
  eggs: forecast('First supply', firstSupply),
  coconut: forecast('First harvest', 'June 2028'),
} satisfies Record<ProductId, ReturnType<typeof forecast>>

export const supplySummary = `We expect our first plantain, palm oil, chicken and eggs in ${firstSupply}. Our first coconut harvest is forecast for ${forecasts.coconut.period}.`
