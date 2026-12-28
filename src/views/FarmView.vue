<script setup lang="ts">
import SectionHeader from '../components/ui/SectionHeader.vue'
import InfographicFigure from '../components/ui/InfographicFigure.vue'
import ProduceImage from '../components/products/ProduceImage.vue'
import { forecasts } from '../data/forecasts'

const operations = [
  {
    id: 'coconut',
    link: 'Inside a coconut',
    title: 'Coconut Plantation',
    desc: `Our coconut trees grow in well-draining tropical soil. We grow other crops between the palms and add organic matter to the soil. We expect to pick the first mature coconuts in ${forecasts.coconut.period}.`,
  },
  {
    id: 'plantain',
    link: 'Green or ripe plantain?',
    title: 'Plantain Plantation',
    desc: `We’ll cut some bunches while they’re green for cooking and milling. Others will ripen for dodo. We expect our first plantain harvest in ${forecasts.plantain.period}.`,
  },
  {
    id: 'palm-oil',
    link: 'From palm fruit to oil',
    title: 'Oil Palm',
    desc: `We’ll press the fruit into red palm oil for homes and commercial kitchens. We plan to trace each batch back to its harvest, starting with the first crop forecast for ${forecasts['palm-oil'].period}.`,
  },
  {
    id: 'poultry',
    link: 'See the chickens',
    title: 'Pasture-raised Poultry',
    desc: `We’ll move the birds between grass paddocks and provide grain and clean water. We expect our first dressed chickens and crates of eggs in ${forecasts.poultry.period}.`,
  },
]

const practices = [
  { title: 'Reusing by-products', desc: 'We use coconut husks as mulch and turn poultry manure into fertiliser.' },
  { title: 'Smart Water Use', desc: 'Rainfall guides how much extra water the crops need.' },
  { title: 'Soil Health First', desc: 'We add organic matter to the soil and let the pasture recover between grazing periods.' },
  { title: 'Community Farming', desc: 'We hire locally and share the skills needed to grow crops and care for poultry.' },
]
</script>

<template>
  <div>

    <header class="page-intro container-trovara">
      <h1>How we farm <span class="inline-block">in Ogun State</span></h1>
      <p>
        We grow three crops and plan to raise poultry. We’ll move hens between paddocks to let the grass recover
        and use coconut husks as mulch after harvest.
      </p>
    </header>

    <section class="pb-16">
      <div class="container-trovara">
        <h2 class="sr-only">Crops and poultry</h2>
        <div>
          <div
            v-for="(op, i) in operations"
            :key="op.title"
            :class="[
              'grid md:grid-cols-2 gap-8 lg:gap-16 items-center border-t border-(--tv-border) py-12',
              i % 2 !== 0 ? 'md:[&>*:first-child]:order-2' : '',
            ]"
          >
            <ProduceImage :id="op.id" :eager="i === 0" class="w-4/5 max-w-108 mx-auto" />

            <div>
              <h3 class="farm-title text-4xl mb-4">{{ op.title }}</h3>
              <p class="text-gray-500 leading-relaxed mb-6">{{ op.desc }}</p>
              <div class="flex flex-wrap gap-x-6">
                <RouterLink :to="`/products/${op.id}/`" class="farm-link">{{ op.link }}</RouterLink>
                <RouterLink v-if="op.id === 'poultry'" to="/products/eggs/" class="farm-link">See the eggs</RouterLink>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Sustainable Practices -->
    <section class="py-16 bg-[#143b29] text-white">
      <div class="container-trovara">
        <h2 class="text-4xl font-display font-normal mb-10">Caring for the land</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div
            v-for="practice in practices"
            :key="practice.title"
            class="border-t border-white/30 pt-5"
          >
            <h3 class="font-medium text-lg mb-2">{{ practice.title }}</h3>
            <p class="text-white/70 text-sm leading-relaxed">{{ practice.desc }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Master plan -->
    <section class="py-20 md:py-28 bg-white">
      <div class="container-trovara">
        <SectionHeader
          eyebrow="Land use"
          title="Our 24-acre farm plan"
          subtitle="The plan shows where crops, poultry and processing fit on the land. It places processing downwind of the residential and visitor areas."
          center
        />
        <div class="max-w-5xl mx-auto">
          <InfographicFigure
            src="/images/regen/masterplan.webp"
            alt="Site plan of Trovara's 24-acre regenerative farm-to-hospitality ecosystem, showing colour-coded agricultural, processing, hospitality, residential, and infrastructure zones with guest and service movement routes."
            caption="24-Acre Farm-to-Hospitality Ecosystem"
            summary="42% built-up, 50% green and productive land, targeting 100% energy self-sufficiency with 4-5 MWp of solar. Tap to explore each zone."
          />
        </div>
      </div>
    </section>

    <!-- Expansion plans -->
    <section class="py-20 bg-trovara-cream">
      <div class="container-trovara">
        <div class="max-w-3xl mx-auto text-center">
          <SectionHeader
            eyebrow="What's next"
            title="The farm keeps growing."
            subtitle="We plan to add more crops and process food on the farm. Once local supply is steady, we’ll look at export routes."
            center
          />
          <RouterLink to="/contact" class="btn-primary px-8 py-4 text-base">
            Partner with us
          </RouterLink>
        </div>

        <div class="max-w-5xl mx-auto mt-16">
          <InfographicFigure
            src="/images/regen/evolution.webp"
            alt="Trovara evolution map from 2026 to 2035 and beyond: four phases growing from Trovara Fresh and Harvest into Kitchen and Living, with revenue mix, closed-loop system flow, and foundational pillars."
            caption="Evolution Map: Building a Regenerative Food Platform"
            summary="One system, four brands - Fresh, Harvest, Kitchen, and Living - scaling across four phases from production today to a farm destination by 2035. Tap to read the full roadmap."
          />
        </div>
      </div>
    </section>

  </div>
</template>
