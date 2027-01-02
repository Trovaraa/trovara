<script setup lang="ts">
import { websiteSurvey } from '../lib/survey-opens'
import { useProductsStore } from '../stores/products'
import InfographicFigure from '../components/ui/InfographicFigure.vue'
import { SHOP_ACCOUNT_URL } from '../lib/shop-account'

const products = useProductsStore().availableProducts
</script>

<template>
  <div class="container-trovara">
    <section class="intro">
      <div>
        <h1 class="farm-title">We grow food<br />in <em>Ogun State.</em></h1>
        <p class="mt-6 max-w-md text-lg leading-relaxed text-(--tv-note)">
          Our first plantain, coconut and palm harvests are ahead of us. We plan to raise chickens on pasture for meat and eggs.
        </p>
        <div class="mt-8 flex flex-wrap items-center gap-x-7 gap-y-2">
          <RouterLink to="/products/" class="btn-primary">Our produce</RouterLink>
          <a :href="SHOP_ACCOUNT_URL" class="farm-link">Visit the shop</a>
        </div>
      </div>
      <div class="harvest" aria-hidden="true">
        <img class="fruit" src="/images/products/story-palm.webp" alt="" />
        <img class="plantain" src="/images/products/story-green.webp" fetchpriority="high" alt="" />
        <img class="coconut" src="/images/products/story-open-coconut.webp" alt="" />
        <img class="seed" src="/images/products/story-palm-fruit.webp" alt="" />
        <img class="seed second" src="/images/products/story-palm-fruit.webp" alt="" />
      </div>
    </section>

    <section class="border-t border-(--tv-border) grid gap-8 py-14 md:py-20 lg:grid-cols-[2fr_3fr] lg:gap-20">
      <div>
        <h2 class="farm-title text-4xl sm:text-5xl">First harvests</h2>
        <p class="mt-4 max-w-sm leading-7 text-(--tv-note)">
          These dates are estimates. Choose a product to see how we grow it and join the waitlist for its first delivery.
        </p>
        <RouterLink to="/wholesale/" class="farm-link mt-3">Wholesale enquiries</RouterLink>
      </div>
      <ul class="divide-y divide-(--tv-border)">
        <li v-for="product in products" :key="product.id">
          <RouterLink :to="`/products/${product.id}/`" class="forecast group">
            <h3 class="farm-title text-2xl md:text-3xl group-hover:underline decoration-1 underline-offset-4">{{ product.name }}</h3>
            <span class="text-sm text-(--tv-note)">{{ product.availabilityNote }}</span>
            <span aria-hidden="true" class="text-xl">→</span>
          </RouterLink>
        </li>
      </ul>
    </section>

    <section class="grid items-center gap-8 border-y border-(--tv-border) py-14 md:grid-cols-2 md:gap-16 md:py-20">
      <InfographicFigure
        src="/images/regen/system.webp"
        alt="Plan showing how Trovara will reuse by-products from crops, poultry and processing."
      />
      <div class="max-w-md">
        <h2 class="farm-title text-4xl sm:text-5xl">Back to the soil</h2>
        <p class="mt-5 leading-7 text-(--tv-note)">
          Coconut husks can cover the soil around our trees. Poultry manure can feed the next crop.
          See how we plan to reuse what’s left after harvest across our 24-acre farm.
        </p>
        <div class="mt-5 flex flex-wrap gap-x-6">
          <RouterLink to="/farm/" class="farm-link">See the farm plan</RouterLink>
          <RouterLink to="/moments/" class="farm-link">Farm moments</RouterLink>
        </div>
      </div>
    </section>

    <section class="grid gap-8 py-14 md:grid-cols-2 md:gap-16 md:py-20">
      <div>
        <h2 class="farm-title text-4xl">For other farmers</h2>
        <p class="mt-4 max-w-md leading-7 text-(--tv-note)">
          Keep track of fieldwork and stock with Trovara OS, or talk with our team about planning your own farm.
        </p>
        <div class="mt-3 flex flex-wrap gap-x-6">
          <RouterLink to="/farm-os/" class="farm-link">Trovara OS</RouterLink>
          <RouterLink to="/farm-advisory/" class="farm-link">Farm advisory</RouterLink>
        </div>
      </div>
      <div>
        <h2 class="farm-title text-4xl">What do you cook at home?</h2>
        <p class="mt-4 max-w-md leading-7 text-(--tv-note)">
          Tell us what you buy and how often. Your answers help us decide which crops and pack sizes to offer.
        </p>
        <RouterLink :to="websiteSurvey" class="farm-link mt-3">Take the 3-minute food survey</RouterLink>
      </div>
    </section>
  </div>
</template>

<style scoped>
.intro {
  display: grid;
  align-items: center;
  grid-template-columns: 1fr 1.08fr;
  gap: 1rem;
  padding: clamp(8rem, 11vw, 11rem) 0 clamp(4rem, 7vw, 7rem);
}
h1 { font-size: clamp(3.75rem, 6.7vw, 6.2rem); line-height: 1; letter-spacing: -.055em; }
h1 em { color: var(--tv-leaf); white-space: nowrap; }
.harvest { position: relative; aspect-ratio: 1.29; isolation: isolate; }
.harvest::before {
  content: '';
  position: absolute;
  inset: 78% -2% -2% 2%;
  background: radial-gradient(ellipse, #3921034a, transparent 68%);
}
.harvest img { position: absolute; filter: drop-shadow(0 10px 6px #24150824); }
.fruit { width: 52%; top: 0; right: 6%; transform: rotate(-14deg); }
.plantain { width: 65%; bottom: 10%; left: 0; transform: rotate(4deg); }
.coconut { width: 44%; right: 1%; bottom: 3%; transform: rotate(16deg); }
.seed { width: 7%; bottom: 0; left: 48%; transform: rotate(38deg); }
.seed.second { width: 6.5%; left: 39%; bottom: 2%; transform: rotate(-78deg); }
.forecast { display: grid; align-items: center; grid-template-columns: 1fr auto; gap: .3rem 1rem; padding: 1.15rem 0; }
.forecast span:last-child { grid-column: 2; grid-row: 1 / 3; }
@media (min-width: 640px) {
  .forecast { grid-template-columns: 1fr auto auto; }
  .forecast span:last-child { grid-column: auto; grid-row: auto; }
}
@media (max-width: 900px) {
  .intro { grid-template-columns: 1fr; gap: 2.5rem; padding: 7.5rem 0 3rem; }
  .harvest { width: min(100%, 30rem); margin: auto; }
  h1 { font-size: clamp(2.85rem, 13vw, 5rem); }
}
</style>
