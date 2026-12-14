<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useMediaQuery, useResizeObserver } from '@vueuse/core'
import { ease, makeHen, stride } from './henMotion'

const props = defineProps<{ position: number, replay: number, staticChapter: boolean }>()
const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
const bird = ref<HTMLCanvasElement>()
let entered = false
const laid = ref(0)
const failed = ref(false)
let playing = false
const emit = defineEmits<{ arrived: [], complete: [] }>()
let frame = 0
let draw: ReturnType<typeof makeHen> | undefined
let start = 0
let approach = 0
let lastTime = 0
const step = .335
const duration = () => approach * step + 3.55
const eggStyle = computed(() => {
  const roll = laid.value
  const inNest = 1 - ease(props.position, .36, .91)
  const pack = ease(props.position, 1.05, 1.32)
  const x = (-7 - roll * 22) * inNest + 42 * pack
  const y = (39 - 1.4 * Math.sin(roll * Math.PI)) * inNest - 27 * pack
  const tilt = (-18 - 40 * roll) * inNest + 58 * pack
  const scale = 1 - .82 * inNest - .74 * pack
  return {
    opacity: Math.max(ease(roll, .04, .26), ease(props.position, .12, .32)) * (1 - ease(props.position, 1.22, 1.33)),
    transform: `translate(${x}%, ${y}%) rotate(${tilt}deg) scale(${scale})`,
  }
})

function render(time: number) {
  const canvas = bird.value
  const ctx = canvas?.getContext('2d')
  if (!canvas || !ctx || !draw) return
  const arrive = approach * step
  const sit = arrive + .26
  const rise = sit + 2.04
  const finish = duration()
  const t = Math.min(finish, time)
  const crouch = ease(t, sit, sit + .58) - ease(t, rise, rise + .5)
  const inspect = ease(t, arrive - .7, arrive - .14) - ease(t, sit, sit + .38)
  const advance = Math.min(t / step, approach) - approach
  const depart = 2 * ease(t, rise + .35, finish)
  const leave = ease(props.position, .18, .64)
  const steps = advance + depart + leave * 5
  const x = steps * stride
  const scale = canvas.width / 840
  canvas.style.transform = `translateX(${x / 8.4}%)`
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.clearRect(0, 0, 840, 800)
  ctx.translate(70, 62)
  draw(ctx, steps, crouch, inspect, t)

  if (!entered && (advance >= -2.35 || approach < 6)) {
    entered = true
    emit('arrived')
  }
  laid.value = ease(t, sit + 1.52, rise + .72)
  lastTime = t
  if (t >= finish && playing) {
    playing = false
    emit('complete')
  }
}

function tick(now: number) {
  frame = 0
  if (!start) start = now
  render(Math.max(lastTime, (now - start) / 1000))
  if (playing) frame = requestAnimationFrame(tick)
}

function startWalk() {
  cancelAnimationFrame(frame)
  start = 0
  if (!bird.value || !draw || reduced.value) return
  const stage = bird.value.parentElement!.getBoundingClientRect()
  // Walk in from the left of the page, or from the left of the phone screen.
  const unit = stage.width * .72 / 700
  approach = Math.min(20, Math.ceil((stage.left + stage.width * .88) / (stride * unit)))
  entered = false
  playing = true
  render(props.position > .05 ? Infinity : 0)
  if (playing) frame = requestAnimationFrame(tick)
}

watch(() => props.replay, startWalk)
watch(() => props.position, position => {
  // Fast scrolling can finish the walk. A small scroll should never skip it.
  if (playing) {
    const scrub = ease(position, .05, .42) * duration()
    if (scrub > lastTime) {
      render(scrub)
      start = performance.now() - scrub * 1000
    }
  } else if (position < .65) render(lastTime)
})
useResizeObserver(bird, () => render(lastTime))
onMounted(async () => {
  if (reduced.value || props.staticChapter) return
  const source = new Image()
  source.src = '/images/products/story-hen.webp'
  try {
    await source.decode()
    if (!bird.value) return
    if (!bird.value.getContext('2d')) throw new Error('Canvas unavailable')
    draw = makeHen(source)
    startWalk()
  } catch {
    failed.value = true
    emit('arrived')
  }
})
onBeforeUnmount(() => cancelAnimationFrame(frame))
</script>

<template>
  <div class="nesting">
    <div class="nest" :style="{ opacity: 1 - ease(position, .36, .86) }">
      <img src="/images/products/story-nest.webp" alt="">
    </div>
    <div class="egg" :style="eggStyle">
      <img src="/images/products/story-egg.webp" alt="">
    </div>
    <img v-if="reduced || failed" class="rest" src="/images/products/story-nesting.webp" alt=""
      :style="{ opacity: 1 - ease(position, 0, .45) }">
    <canvas v-else-if="!staticChapter" ref="bird" width="1008" height="960"
      :style="{ opacity: 1 - ease(position, .4, .58) }" />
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
