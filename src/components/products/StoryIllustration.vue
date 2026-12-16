<script setup lang="ts">
import { computed, useId } from 'vue'
import NestingHen from './NestingHen.vue'
import CropStory from './CropStory.vue'
import { type StoryId } from './stories'

const props = defineProps<{ product: StoryId, position: number, choice: number, replay: number, staticChapter?: boolean }>()
defineEmits<{ ready: [available: boolean] }>()

// Smoothly interpolate individual parts of the scene on the same scroll timeline.
function phase(from: number, to: number) {
  const x = Math.min(1, Math.max(0, (props.position - from) / (to - from)))
  return x * x * (3 - 2 * x)
}
const sealId = useId()
const tray = computed(() => phase(1, 1.48))

// Each column fills from the bottom. Start the next wave just before the
// previous one lands. Keep the half-crate toggle independent of the flight.
function flight(index: number) {
  const column = index % 5
  const row = Math.floor(index / 5)
  const delay = (5 - row) * .098 + column * .023
  const t = phase(1.1 + delay, 1.33 + delay)
  const remaining = 1 - t
  return {
    opacity: Math.min(1, t * 6),
    transform: `translate(${180 * remaining}%, ${-(65 + row * 100 + 180 * t) * remaining}%) rotate(${remaining * 95}deg) scale(${1 + remaining * .22})`,
  }
}
</script>

<template>
  <div class="art" aria-hidden="true">
    <CropStory v-if="product !== 'eggs'" :product="product" :position="position" :choice="choice" />
    <div v-else class="scene" :style="{ '--approach': 1 - phase(.35, .9) }">
      <NestingHen v-if="!staticChapter || position < 2" :static-chapter="!!staticChapter && position > 0" :position="position" :replay="replay"
        @ready="$emit('ready', $event)" />
      <div v-if="position > 1" class="tray" :style="{
        opacity: phase(1.1, 1.3),
        transform: `translateY(${(1 - tray) * 22}%) rotate(${-8 + tray * 15}deg) scale(${.65 + tray * .35})`,
      }">
        <div v-for="i in 30" :key="i" class="well">
          <div class="flight" :style="flight(i - 1)">
            <img class="packed" src="/images/products/story-egg.webp" alt=""
              :class="{ empty: choice === 1 && i <= 15 }"
              :style="{ transitionDelay: `${(i % 5) * 16}ms` }">
          </div>
        </div>
      </div>
    </div>

    <div class="seal" :style="{ opacity: 1 - phase(0, .34), transform: `rotate(${-12 + position * 120}deg)` }">
      <svg viewBox="0 0 120 120" fill="currentColor">
        <defs>
          <path :id="sealId" d="M60 60m-43 0a43 43 0 1 1 86 0a43 43 0 1 1-86 0" />
        </defs>
        <text>
          <textPath :href="`#${sealId}`" textLength="268">TROVARA FARM ✦ OGUN STATE ✦ </textPath>
        </text>
      </svg>
      <img src="/brand/trovara-monogram.svg" alt="">
    </div>
  </div>
</template>

<style scoped>
.art {
  position: relative;
  width: min(100%, 66svh);
  aspect-ratio: 1;
  justify-self: center;
  pointer-events: none;
  user-select: none;
}
.scene { position: absolute; inset: 0; transform: translateX(calc(9% * var(--approach))); }
.seal {
  position: absolute;
  left: 3%;
  top: 4%;
  width: 20%;
  color: #234632;
  background: #f5ca62;
  border-radius: 50%;
  box-shadow: 0 2px 6px #75471220;
}
.scene + .seal { top: 0; left: auto; right: 4%; width: 17%; }
.seal svg { font-size: 10px; font-weight: 800; letter-spacing: 1.35px; }
.seal img { position: absolute; width: 39%; top: 27%; left: 30.5%; }
.tray {
  position: absolute;
  width: 75%;
  aspect-ratio: 5/6;
  top: 4%;
  left: 12.5%;
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  grid-template-rows: repeat(6, 1fr);
  padding: 2%;
  gap: 1%;
  border-radius: 6%;
  background: linear-gradient(140deg, #eddbb6, #b2956b);
  box-shadow: inset 1px 2px 4px #fff9, 0 6px 0 #92744f, 4px 20px 30px #4c2b1040;
}
.well {
  position: relative;
  border-radius: 50%;
  background: radial-gradient(ellipse at 42% 42%, #876345 10%, #a28562 45%, #e6ceaa 74%);
  box-shadow: inset 1px 3px 4px #67482199, 0 1px 1px #fff9;
}
.flight { position: absolute; inset: 0; }
.scene .packed {
  width: 100%;
  height: 106%;
  margin-top: -6%;
  filter: drop-shadow(2px 5px 3px #4d230e88);
  transition: opacity .15s, transform .22s cubic-bezier(.2,.8,.25,1.3);
}
.well:nth-child(3n) .packed { filter: brightness(.91) drop-shadow(2px 5px 3px #4d230e88); }
.well:nth-child(4n) .packed { filter: brightness(1.08) drop-shadow(2px 5px 3px #4d230e88); }
.packed.empty { opacity: 0; transform: translateY(-120%) rotate(20deg); }
@media (max-width: 759px) {
  .art { width: min(87%, 44svh); }
}
</style>
