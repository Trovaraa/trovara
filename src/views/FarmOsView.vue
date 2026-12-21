<script setup lang="ts">
import ServiceOverview from '../components/ui/ServiceOverview.vue'

const modules = [
  { title: 'Today & tasks', body: 'Assign work, show each person what to do, and approve completed jobs.' },
  { title: 'Field reports', body: 'Capture observations, photos, issues, and follow-up work from the field.' },
  { title: 'Stock & products', body: 'Track products by SKU and unit, then reconcile inputs, outputs, and adjustments.' },
  { title: 'Harvest & traceability', body: 'Keep harvest-lot records that can follow a product through sale and delivery.' },
  { title: 'Sales & support', body: 'Coordinate customers, orders, complaints, and sales without giving sales staff stock-edit access.' },
  { title: 'Trovara Co-Pilot', body: 'Ask questions, upload a photo, and take role-scoped actions using the records you can access.' },
]

const roles = [
  ['Administrator', 'Controls setup, access, approvals, records, and reporting.'],
  ['Supervisor', 'Plans work, reviews field activity, approves records, and follows exceptions.'],
  ['Field worker', 'Sees assigned work and records what happened in the field.'],
  ['Sales', 'Manages customers and orders without changing inventory balances.'],
]
</script>

<template>
  <div>
    <ServiceOverview
      title="Trovara OS"
      introduction="Assign a job in the morning, see what the team recorded in the field and check what’s ready for sale. Trovara OS keeps those records together."
      contact="/contact?subject=farm-os"
      action="Request a walkthrough"
      :items="modules"
    />
    <section class="bg-trovara-light py-16">
      <div class="container-trovara grid gap-8 md:grid-cols-2 md:gap-16">
        <div>
          <h2 class="farm-title text-4xl">Who can see and change records?</h2>
          <p class="mt-4 leading-relaxed text-(--tv-note) max-w-md">
            Each team member has a role. That determines which records they can see, what they can approve and which help they get in their chosen language.
          </p>
        </div>
        <dl>
          <div v-for="[role, description] in roles" :key="role" class="border-t border-(--tv-border) py-4">
            <dt class="font-semibold">{{ role }}</dt>
            <dd class="mt-1 text-(--tv-note)">{{ description }}</dd>
          </div>
        </dl>
      </div>
    </section>
    <div class="container-trovara py-14 flex flex-wrap items-center justify-between gap-6">
      <h2 class="farm-title text-3xl">See how Trovara OS would fit your team</h2>
      <RouterLink to="/contact?subject=farm-os" class="btn-primary">Book a walkthrough</RouterLink>
    </div>
  </div>
</template>
