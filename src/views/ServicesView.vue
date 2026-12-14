<script setup lang="ts">
const choices = [
  {
    eyebrow: 'Farm software',
    title: 'Trovara Farm OS',
    body: 'Give your team a place to record fieldwork, count stock and follow a harvest from the plot to the buyer.',
    points: ['Role-based access', 'Field-friendly daily workflows', 'Records from input to sale'],
    label: 'Explore Farm OS',
    to: '/farm-os',
  },
  {
    eyebrow: 'Practical support',
    title: 'Farm advisory',
    body: 'We can walk your land with you, review soil and water needs, and help you decide what to plant and how to get it to market.',
    points: ['On-site assessment', 'A plan fitted to your farm', 'Implementation and follow-up'],
    label: 'Explore advisory',
    to: '/farm-advisory',
  },
]
</script>

<template>
  <div class="container-trovara pt-32 pb-20 md:pt-40">
    <h1 class="farm-title text-5xl md:text-7xl mb-12 md:mb-20">Services for farmers</h1>
    <article
      v-for="choice in choices"
      :key="choice.title"
      class="grid md:grid-cols-2 gap-6 md:gap-16 border-t border-(--tv-border) py-10 md:py-14"
    >
      <div>
        <p class="farm-label mb-4">{{ choice.eyebrow }}</p>
        <h2 class="farm-title text-4xl md:text-5xl">{{ choice.title }}</h2>
      </div>
      <div>
        <p class="max-w-lg leading-7 text-(--tv-note)">{{ choice.body }}</p>
        <ul class="farm-notes mt-6">
          <li v-for="point in choice.points" :key="point">{{ point }}</li>
        </ul>
        <RouterLink :to="choice.to" class="farm-link mt-3">{{ choice.label }}</RouterLink>
      </div>
    </article>
    <div class="border-t border-(--tv-border) pt-10 md:flex items-center justify-between gap-6">
      <h2 class="farm-title text-3xl">What do you need help with?</h2>
      <RouterLink to="/contact?subject=general" class="btn-primary mt-5 md:mt-0">Talk to the team</RouterLink>
    </div>
  </div>
</template>
