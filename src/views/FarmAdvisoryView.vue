<script setup lang="ts">
import ServiceOverview from '../components/ui/ServiceOverview.vue'

const services = [
  { title: 'Plan the farm', body: 'Land assessment, farm layout, infrastructure priorities, equipment, and a practical first-season plan.' },
  { title: 'Plan crops & soil', body: 'Crop and variety choices, soil testing, fertility plans, rotations, and seasonal calendars.' },
  { title: 'Set up water & crop care', body: 'Water-source assessment, irrigation design, crop-stage scheduling, and integrated pest management.' },
  { title: 'Protect the harvest', body: 'Harvest timing, grading, storage, packaging, cold storage, and transport planning.' },
  { title: 'Train the team', body: 'Hands-on sessions for production, poultry welfare, field records, and farm business basics.' },
  { title: 'Prepare for market', body: 'Buyer readiness, pricing, quality requirements, documentation, and market introductions where appropriate.' },
]

const process = [
  ['1', 'Listen', 'We start with your goals, constraints, and the problem you need to solve.'],
  ['2', 'Assess', 'We review the farm, land, water, infrastructure, records, and current work.'],
  ['3', 'Plan', 'We agree on what comes first, who will do the work and when it’s due.'],
  ['4', 'Support', 'We help put the plan into practice and adjust it as conditions change.'],
]
</script>

<template>
  <div>
    <ServiceOverview
      title="Farm advisory"
      introduction="From finding a water source to choosing a planting date, we work with you on the decisions your farm faces this season."
      contact="/contact?subject=farm-advisory"
      action="Discuss your farm"
      :items="services"
    />
    <section class="bg-trovara-light py-16">
      <div class="container-trovara">
        <h2 class="farm-title text-4xl">How we’ll work together</h2>
        <ol class="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <li v-for="[number, title, description] in process" :key="number" class="border-t border-(--tv-border) pt-4">
            <h3 class="font-semibold">{{ number }}. {{ title }}</h3>
            <p class="mt-3 leading-relaxed text-(--tv-note)">{{ description }}</p>
          </li>
        </ol>
      </div>
    </section>
    <div class="container-trovara py-14 flex flex-wrap items-center justify-between gap-6">
      <p class="leading-7 max-w-xl">Before work starts, we’ll agree on the fees, timing, what we’ll deliver and what your team will need to do.</p>
      <RouterLink to="/contact?subject=farm-advisory" class="btn-primary">Request an initial call</RouterLink>
    </div>
  </div>
</template>
