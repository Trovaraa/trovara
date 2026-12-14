<script setup lang="ts">
import { ref } from 'vue'
import { buildWhatsAppLink } from '../lib/whatsapp'

interface FaqItem {
  q: string
  a: string
}

interface FaqGroup {
  category: string
  items: FaqItem[]
}

const faqs: FaqGroup[] = [
  {
    category: 'Products & Quality',
    items: [
      {
        q: 'Are your products organic?',
        a: 'All Trovara Farm produce is grown without synthetic pesticides, artificial ripening agents, or chemical fertilizers. We follow organic-aligned practices and are actively working toward formal organic certification.',
      },
      {
        q: 'When will products be available?',
        a: 'First supply is forecast for palm oil and chicken in December 2026, plantain in March 2027, and coconut in June 2027. Eggs remain on a waitlist until their first date is confirmed. Join each product waitlist for updates.',
      },
      {
        q: 'What plantain varieties do you grow?',
        a: 'We cultivate multiple plantain varieties suited for different uses - including cooking plantains harvested green for savory dishes, and sweeter ripe plantains for fried and dessert applications. Plantain chips and flour are planned from fully mature fruit after harvest.',
      },
      {
        q: 'Do you offer plantain chips and flour in retail packaging?',
        a: 'Both are planned after our first plantain harvest. Join the plantain waitlist and tell us which packs you want - we will share sizes and pricing when processing begins.',
      },
    ],
  },
  {
    category: 'Orders & Pricing',
    items: [
      {
        q: 'What is your minimum order quantity (MOQ)?',
        a: 'Wholesale minimums will vary by product, pack format, destination, and delivery frequency once supply opens. Share your target volume and we will confirm the practical MOQ with your supply plan.',
      },
      {
        q: 'How do I get a price quote?',
        a: 'Use the contact form, WhatsApp, or email us at hello@trovara.farm with the product, quantity, and delivery location. We typically respond within one business day. Quotes for harvest-window products are indicative until first supply opens.',
      },
      {
        q: 'Do you accept large bulk and export orders?',
        a: 'Yes. We are building for distributors, retailers, food manufacturers, and export buyers. Documentation, packaging, and logistics support will be confirmed as each product enters supply.',
      },
      {
        q: 'What payment methods do you accept?',
        a: 'Once supply opens, local orders will typically use bank transfer, mobile money, and corporate cheques. Export orders will use bank wire, letter of credit (L/C), or other agreed terms. Exact payment methods are confirmed during quoting for each harvest window. For invoice or payment questions, email finance@trovara.farm.',
      },
    ],
  },
  {
    category: 'Shipping & Logistics',
    items: [
      {
        q: 'Where do you deliver?',
        a: 'We plan nationwide delivery across Nigeria once product supply opens. International export routes will be coordinated with logistics partners as volumes grow.',
      },
      {
        q: 'How long does shipping take?',
        a: 'Once a product enters supply, local deliveries are expected within about 1-3 business days and national shipping about 3-7 days. Export timing depends on destination and mode - often 1-6 weeks.',
      },
      {
        q: 'Do you handle export documentation?',
        a: 'Yes. When export orders open, we plan to provide phytosanitary certificates, certificates of origin, packing lists, and commercial invoices, and can coordinate with your freight forwarder.',
      },
      {
        q: 'What if my shipment arrives damaged?',
        a: 'When shipping starts, we will inspect every shipment before dispatch. If damage occurs in transit, contact us within 48 hours of receipt with photos, and we will work with you on replacement or credit.',
      },
    ],
  },
  {
    category: 'Farm Services',
    items: [
      {
        q: 'Can you help me start my own farm?',
        a: 'Yes. Our Farm Advisory Services cover farm setup, soil health, crop planning, irrigation design, training, post-harvest systems, and market linkage. They are presented separately from Trovara Farm OS on our Services page.',
      },
      {
        q: 'What is Trovara Farm OS?',
        a: 'Farm OS stands for Operations System: the software we use to run Trovara Farm. It covers daily tasks, field teams, inventory, records, and channel bots. We offer it as a service so other farms can run with the same clarity.',
      },
      {
        q: 'How much do your farm services cost?',
        a: 'We don\'t publish fixed prices because every farm is different. The initial consultation is free. After understanding your situation, we provide a clear, written quote with no hidden fees.',
      },
      {
        q: 'Do you offer training for farm workers?',
        a: 'Yes. We provide hands-on, on-site training covering crop production, pasture-raised poultry management, record-keeping, and farm business management. Group and individual sessions are available.',
      },
      {
        q: 'Will you visit my farm?',
        a: 'Yes. On-site assessment is part of how we work. For sites outside our standard service region, additional travel costs may apply - discussed transparently before any commitment.',
      },
    ],
  },
  {
    category: 'Visiting & Partnerships',
    items: [
      {
        q: 'Can I visit Trovara Farm?',
        a: 'Yes, we welcome buyers, distributors, and serious partners for scheduled farm visits. Please contact us in advance to coordinate a tour.',
      },
      {
        q: 'Are you open to becoming a private-label supplier?',
        a: 'Yes. We support white-label and private-label arrangements for compatible buyers, particularly for plantain flour, chips, and other suitable processed lines once supply is ready.',
      },
      {
        q: 'How can I become a Trovara distributor?',
        a: 'Reach out via our contact form selecting "Distribution Partnership" as the subject. We\'ll schedule an introductory call to understand your market, scale, and goals.',
      },
      {
        q: 'Do you partner with smaller farmers as outgrowers?',
        a: 'Yes - building a network of partner farmers is part of our long-term strategy. If you are a smaller farmer interested in growing for Trovara under our standards, please get in touch.',
      },
    ],
  },
]

const openItems = ref<Set<string>>(new Set())
const faqWhatsAppLink = buildWhatsAppLink("Hi Trovara Farm, I have a question and would like support from your team.")

function toggle(key: string) {
  if (openItems.value.has(key)) {
    openItems.value.delete(key)
  } else {
    openItems.value.add(key)
  }
}

function itemKey(category: string, i: number) {
  return `${category}-${i}`
}
</script>

<template>
  <div>

    <header class="page-intro">
      <h1>Common questions</h1>
      <p>Read about our farm, products and deliveries. If we’ve missed your question, get in touch and we’ll reply within one business day.</p>
    </header>

    <section class="pb-16">
      <div class="container-trovara max-w-4xl">
        <div v-for="group in faqs" :key="group.category" class="mb-12 last:mb-0">
          <div class="flex items-center gap-3 mb-6">
            <h2 class="farm-title text-3xl md:text-4xl">{{ group.category }}</h2>
          </div>

          <div class="space-y-3">
            <div
              v-for="(item, i) in group.items"
              :key="itemKey(group.category, i)"
              class="border-t border-(--tv-border)"
            >
              <button
                @click="toggle(itemKey(group.category, i))"
                class="w-full py-4 flex items-center justify-between gap-4 text-left hover:bg-trovara-light/50 transition-colors"
                :aria-expanded="openItems.has(itemKey(group.category, i))"
              >
                <span class="font-bold text-trovara-dark">{{ item.q }}</span>
                <span
                  class="flex-shrink-0 w-8 h-8 text-trovara-green flex items-center justify-center transition-transform duration-200"
                  :class="openItems.has(itemKey(group.category, i)) ? 'rotate-45' : ''"
                >
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4"/>
                  </svg>
                </span>
              </button>

              <Transition
                enter-active-class="transition duration-200 ease-out"
                enter-from-class="opacity-0 -translate-y-1"
                enter-to-class="opacity-100 translate-y-0"
                leave-active-class="transition duration-150 ease-in"
                leave-from-class="opacity-100"
                leave-to-class="opacity-0"
              >
                <div
                  v-if="openItems.has(itemKey(group.category, i))"
                  class="pb-5 pt-1"
                >
                  <p class="text-gray-600 leading-relaxed">{{ item.a }}</p>
                </div>
              </Transition>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="py-20 bg-[#143b29] text-white text-center">
      <div class="container-trovara max-w-2xl mx-auto">
        <h2 class="text-3xl md:text-4xl font-display font-normal mb-4">
          Still have questions?
        </h2>
        <p class="text-white/60 text-lg mb-10 leading-relaxed">
          Our team is happy to answer anything else. Reach out via our contact form
          or send us a quick message on WhatsApp.
        </p>
        <div class="flex flex-wrap gap-4 justify-center">
          <RouterLink to="/contact" class="rounded-sm bg-[#fcf8ee] text-[#143b29] font-semibold px-8 py-4">
            Contact Us
          </RouterLink>
          <a
            :href="faqWhatsAppLink"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-2 px-8 py-4 rounded-sm border border-white/60 text-white font-semibold hover:bg-white/10 transition-all duration-200 text-base"
          >
            Chat on WhatsApp
          </a>
        </div>
      </div>
    </section>

  </div>
</template>
