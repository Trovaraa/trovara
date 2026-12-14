<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useJournalStore } from '../stores/journal'
import JournalCard from '../components/ui/JournalCard.vue'
import NewsletterSubscribe from '../components/ui/NewsletterSubscribe.vue'
import StructuredData from '../components/StructuredData.vue'
import JournalEngagement from '../components/journal/JournalEngagement.vue'
import JournalNarration from '../components/journal/JournalNarration.vue'
import { applyPageMeta } from '../composables/usePageMeta'
import { formatPublishedDate } from '../lib/date'
import { canonicalUrl } from '../lib/canonical'

const BASE_URL = 'https://www.trovara.farm'

const route = useRoute()
const router = useRouter()
const journalStore = useJournalStore()

const post = computed(() => journalStore.getPostBySlug(route.params.slug as string))
const relatedPosts = computed(() => {
  if (!post.value) return []
  return journalStore.publishedPosts
    .filter(
      (candidate) =>
        candidate.slug !== post.value?.slug && candidate.category === post.value?.category,
    )
    .slice(0, 2)
})

const articleSchema = computed(() => {
  if (!post.value) return undefined
  const p = post.value
  return {
    '@type': 'Article',
    headline: p.title,
    description: p.excerpt,
    author: { '@type': 'Organization', name: p.author },
    datePublished: p.publishedAt,
    image: p.coverImage ? `${BASE_URL}${p.coverImage}` : `${BASE_URL}/brand/trovara-social-card-v2.png`,
    publisher: {
      '@type': 'Organization',
      name: 'Trovara Farm',
      logo: { '@type': 'ImageObject', url: `${BASE_URL}/brand/trovara-monogram-tile-v1.svg` },
    },
    mainEntityOfPage: canonicalUrl(`/journal/${p.slug}`),
  }
})

watch(
  post,
  (p) => {
    if (route.params.slug && !p) {
      router.replace({ name: 'journal' })
      return
    }
    if (p) {
      applyPageMeta(route, {
        title: `${p.title} - Trovara Farm`,
        description: p.excerpt,
        canonicalPath: `/journal/${p.slug}`,
        ogImage: p.coverImage ? `${BASE_URL}${p.coverImage}` : `${BASE_URL}/brand/trovara-social-card-v2.png`,
      })
    }
  },
  { immediate: true },
)
</script>

<template>
  <div v-if="post">
    <StructuredData :additional-schema="articleSchema" />
    <header class="container-trovara max-w-3xl pt-26 pb-10 md:pt-32 md:pb-14">
      <RouterLink to="/journal/" class="farm-link mb-6">Back to journal</RouterLink>
      <div class="flex flex-wrap items-center gap-3 mb-5 text-sm text-(--tv-note)">
        <span>{{ post.category }}</span>
        <span>{{ formatPublishedDate(post.publishedAt) }}</span>
        <span>·</span>
        <span>{{ post.readTimeMinutes }} min read</span>
      </div>
      <h1 class="farm-title text-4xl md:text-6xl">{{ post.title }}</h1>
      <p class="text-(--tv-note) text-lg leading-relaxed mt-6">{{ post.excerpt }}</p>
      <p class="text-sm mt-5">By {{ post.author }}</p>
    </header>

    <div v-if="post.coverImage" class="container-trovara max-w-4xl">
      <img :src="post.coverImage" :alt="post.title" class="w-full aspect-video object-cover" />
    </div>

    <article class="py-12 md:py-16">
      <div class="container-trovara max-w-3xl">
        <JournalNarration v-if="post.narrationRevision" :slug="post.slug" :revision="post.narrationRevision" />
        <div class="journal-content" v-html="post.html" />

        <div v-if="post.tags.length" class="flex flex-wrap gap-2 mt-12 pt-8 border-t border-gray-100">
          <span
            v-for="tag in post.tags"
            :key="tag"
            class="px-3 py-1 bg-trovara-light text-trovara-green text-xs font-medium rounded-full"
          >
            #{{ tag }}
          </span>
        </div>
      </div>
    </article>

    <section class="bg-trovara-cream py-12 md:py-16">
      <div class="container-trovara max-w-3xl">
        <JournalEngagement :slug="post.slug" />
      </div>
    </section>

    <section v-if="relatedPosts.length" class="py-16 md:py-20 bg-white border-t border-gray-100">
      <div class="container-trovara">
        <h2 class="text-2xl md:text-3xl font-black text-trovara-dark mb-8">Related posts</h2>
        <div class="grid md:grid-cols-2 gap-8">
          <JournalCard v-for="relatedPost in relatedPosts" :key="relatedPost.slug" :post="relatedPost" />
        </div>
      </div>
    </section>

    <section class="py-20 md:py-24 bg-trovara-cream border-t border-trovara-green/10">
      <div class="container-trovara">
        <div class="max-w-2xl mx-auto">
          <NewsletterSubscribe
            variant="inline"
            title="Journal and harvest updates"
            description="Get new Trovara Journal stories and harvest news in one email subscription."
          />
        </div>
      </div>
    </section>
  </div>
</template>
