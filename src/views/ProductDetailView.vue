<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import StructuredData from '../components/StructuredData.vue'
import SpecSheet from '../components/ui/SpecSheet.vue'
import OrderTiers from '../components/ui/OrderTiers.vue'
import ProductWaitlist from '../components/ui/ProductWaitlist.vue'
import ProductStory from '../components/products/ProductStory.vue'
import { isStory, stories } from '../components/products/stories'
import { applyPageMeta } from '../composables/usePageMeta'
import { productColorClasses } from '../lib/productColors'
import { buildWhatsAppLink, PRODUCT_MESSAGES } from '../lib/whatsapp'
import { TELEGRAM_CTA_CLASS, TELEGRAM_CUSTOMER_BOT, TELEGRAM_ORDER_URL } from '../lib/telegram'
import { useProductsStore } from '../stores/products'
import { buildProductInformationSchema } from '../lib/catalogue-schema'

const route = useRoute()
const router = useRouter()
const store = useProductsStore()

const slug = computed(() => String(route.params.slug ?? ''))
const product = computed(() => store.getProductById(slug.value))
const story = computed(() => {
  const id = product.value?.id
  return isStory(id) ? id : undefined
})

const formats = computed(() => {
  if (story.value === 'coconut') return stories.coconut.options
  if (story.value === 'plantain') return [
    { name: 'Chips', image: 'slice', body: 'We plan to dry thin slices of green plantain for snack packs and food service.' },
    { name: 'Flour', image: 'flour', body: 'We’ll mill dried green plantain for amala, porridge and baking, with packs for home cooks and larger orders for bakeries.' },
  ]
  return []
})

const productMessage = computed(() => {
  if (!product.value) return ''
  return PRODUCT_MESSAGES[product.value.id as keyof typeof PRODUCT_MESSAGES] ?? ''
})

const whatsappLink = computed(() => {
  if (!productMessage.value) return ''
  return buildWhatsAppLink(productMessage.value)
})

const productSchema = computed(() => buildProductInformationSchema(product.value))

watch(
  product,
  (p) => {
    if (!p || !p.available || p.id === 'coming-soon') {
      router.replace({ name: 'products' })
      return
    }

    applyPageMeta(route, {
      title: `${p.name} - Trovara Farm`,
      description: p.description,
      canonicalPath: `/products/${p.id}`,
    })
  },
  { immediate: true },
)
</script>

<template>
  <div v-if="product && product.available && product.id !== 'coming-soon'">
    <StructuredData :additional-schema="productSchema" />
    <ProductStory v-if="story" :product="story" :waitlist="product.waitlist" />
    <header v-else class="container-trovara pt-28 pb-12 md:pt-36 grid items-center gap-8 md:grid-cols-2 md:gap-16">
      <div>
        <RouterLink to="/products/" class="farm-link mb-6">All products</RouterLink>
        <h1 class="farm-title text-4xl sm:text-5xl lg:text-7xl">{{ product.name }}</h1>
        <p class="mt-5 text-lg text-(--tv-note)">{{ product.tagline }}</p>
      </div>
      <img v-if="product.image" :src="product.image" :alt="product.imageAlt ?? product.name" class="w-full aspect-3/2 object-cover" />
    </header>

    <section id="product-details" class="scroll-mt-20 border-t border-(--tv-border) py-14 md:py-20">
      <div class="container-trovara grid lg:grid-cols-2 gap-12 lg:gap-20 items-start">
        <div>
          <p v-if="product.availabilityNote" class="mb-4 text-sm text-(--tv-leaf)">{{ product.availabilityNote }}</p>
          <h2 class="farm-title text-4xl md:text-5xl mb-5">About our {{ product.name.toLowerCase() }}</h2>
          <p class="text-(--tv-note) leading-7 mb-6">{{ product.description }}</p>
          <ul class="farm-notes mb-7" aria-label="Product notes">
            <li v-for="benefit in product.benefits" :key="benefit">{{ benefit }}</li>
          </ul>

          <div class="flex flex-wrap gap-x-6 gap-y-3">
            <a v-if="product.waitlist" href="#waitlist" class="btn-primary">
              Join the waitlist
            </a>
            <RouterLink v-else to="/contact" class="btn-primary">
              Enquire About {{ product.name }}
            </RouterLink>
            <a
              v-if="!product.waitlist && TELEGRAM_ORDER_URL"
              :href="TELEGRAM_ORDER_URL"
              target="_blank"
              rel="noopener noreferrer"
              :class="TELEGRAM_CTA_CLASS"
            >
              Order on Telegram
            </a>
            <a
              v-if="!product.waitlist && whatsappLink"
              :href="whatsappLink"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#25D366] hover:bg-[#1ebe57] text-white font-semibold text-sm transition-colors"
            >
              WhatsApp Enquiry
            </a>
            <RouterLink
              v-if="product.id === 'plantain' || product.id === 'coconut'"
              to="/wholesale"
              class="farm-link"
            >
              Wholesale orders
            </RouterLink>
          </div>
        </div>

        <SpecSheet v-if="product.specs?.length" :specs="product.specs" title="Pack sizes and supply" />
      </div>
    </section>

    <section v-if="product.waitlist" id="waitlist" class="scroll-mt-16 py-14 md:py-20 bg-[#143b29]">
      <div class="container-trovara">
        <ProductWaitlist
          :product-id="product.id"
          :product-name="product.name"
          :availability-note="product.availabilityNote"
        />
      </div>
    </section>

    <section v-if="product.id === 'eggs'" class="container-trovara grid md:grid-cols-2 gap-9 md:gap-16 items-center py-16">
      <img src="/images/products/pasture-raised-chicken.jpg" alt="Chickens foraging on pasture" class="w-full" loading="lazy" />
      <div class="max-w-lg">
        <h2 class="farm-title text-4xl md:text-5xl">A morning with the hens</h2>
        <p class="mt-5 text-(--tv-note) leading-7">
          At dawn we collect the eggs by hand. We grade them and mark each crate with the collection date.
          Out in the paddocks, the hens forage on fresh grass. We rotate their pasture to give the grass time to recover.
        </p>
        <RouterLink to="/farm/" class="mt-4 farm-link">How we farm</RouterLink>
      </div>
    </section>

    <!-- Order & Subscribe (all products with tiers) -->
    <section v-if="product.orderTiers?.length && !product.waitlist" class="py-20 md:py-24 bg-white border-t border-gray-100">
      <div class="container-trovara">
        <p class="section-subheading mb-3" :class="productColorClasses(product.id).text">Order &amp; Subscribe</p>
        <h2 class="text-3xl md:text-4xl font-black text-trovara-dark mb-3">
          Get your {{ product.name.toLowerCase() }}, your way.
        </h2>
        <p class="text-gray-500 leading-relaxed max-w-2xl mb-10">
          Order a one-time delivery, or set up a recurring supply and never run out.
          <template v-if="TELEGRAM_CUSTOMER_BOT">
            Place orders on Telegram (@{{ TELEGRAM_CUSTOMER_BOT }}), or message us on WhatsApp for a personal quote.
          </template>
          <template v-else>
            Message us on WhatsApp for a personal quote.
          </template>
        </p>
        <OrderTiers
          :tiers="product.orderTiers"
          :product-name="product.name"
          :product-id="product.id"
        />
      </div>
    </section>

    <!-- Eggs: FAQ -->
    <section v-if="product.id === 'eggs'" class="py-14 border-t border-(--tv-border)">
      <div class="container-trovara max-w-3xl">
        <h2 class="farm-title text-4xl mb-8">Questions about our eggs</h2>
        <div class="space-y-4">
          <div
            v-for="item in [
              { q: 'What does “pasture-raised” actually mean?', a: 'The hens spend their days outdoors on open grass paddocks. We regularly move them to fresh pasture.' },
              { q: 'Can I order eggs now?', a: 'Not yet. Join the waitlist and we will contact you when the first crates are available. No order or payment is taken today.' },
              { q: 'Where will you deliver?', a: 'We plan nationwide delivery across Nigeria once egg supply opens. Timing and logistics will be confirmed by destination, order size, and product handling needs.' },
              { q: 'What happens after I join?', a: 'We will use the contact you provide to share the first availability date and buying details when supply opens.' },
            ]"
            :key="item.q"
            class="border-t border-(--tv-border) pt-5 pb-2"
          >
            <h3 class="font-semibold mb-2">{{ item.q }}</h3>
            <p class="text-(--tv-note) text-sm leading-relaxed">{{ item.a }}</p>
          </div>
        </div>
      </div>
    </section>

    <section v-if="formats.length" class="container-trovara py-16 md:py-20">
      <p class="farm-label">Planned after harvest</p>
      <h2 class="farm-title text-4xl sm:text-5xl mt-4">What we’ll make with {{ product.name.toLowerCase() }}</h2>
      <div class="grid md:grid-cols-2 gap-x-12 gap-y-8 mt-10">
        <article v-for="format in formats" :key="format.image"
          class="grid grid-cols-[28%_1fr] items-center gap-5 pt-6 border-t border-(--tv-border)">
          <img :src="`/images/products/story-${format.image}.webp`" class="w-full aspect-square object-contain" loading="lazy" alt="" />
          <div>
            <h3 class="farm-title text-2xl sm:text-3xl">{{ product.name }} {{ format.name.toLowerCase() }}</h3>
            <p class="mt-3 leading-relaxed text-(--tv-note)">{{ format.body }}</p>
          </div>
        </article>
      </div>
      <div class="flex flex-wrap gap-x-7 mt-10">
        <RouterLink to="/contact?subject=waitlist" class="farm-link">Ask about {{ product.name.toLowerCase() }} products</RouterLink>
        <RouterLink to="/wholesale/" class="farm-link">Wholesale forecasts</RouterLink>
      </div>
    </section>
  </div>
</template>
