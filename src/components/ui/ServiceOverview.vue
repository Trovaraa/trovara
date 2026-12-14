<script setup lang="ts">
defineProps<{
  title: string
  introduction: string
  contact: string
  action: string
  items: { title: string; body: string }[]
}>()
</script>

<template>
  <div class="container-trovara pt-28 sm:pt-36 pb-16">
    <RouterLink to="/services/" class="farm-link">All farm services</RouterLink>
    <header class="mt-6 grid items-start gap-6 md:grid-cols-2 md:gap-16">
      <h1 class="farm-title text-5xl lg:text-7xl">{{ title }}</h1>
      <div>
        <p class="max-w-lg text-(--tv-note) text-lg leading-relaxed">{{ introduction }}</p>
        <RouterLink :to="contact" class="btn-primary mt-6">{{ action }}</RouterLink>
      </div>
    </header>
    <section id="modules" aria-label="What we offer" class="scroll-mt-24 mt-16 md:mt-24 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
      <article v-for="item in items" :key="item.title" class="border-t border-(--tv-border) pt-6">
        <h2 class="farm-title text-3xl">{{ item.title }}</h2>
        <p class="mt-3 leading-relaxed text-(--tv-note)">{{ item.body }}</p>
      </article>
    </section>
  </div>
</template>
