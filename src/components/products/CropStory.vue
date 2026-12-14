<script setup lang="ts">
import { computed } from 'vue'
import { stories, type StoryId } from './stories'
import { ease } from './henMotion'

const props = defineProps<{ product: Exclude<StoryId, 'eggs'>, position: number, choice: number }>()
const output = computed(() => stories[props.product].options[props.choice].image)
const open = computed(() => ease(props.position, 0, .9))
const process = computed(() => ease(props.position, 1, 1.8))
const format = computed(() => ease(props.position, 1.15, 1.85))
const ingredient = computed(() => {
  if (props.product === 'plantain') return props.choice ? 'slice' : null
  return props.product === 'palm-oil' ? 'palm-fruit' : 'wedge'
})

// Slices fall towards the mill, palm fruits separate from the bunch and the
// coconut halves open outwards. Keep the final format independently switchable.
function falling(i: number) {
  const oil = props.product === 'palm-oil'
  const t = ease(props.position, (oil ? 0 : 1) + i * .045, (oil ? .6 : 1.54) + i * .045)
  // Move in piece widths and heights so scrolling never changes layout.
  const arc = Math.sin(Math.PI * t)
  const x = (i % 2 ? -1 : 1) * (48 + i * 21) * arc
  return {
    opacity: arc,
    transform: `translate(${x}%, ${242 * t}%) rotate(${i * 43 + t * 170}deg) scale(${1 - .75 * t})`,
  }
}
</script>

<template>
  <div class="produce">
    <div v-if="product === 'plantain'" class="bunch" :style="{
      opacity: 1 - ease(position, 1.18, 1.56),
      transform: `translate(${-4 * open + 26 * process}%, ${-2 * open - 25 * process}%) rotate(${-8 + open * 19 + 40 * process}deg) scale(${.92 + open * .06 - .65 * process})`,
    }">
      <div class="swing">
        <img src="/images/products/story-green.webp" fetchpriority="high" alt="">
        <div class="layer" :style="{ opacity: open }">
          <img class="ripe" :class="{ hiddenFruit: choice }" src="/images/products/story-ripe.webp" alt="">
        </div>
      </div>
    </div>
    <template v-else-if="product === 'coconut'">
      <img class="whole" src="/images/products/story-coconut.webp" fetchpriority="high" alt=""
        :style="{ opacity: 1 - ease(position, .23, .47), transform: `rotate(${open * 32 - 7}deg) scale(${1 - .25 * open})` }">
      <div class="layer" :style="{ opacity: ease(position,.25,.48) * (1 - ease(position,1.15,1.56)) }">
        <img v-for="side in [-1, 1]" :key="side" class="half" src="/images/products/story-open-coconut.webp" alt=""
          :style="{ transform: `translate(${side * (33 * open + process * 35)}%, ${side * 23 * open - process * 18}%) scaleX(${side}) rotate(${-32 + 46 * open - 22 * process}deg) scale(${1 - .45 * process})` }">
      </div>
    </template>
    <template v-else>
      <img class="whole palms" src="/images/products/story-palm.webp" fetchpriority="high" alt=""
        :style="{ opacity: 1 - ease(position, .28, .63), transform: `translateY(${-34 * open}%) rotate(${24 * open}deg) scale(${1 - .64 * open})` }">
      <img class="whole" src="/images/products/story-palm-bowl.webp" alt=""
        :style="{ opacity: ease(position, .35, .73) * (1 - ease(position,1.2,1.53)), transform: `translateY(${25 * (1 - open) - 32 * process}%) rotate(${-13 * process}deg) scale(${.6 + .4 * open - .52 * process})` }">
    </template>
    <div v-if="ingredient" class="layer">
      <img v-for="i in 6" :key="i" class="piece" :src="`/images/products/story-${ingredient}.webp`" :style="falling(i)" alt="">
    </div>
    <div class="layer" :style="{
      opacity: ease(position, 1.29, 1.66),
      transform: `translateY(${21 * (1 - format)}%) rotate(${(product === 'plantain' ? -64 : 12) * (1 - format)}deg) scale(${.56 + format * .44})`,
    }">
      <Transition name="swap">
        <img :key="output" class="result" :src="`/images/products/story-${output}.webp`" alt="">
      </Transition>
    </div>
  </div>
</template>

<style scoped>
.produce, .bunch, .layer, .swing, img { position: absolute; inset: 0; }
.produce { filter: drop-shadow(8px 22px 18px #59340633); }
img { height: 100%; width: 100%; object-fit: contain; }
.bunch { inset: 1%; }
.ripe { transition: opacity .18s; }
.hiddenFruit { opacity: 0; }
.whole, .result { inset: 6%; width: 88%; height: 88%; }
.palms { rotate: 10deg; }
.half { inset: 23%; width: 54%; height: 54%; }
.piece { inset: 16% auto auto 41%; width: 19%; height: 19%; }
.swap-enter-active, .swap-leave-active { transition: opacity .15s, transform .2s; }
.swap-enter-from { opacity: 0; transform: translateX(12%) rotate(9deg) scale(.8); }
.swap-leave-to { opacity: 0; transform: translateX(-8%) rotate(-9deg) scale(.77); }
@media (prefers-reduced-motion: no-preference) {
  .swing { animation: swing .6s cubic-bezier(.16,.76,.17,1) both; transform-origin: 80% 10%; }
  .whole { animation: settle .45s ease-out backwards; }
}
@keyframes settle { from { translate: 8% -10%; rotate: -9deg; } }
@keyframes swing {
  from { transform: translate(20%, -23%) rotate(-24deg); opacity: 0; }
  65% { transform: translate(0, 0) rotate(4deg); opacity: 1; }
  to { transform: rotate(0); }
}
</style>
