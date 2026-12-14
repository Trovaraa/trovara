<script setup lang="ts">
import type { JournalPost } from '../../types'
import { formatPublishedDate } from '../../lib/date'
import BrandIcon from '../brand/BrandIcon.vue'

defineProps<{ post: JournalPost }>()
</script>

<template>
  <article class="group h-full flex flex-col overflow-hidden">
    <RouterLink :to="`/journal/${post.slug}`" class="flex flex-col h-full">
      <div class="relative aspect-16/10 overflow-hidden bg-trovara-light">
        <img
          v-if="post.coverImage"
          :src="post.coverImage"
          :alt="post.title"
          class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div
          v-else
          class="w-full h-full flex items-center justify-center bg-linear-to-br from-trovara-light to-trovara-green/10"
          aria-hidden="true"
        >
          <BrandIcon name="sprout" class="w-20 h-20" />
        </div>
      </div>

      <div class="py-5 flex flex-col flex-1">
        <p class="farm-label mb-3">{{ post.category }}</p>
        <h3 class="farm-title text-3xl mb-3 group-hover:text-trovara-green transition-colors line-clamp-2">
          {{ post.title }}
        </h3>
        <p class="text-sm text-gray-500 leading-relaxed line-clamp-3 flex-1">
          {{ post.excerpt }}
        </p>
        <div class="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-(--tv-note)">
          <span>{{ formatPublishedDate(post.publishedAt) }}</span>
          <span>{{ post.readTimeMinutes }} min read</span>
        </div>
      </div>
    </RouterLink>
  </article>
</template>
