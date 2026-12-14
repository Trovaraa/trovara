<script setup lang="ts">
import { computed } from 'vue'
import { productArt } from './productArt'

const props = defineProps<{ id: string; eager?: boolean }>()
const art = computed(() => productArt(props.id))
</script>

<template>
  <div v-if="art" class="produce-image" aria-hidden="true">
    <img :src="`/images/products/story-${art}.webp`" :loading="eager ? 'eager' : 'lazy'" alt="" />
    <img v-if="id === 'eggs'" class="egg" src="/images/products/story-egg.webp" loading="lazy" alt="" />
  </div>
</template>

<style scoped>
.produce-image { position: relative; aspect-ratio: 1.5; }
img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; filter: drop-shadow(0 .55rem .5rem #3015011c); }
.egg { inset: auto auto 0 13%; height: 24%; width: 15%; transform: rotate(-34deg); }
</style>
