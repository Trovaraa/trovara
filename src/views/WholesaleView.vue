<script setup lang="ts">
import SectionHeader from '../components/ui/SectionHeader.vue'
import HarvestCalendar from '../components/ui/HarvestCalendar.vue'
import TestimonialsSection from '../components/ui/TestimonialsSection.vue'
import { testimonials } from '../data/testimonials'
import { buildWhatsAppLink } from '../lib/whatsapp'
import { TELEGRAM_CUSTOMER_BOT, TELEGRAM_ORDER_URL } from '../lib/telegram'

const wholesaleWhatsAppLink = buildWhatsAppLink(
  "Hi Trovara Farm, I'd like to discuss a bulk order for hotels/supermarkets."
)

const harvestWindows = [
  {
    product: 'Palm oil',
    period: 'December 2026',
    status: 'forecast' as const,
    note: 'First harvest forecast; pack formats will be confirmed before supply opens',
  },
  {
    product: 'Pasture-raised chicken',
    period: 'December 2026',
    status: 'forecast' as const,
    note: 'First supply forecast; join the waitlist for updates',
  },
  {
    product: 'Plantain',
    period: 'March 2027',
    status: 'forecast' as const,
    note: 'First commercial harvest forecast',
  },
  {
    product: 'Coconut',
    period: 'June 2027',
    status: 'forecast' as const,
    note: 'First harvest forecast. Flour, oil, milk and chips are planned to follow.',
  },
  {
    product: 'Pasture-raised eggs',
    period: 'Date to be confirmed',
    status: 'waitlist' as const,
    note: 'Join the product waitlist to receive the first availability date',
  },
]

const productLines = [
  {
    title: 'Palm Oil',
    detail: 'Traceable palm oil planned for retail and food-service buyers.',
    points: ['First harvest forecast for December 2026', 'Pack sizes confirmed before supply opens'],
  },
  {
    title: 'Pasture-raised Chicken',
    detail: 'Dressed birds planned for kitchens, hotels, and retail cold chain.',
    points: ['First supply forecast for December 2026', 'Whole birds, with cuts on request'],
  },
  {
    title: 'Fresh Plantain',
    detail: 'Green or ripe plantain graded for kitchens, retail, and processing.',
    points: ['First harvest forecast for March 2027', '15 kg and 25 kg graded cartons'],
  },
  {
    title: 'Plantain Chips & Flour',
    detail: 'Dried chips and milled flour for shops, bakeries and food manufacturers.',
    points: ['Planned after plantain harvest', 'Retail, food-service, and private-label packs'],
  },
  {
    title: 'Coconut',
    detail: 'Mature whole coconuts for retail and processing.',
    points: ['First harvest forecast for June 2027', 'Mesh bags or custom bulk'],
  },
  {
    title: 'Coconut Flour, Oil, Milk & Chips',
    detail: 'Finely milled coconut flour for bakeries, cold-pressed oil for cooking, coconut milk and toasted chips.',
    points: ['Planned after coconut harvest', 'Ask about pack sizes for each product'],
  },
  {
    title: 'Pasture-raised Eggs',
    detail: 'Farm-fresh crates for homes, hospitality, and retail once supply opens.',
    points: ['Waitlist for first availability date', 'Crates of 30, with half-crates on request'],
  },
]
</script>

<template>
  <div>
    <header class="page-intro">
      <h1>Wholesale supply</h1>
      <div>
        <p>
          Planning a menu or stocking a shop? Compare our first harvest forecasts and pack sizes.
          We’ll confirm timing, price and delivery with you before you order.
        </p>
        <RouterLink to="/wholesale/one-pager" class="farm-link mt-3">View the wholesale supply brief</RouterLink>
      </div>
    </header>

    <section class="container-trovara pb-16">
      <h2 class="sr-only">Products and pack sizes</h2>
      <article
        v-for="line in productLines"
        :key="line.title"
        class="grid gap-3 md:grid-cols-[1fr_1fr_1fr] md:gap-10 border-t border-(--tv-border) py-7"
      >
        <h3 class="farm-title text-2xl lg:text-3xl">{{ line.title }}</h3>
        <p class="text-(--tv-note) leading-relaxed">{{ line.detail }}</p>
        <ul class="text-sm space-y-1.5">
          <li v-for="point in line.points" :key="point">{{ point }}</li>
        </ul>
      </article>
    </section>

    <section class="py-16 md:py-20 bg-trovara-light">
      <div class="container-trovara">
        <SectionHeader title="Planning your order" />
        <div class="grid md:grid-cols-2 gap-6 lg:gap-8">
          <div class="border-t border-(--tv-border) pt-5">
            <p class="farm-label mb-2">Delivery Coverage</p>
            <p class="text-trovara-dark font-semibold mb-2">Nationwide across Nigeria</p>
            <p class="text-sm text-gray-600 leading-relaxed">
              We plan nationwide dispatch for hotel kitchens, supermarket depots,
              distributors, and multi-branch buyers once each SKU enters supply. Timing and logistics will be quoted by destination and volume.
            </p>
          </div>
          <div class="border-t border-(--tv-border) pt-5">
            <p class="farm-label mb-2">Harvest Timeline</p>
            <p class="text-trovara-dark font-semibold mb-2">Clear first-harvest forecasts</p>
            <p class="text-sm text-gray-600 leading-relaxed">
              Palm oil and chicken are targeted for December 2026, plantain for March 2027,
              and coconut for June 2027. Dates remain forecasts until harvest readiness is confirmed.
            </p>
          </div>
          <div class="border-t border-(--tv-border) pt-5">
            <p class="farm-label mb-2">Private Label</p>
            <p class="text-trovara-dark font-semibold mb-2">Planned for select lines</p>
            <p class="text-sm text-gray-600 leading-relaxed">
              We plan private-label packaging for qualified partners seeking branded shelf-ready
              plantain flour and chips, plus coconut milk, chips, and oil once processing opens after harvest.
            </p>
          </div>
          <div class="border-t border-(--tv-border) pt-5">
            <p class="farm-label mb-2">Minimum order</p>
            <p class="text-trovara-dark font-semibold mb-2">Contact us for product-specific minimums</p>
            <p class="text-sm text-gray-600 leading-relaxed">
              Minimum order quantities vary by product type, packaging format, and delivery schedule.
              Share your target volumes and we will tailor a practical supply plan.
            </p>
          </div>
        </div>
      </div>
    </section>

    <section class="py-20 md:py-24 bg-white border-t border-gray-100">
      <div class="container-trovara">
        <SectionHeader title="Harvest forecast calendar" />
        <HarvestCalendar :windows="harvestWindows" />
        <p class="text-sm text-(--tv-note) mt-4">
          Dates may change with the harvest. Get in touch before planning a delivery.
        </p>
      </div>
    </section>

    <TestimonialsSection v-if="testimonials.length" context="wholesale" />

    <section class="py-20 bg-trovara-dark text-white">
      <div class="container-trovara max-w-3xl mx-auto text-center">
        <h2 class="text-3xl md:text-5xl font-display font-normal mb-4">Request your bulk quote</h2>
        <p class="text-white/70 text-lg leading-relaxed mb-10">
          Send your expected volume, preferred formats, and delivery frequency.
          Our team will respond with suitable options and timelines.
        </p>
        <div class="flex flex-wrap gap-4 justify-center">
          <RouterLink to="/contact?subject=bulk-order" class="bg-[#fcf8ee] text-[#143b29] rounded-sm font-semibold px-8 py-4">
            Contact Sales Team
          </RouterLink>
          <a
            v-if="TELEGRAM_ORDER_URL"
            :href="TELEGRAM_ORDER_URL"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-2 px-8 py-4 rounded-lg bg-[#229ED9] hover:bg-[#1b8bc0] text-white font-semibold transition-colors text-base"
          >
            Chat on Telegram
            <span class="text-white/80 font-normal text-sm">@{{ TELEGRAM_CUSTOMER_BOT }}</span>
          </a>
          <a
            :href="wholesaleWhatsAppLink"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-2 px-8 py-4 rounded-lg border-2 border-white/30 text-white font-semibold hover:bg-white/10 transition-all duration-200 text-base"
          >
            WhatsApp Bulk Enquiry
          </a>
        </div>
      </div>
    </section>
  </div>
</template>
