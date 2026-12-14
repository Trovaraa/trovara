<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'

const props = defineProps<{ slug: string; revision: string }>()
const source = computed(() => `/journal-api/${encodeURIComponent(props.slug)}/narration/${encodeURIComponent(props.revision)}`)
const available = ref(false)

onMounted(() => {
  watch(source, async (url, _, onCleanup) => {
    available.value = false
    const request = new AbortController()
    const timer = window.setTimeout(() => request.abort(), 8_000)
    onCleanup(() => {
      window.clearTimeout(timer)
      request.abort()
    })
    try {
      const response = await fetch(url, {
        method: 'HEAD',
        cache: 'no-store',
        signal: request.signal,
      })
      if (!request.signal.aborted) {
        available.value = response.ok && response.headers.get('Content-Type')?.split(';')[0] === 'audio/mpeg'
      }
    } catch {
      // The article remains readable while narration is pending or unavailable.
    } finally {
      window.clearTimeout(timer)
    }
  }, { immediate: true })
})
</script>

<template>
  <div v-if="available" class="mb-8 rounded-2xl bg-trovara-cream p-4">
    <p class="mb-2 text-sm font-bold text-trovara-dark">Listen to this article</p>
    <audio
      :src="source"
      aria-label="Listen to this article"
      class="w-full"
      controls
      preload="none"
      @error="available = false"
    />
  </div>
</template>
