<script setup lang="ts">
import { computed } from 'vue'
import { buildWhatsAppLink, PRODUCT_MESSAGES } from '../../lib/whatsapp'
import type { Product } from '../../types'
import ProduceImage from '../products/ProduceImage.vue'

const props = defineProps<{ product: Product; eager?: boolean }>()
const sku = computed(() => props.product.specs?.find(row => row.label.includes('SKU'))?.value.split('·')[0]?.trim())
const whatsappLink = computed(() => {
  const message = PRODUCT_MESSAGES[props.product.id as keyof typeof PRODUCT_MESSAGES]
  return message ? buildWhatsAppLink(message) : ''
})
</script>

<template>
  <article class="group relative flex flex-col border-t border-(--tv-border)">
    <ProduceImage :id="product.id" :eager="eager" class="w-4/5 max-w-108 mx-auto my-9 motion-safe:transition-transform motion-safe:group-hover:scale-105 duration-500" />
    <h2 class="farm-title text-3xl lg:text-4xl">
      <RouterLink v-if="product.available" :to="`/products/${product.id}/`" class="after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:outline-offset-4">
        {{ product.name }}
      </RouterLink>
      <template v-else>{{ product.name }}</template>
    </h2>
    <p class="mt-3 mb-5 text-(--tv-note) leading-relaxed">{{ product.tagline }}</p>
    <p class="mt-auto text-sm">{{ product.availabilityNote }}</p>
    <p v-if="sku" class="mt-1 text-xs text-(--tv-note)">First SKU &nbsp; {{ sku }}</p>
    <span v-if="product.available" class="farm-link mt-2 group-hover:decoration-current" aria-hidden="true">
      {{ product.waitlist ? 'Details and waitlist' : 'Product details' }}
    </span>
    <a v-if="product.available && !product.waitlist && whatsappLink" class="farm-link relative self-start"
      :href="whatsappLink" target="_blank" rel="noopener noreferrer">WhatsApp enquiry</a>
  </article>
</template>
