<script setup lang="ts">
import { computed } from 'vue'
import { useProductsStore } from '../stores/products'
import StructuredData from '../components/StructuredData.vue'
import ProductCard from '../components/ui/ProductCard.vue'
import { SHOP_ACCOUNT_URL } from '../lib/shop-account'
import { buildCataloguePageSchema } from '../lib/catalogue-schema'

const products = useProductsStore().availableProducts

const catalogueSchema = computed(() => buildCataloguePageSchema(products))
</script>

<template>
  <div class="container-trovara">
    <StructuredData :additional-schema="catalogueSchema" />
    <header class="page-intro">
      <h1>From the farm</h1>
      <p>
        We’re preparing for our first harvests. Dates may change as the crops and birds grow.
        Choose a product to see pack sizes or join its waitlist.
      </p>
    </header>
    <div class="catalogue">
      <ProductCard v-for="(product, index) in products" :key="product.id" :product="product" :eager="index < 2" />
    </div>
    <section class="grid gap-6 py-14 border-t border-(--tv-border) md:py-20 md:grid-cols-2 md:items-center md:gap-16">
      <div>
        <h2 class="farm-title text-4xl">Buying in bulk?</h2>
        <p class="mt-4 leading-7 text-(--tv-note)">
          Tell us what you need and where it’s going. We’ll confirm minimum quantities, pricing and delivery options across Nigeria before you order.
        </p>
      </div>
      <div class="flex flex-wrap gap-x-6 gap-y-3 items-center">
        <RouterLink to="/wholesale/" class="btn-primary">Wholesale information</RouterLink>
        <a :href="SHOP_ACCOUNT_URL" class="farm-link">Customer account</a>
      </div>
    </section>
  </div>
</template>

<style scoped>
.catalogue { display: grid; gap: 2rem; padding-bottom: 4rem; }
@media (min-width: 760px) {
  .catalogue { grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 3.5rem 2.5rem; }
  .catalogue > * { grid-column: span 2; }
  .catalogue > :nth-child(-n+2) { grid-column: span 3; }
}
</style>
