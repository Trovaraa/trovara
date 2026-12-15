<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useDocumentVisibility, useEventListener, useIntersectionObserver, useMediaQuery, useRafFn } from '@vueuse/core'
import { bannerOpen } from '../../lib/consent'
import { ease, henPose, leaveNestAt, makeHen, returnToNestAt, stride } from './henMotion'

const props = defineProps<{ position: number, replay: number, staticChapter: boolean }>()
const emit = defineEmits<{ ready: [available: boolean] }>()
const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
const narrow = useMediaQuery('(max-width: 759px)')
const visibility = useDocumentVisibility()
const scene = ref<HTMLElement>()
const bird = ref<HTMLCanvasElement>()
const visible = ref(false)
const laid = ref(0)
const failed = ref(false)
let draw: ReturnType<typeof makeHen> | undefined
let elapsed = 0
let returning = false

const eggStyle = computed(() => {
  // Keep the egg on the same path as it returns to the nest and fades out.
  const roll = Math.max(laid.value, ease(props.position, .12, .32))
  const inNest = 1 - ease(props.position, .36, .91)
  const pack = ease(props.position, 1.05, 1.32)
  const x = (-7 - roll * 22) * inNest + 42 * pack
  const y = (39 - 1.4 * Math.sin(roll * Math.PI)) * inNest - 27 * pack
  const tilt = (-18 - 40 * roll) * inNest + 58 * pack
  const scale = 1 - .82 * inNest - .74 * pack
  return {
    opacity: Math.max(ease(laid.value, .04, .26), ease(props.position, .12, .32)) * (1 - ease(props.position, 1.22, 1.33)),
    transform: `translate(${x}%, ${y}%) rotate(${tilt}deg) scale(${scale})`,
  }
})

// Observe the stationary nest, not the canvas that walks out of frame.
useIntersectionObserver(scene, ([entry]) => {
  visible.value = entry.isIntersecting && entry.intersectionRatio >= .35
}, { threshold: .35 })

const { pause, resume, isActive } = useRafFn(({ delta }) => {
  render(elapsed + delta / 1000)
}, { immediate: false })

function render(time: number) {
  const canvas = bird.value
  const ctx = canvas?.getContext('2d')
  if (!canvas || !ctx || !draw) return
  const pose = henPose(time, props.position, narrow.value ? 3 : 2, returning)
  elapsed = pose.time
  laid.value = pose.roll
  if (pose.done) pause()
  if (props.position >= leaveNestAt) return

  const scale = canvas.width / 840
  canvas.style.transform = `translateX(${pose.steps * stride / 8.4}%)`
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.clearRect(0, 0, 840, 800)
  ctx.translate(70, 62)
  draw(ctx, pose.steps, pose.crouch, pose.inspect, elapsed)
}

function startWalk() {
  pause()
  if (!bird.value || !draw || !visible.value || visibility.value !== 'visible') return
  returning = props.position >= leaveNestAt
  resume()
  render(0)
}

watch(() => props.position, position => {
  if (position >= leaveNestAt) returning = true
  if (returning && position <= returnToNestAt) startWalk()
  // While walking, the next animation frame already picks up the new position.
  else if (visible.value && !isActive.value && visibility.value === 'visible') render(elapsed)
})

watch([visible, visibility, narrow, () => props.replay], startWalk, { flush: 'post' })
// Dismissing the first-visit banner can uncover a scene that already played.
watch(bannerOpen, open => {
  if (!open && elapsed > .4 && props.position <= returnToNestAt) startWalk()
})
useEventListener('pageshow', event => {
  if (event.persisted) startWalk()
})

// The canvas can be replaced when the visitor changes motion preferences.
// Decode once per scene and reuse the artwork on every subsequent replay.
watch(bird, async (canvas, _, onCleanup) => {
  if (!canvas) return
  let disposed = false
  onCleanup(() => {
    disposed = true
    pause()
    emit('ready', false)
  })
  try {
    if (!draw) {
      const source = new Image()
      source.fetchPriority = 'high'
      source.src = '/images/products/story-hen.webp'
      await source.decode()
      if (disposed) return
      draw = makeHen(source)
    }
    if (!canvas.getContext('2d')) throw new Error('Canvas unavailable')
    emit('ready', true)
    startWalk()
  } catch {
    if (!disposed) failed.value = true
  }
}, { flush: 'post' })
</script>

<template>
  <div ref="scene" class="nesting">
    <div class="nest" :style="{ opacity: 1 - ease(position, .36, .86) }">
      <img src="/images/products/story-nest.webp" alt="">
    </div>
    <div class="egg" :style="eggStyle">
      <img src="/images/products/story-egg.webp" alt="">
    </div>
    <img v-if="reduced || failed" class="rest" src="/images/products/story-nesting.webp" alt=""
      :style="{ opacity: 1 - ease(position, 0, .45) }">
    <canvas v-else-if="!staticChapter" ref="bird" :width="narrow ? 672 : 1008" :height="narrow ? 640 : 960"
      :style="{ opacity: 1 - ease(position, .28, leaveNestAt) }" />
    <div class="nest straw" :style="{ opacity: 1 - ease(position, .26, .5) }">
      <img src="/images/products/story-nest.webp" alt="">
    </div>
  </div>
</template>

<style scoped>
.nesting { position: absolute; inset: 0; }
.nest {
  position: absolute;
  width: 91%;
  left: 4%;
  bottom: -1%;
  filter: drop-shadow(0 11px 8px #55320c44);
}
.straw {
  mask-image: linear-gradient(transparent 46%, black 70%);
  filter: none;
  z-index: 3;
}
canvas {
  position: absolute;
  width: 86.4%;
  height: 82.286%;
  bottom: 8.4%;
  left: 3%;
  z-index: 2;
}
.rest { position: absolute; width: 93%; bottom: 13%; left: 4%; }
.egg {
  position: absolute;
  z-index: 1;
  top: 8%;
  left: 19%;
  width: 62%;
  height: 84%;
  filter: drop-shadow(5px 16px 9px #653d173b);
}
.egg img { width: 100%; height: 100%; object-fit: contain; }
</style>
