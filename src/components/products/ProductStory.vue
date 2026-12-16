<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useEventListener, useMediaQuery, useResizeObserver } from '@vueuse/core'
import StoryIllustration from './StoryIllustration.vue'
import { stories, type StoryId } from './stories'

const props = defineProps<{ product: StoryId, waitlist?: boolean }>()
const story = computed(() => stories[props.product])
const choice = ref(0)
const replay = ref(0)
const canReplay = ref(false)
const chapters = computed(() => {
  const [first, second] = story.value.chapters
  const flour = props.product === 'plantain' && choice.value === 1
  const last = story.value.options[choice.value]
  return [first, flour ? { ...second, body: 'Firm and starchy. Choose green fruit for plantain flour, then slice it thin so it dries evenly.' } : second,
    { ...last, label: story.value.label }]
})

// Stack the chapters when a pinned scene cannot comfortably fit, or motion is off.
const animated = useMediaQuery(
  '(prefers-reduced-motion: no-preference) and (min-width: 760px) and (min-height: 580px), ' +
  '(prefers-reduced-motion: no-preference) and (min-width: 350px) and (max-width: 759px) and (min-height: 675px)',
)
const track = ref<HTMLElement>()
const stage = ref<HTMLElement>()
const position = ref(0)
const active = computed(() => Math.round(position.value))
let focusChapter: number | undefined
let frame = 0

function measure() {
  frame = 0
  if (!animated.value || !track.value || !stage.value) return
  const { top, height } = track.value.getBoundingClientRect()
  const distance = height - stage.value.offsetHeight
  position.value = distance > 0 ? Math.max(0, Math.min(2, -2 * top / distance)) : 0
}

function requestMeasure() {
  if (animated.value && !frame) frame = requestAnimationFrame(measure)
}
onMounted(measure)
useResizeObserver(track, requestMeasure)
useEventListener('scroll', requestMeasure, { passive: true })
onBeforeUnmount(() => cancelAnimationFrame(frame))

function focusHeading(index: number) {
  track.value?.querySelector<HTMLElement>(`#chapter-${index} .title`)?.focus({ preventScroll: true })
}

watch(active, (index) => {
  if (focusChapter === index) {
    focusHeading(index)
    focusChapter = undefined
  }
}, { flush: 'post' })

function replayHen() {
  if (!track.value) return
  if (animated.value) {
    const top = track.value.getBoundingClientRect().top
    if (top < 0) window.scrollTo({ top: window.scrollY + top, behavior: 'instant' })
    measure()
  } else {
    // On short screens the button can be visible while the nest is below it.
    track.value.querySelector('#chapter-0 .art')?.scrollIntoView({ block: 'center', behavior: 'instant' })
  }
  replay.value++
}

function jump(index: number) {
  if (!track.value || !stage.value) return
  if (!animated.value) {
    track.value.querySelector(`#chapter-${index}`)?.scrollIntoView()
    focusHeading(index)
    return
  }
  if (props.product === 'eggs' && index === 0 && active.value === 0 && canReplay.value) {
    replayHen()
    return
  }
  focusChapter = active.value === index ? undefined : index
  const { top, height } = track.value.getBoundingClientRect()
  const offset = (height - stage.value.offsetHeight) * index / 2
  window.scrollTo({ top: window.scrollY + top + offset, behavior: 'smooth' })
}
</script>

<template>
  <div ref="track" class="story" :class="{ pinned: animated }">
    <div ref="stage" class="stage">
      <div class="frame">
        <nav class="story-links" aria-label="Product stories">
          <RouterLink to="/products/"><span aria-hidden="true">←</span> All products</RouterLink>
          <div class="other-stories">
            <RouterLink v-for="(item, id) in stories" :key="id" :to="`/products/${id}/`"
              :aria-current="id === product ? 'page' : undefined">{{ item.name }}</RouterLink>
          </div>
        </nav>

        <div class="spread">
          <section
            v-for="(chapter, i) in chapters"
            :id="`chapter-${i}`" :key="chapter.label"
            class="chapter" :class="{ upcoming: i > active }"
            :inert="animated && active !== i"
          >
            <div class="copy">
              <p class="kicker">{{ chapter.kicker }}</p>
              <component :is="i === 0 ? 'h1' : 'h2'" class="title" tabindex="-1">
                <span v-if="i === 0 && (product === 'eggs' || product === 'palm-oil')" class="sr-only">Trovara {{ story.name }}. </span>
                {{ chapter.title }} <em>{{ chapter.accent }}</em>
              </component>
              <p class="intro" :aria-live="i === active ? 'polite' : undefined">{{ chapter.body }}</p>
              <div v-if="product === 'plantain' && i === 1" class="choices" role="group" aria-label="Preview ripeness">
                <button type="button" :aria-pressed="choice === 1" @click="choice = 1">Green for flour</button>
                <button type="button" :aria-pressed="choice === 0" @click="choice = 0">Ripe for dodo</button>
              </div>
              <div v-else-if="i === 2" class="choices" :class="{ compact: story.options.length > 3 }" role="group" :aria-label="story.group">
                <button v-for="(option, index) in story.options" :key="option.name" type="button"
                  :aria-pressed="choice === index" @click="choice = index">{{ option.name }}</button>
              </div>
              <div class="actions">
                <a v-if="i !== 1" :href="waitlist ? '#waitlist' : '#product-details'" :class="i === 2 ? 'next' : 'join'">
                  {{ waitlist ? 'Join the waitlist' : 'Product details' }} <span aria-hidden="true">↓</span>
                </a>
                <button v-if="i === 0" type="button" class="next" @click="jump(1)">
                  {{ story.first }} <span aria-hidden="true">↓</span>
                </button>
                <template v-if="i === 1 && product === 'coconut'">
                  <template v-for="(option, index) in stories.coconut.options" :key="option.name">
                    <button v-if="option.action" type="button" class="join" @click="choice = index; jump(2)">
                      {{ option.action }} <span aria-hidden="true">↓</span>
                    </button>
                  </template>
                </template>
                <button v-else-if="i === 1 && 'next' in story" type="button" :class="product === 'plantain' ? 'next' : 'join'" @click="jump(2)">
                  {{ product === 'plantain' ? (choice ? 'Mill flour' : 'Make dodo') : story.next }} <span aria-hidden="true">↓</span>
                </button>
                <button v-if="i === 0 && product === 'eggs'" type="button" class="next replay"
                  :disabled="!canReplay" aria-label="Replay the hen laying an egg" @click="replayHen">
                  <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                    stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M3 4v6h6M3 10a9 9 0 1 1 2.2 8.1" />
                  </svg> Replay
                </button>
                <a v-if="i === 2 && waitlist" href="#product-details" class="next">Product details</a>
              </div>
            </div>
            <StoryIllustration v-if="!animated" static-chapter :product="product" :position="i" :choice="choice" :replay="replay"
              @ready="canReplay = $event" />
          </section>
          <StoryIllustration v-if="animated" :product="product" :position="position" :choice="choice" :replay="replay"
            @ready="canReplay = $event" />
        </div>

        <nav v-if="animated" class="chapters" aria-label="Story chapters">
          <button v-for="(chapter, i) in chapters" :key="chapter.label" type="button"
            :aria-current="active === i ? 'step' : undefined" @click="jump(i)">
            <span>0{{ i + 1 }}</span> {{ chapter.label }}
            <i aria-hidden="true" :style="{ transform: `scaleX(${Math.min(1, Math.max(0, 1 + position - i))})` }" />
          </button>
        </nav>
      </div>
    </div>
  </div>
</template>

<style scoped>
.story {
  --ink: #143b29;
  --secondary: #425746;
  --accent: #346947;
  --rule: #163f291f;
  --paper: #fcf8ee;
  --header: 72px;
  color: var(--ink);
  background: var(--paper);
}
:global(.dark .story) {
  --ink: #fdf7e6;
  --secondary: #d3ddce;
  --accent: #c3dca8;
  --rule: #f8efd236;
  --paper: #10291e;
}
.stage { padding-top: var(--header); overflow: clip; }
.frame {
  width: min(89%, 1216px);
  margin: auto;
  height: 100%;
  display: grid;
  grid-template-rows: auto 1fr auto;
}
.story-links, .story-links a, .actions, .actions > *, .choices, .chapters {
  display: flex;
  align-items: center;
}
.story-links {
  justify-content: space-between;
  padding-top: clamp(8px, 2svh, 24px);
  position: relative;
  z-index: 2;
}
.story-links a { min-height: 44px; gap: 10px; font-size: 13px; font-weight: 600; }
.story-links a:hover, .next:hover { color: var(--accent); }
.other-stories { display: flex; gap: clamp(16px, 2.8vw, 36px); }
.other-stories [aria-current] { color: var(--accent); text-decoration: underline; text-underline-offset: 7px; }
.replay { position: absolute; bottom: -48px; left: 0; color: var(--secondary); gap: 7px; }
.replay:disabled { visibility: hidden; }
@media (prefers-reduced-motion: reduce) { .replay { display: none; } }
.story-links span, .actions span { font-size: 1.35em; line-height: 1; }
.chapter {
  display: grid;
  grid-template-columns: 47% 53%;
  align-items: center;
  scroll-margin-top: var(--header);
  padding-block: 4rem;
}
.chapter + .chapter { border-top: 1px solid var(--rule); }
/* One visible stage plus 60svh of native travel per chapter change.
   Both manual scrolling and chapter buttons measure this same track. */
.pinned { height: 220svh; }
.pinned .stage { position: sticky; top: 0; height: 100svh; }
.pinned .spread {
  position: relative;
  display: grid;
  grid-template-columns: 47% 53%;
  align-items: center;
  min-height: 0;
}
.pinned .chapter {
  grid-area: 1 / 1;
  display: block;
  padding-block: 0;
  border: none;
  z-index: 1;
  transition: opacity .15s ease-in, transform .18s ease-out;
}
.pinned .chapter[inert] {
  pointer-events: none;
  opacity: 0;
  transform: translateY(-10px);
  transition: opacity .09s ease-out, transform .12s;
}
.pinned .chapter.upcoming { transform: translateY(10px); }
.title:focus { outline: none; }
@media (min-width: 760px) {
  .pinned .art { max-width: 100%; }
  /* Leave room for the push-off to the left of the nest. */
  .spread:has(.replay) .art { max-width: 78%; }
}
.chapters, .story-links { background-color: var(--paper); }
.copy { position: relative; }
.kicker {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: clamp(11px, 1vw, 13px);
  letter-spacing: .16em;
  font-weight: 700;
  text-transform: uppercase;
  margin-bottom: clamp(15px, 3svh, 32px);
}
.kicker::before {
  content: '';
  width: 30px;
  height: 2px;
  background: var(--accent);
}
.title {
  color: var(--ink);
  font-size: clamp(56px, min(7.7vw, 12svh), 112px);
  letter-spacing: -.065em;
  line-height: .96;
  font-weight: 700;
}
.title em {
  display: block;
  font-family: var(--font-display);
  font-weight: 400;
  font-size: 1.06em;
  letter-spacing: -.047em;
  color: var(--accent);
}
.intro {
  font-size: clamp(16px, 1.33vw, 19px);
  color: var(--secondary);
  line-height: 1.6;
  max-width: min(92%, 415px);
  margin: clamp(18px, 3svh, 30px) 0;
  text-wrap: pretty;
}
.actions, .choices { gap: clamp(16px, 2.4vw, 36px); flex-wrap: wrap; }
.actions > *, .choices button {
  justify-content: center;
  gap: 12px;
  min-height: 48px;
  font-size: 14px;
  font-weight: 600;
  transition: color .2s, background-color .2s, transform .2s;
}
.join, .choices button {
  padding: 0 24px;
  border-radius: 4px;
  border: 1px solid var(--ink);
}
.join, .choices button[aria-pressed=true] { background: var(--ink); color: var(--paper); }
.join:hover, .choices button:hover { transform: translateY(-2px); }
.choices { gap: 10px; }
.choices button { min-width: 90px; padding-inline: 18px; }
.choices.compact { gap: 8px; }
.choices.compact button { min-width: 0; padding-inline: clamp(11px, 2vw, 22px); }
.chapters {
  position: relative;
  gap: 24px;
  padding-bottom: clamp(14px, 3.5svh, 40px);
  margin-right: 64px;
}
.chapters button {
  color: var(--secondary);
  position: relative;
  flex: 1;
  text-align: left;
  min-height: 48px;
  font-size: 13px;
  font-weight: 600;
  border-top: 1px solid var(--rule);
}
.chapters button[aria-current] { color: var(--ink); font-weight: 700; }
.chapters button span { color: var(--accent); margin-right: 8px; font-size: .85em; }
.chapters i {
  position: absolute;
  inset: -1px 0 auto;
  height: 2px;
  background: currentColor;
  transform-origin: left;
}
@media (max-width: 960px) {
  .frame { width: 92%; }
  .actions { gap: 16px; }
  .actions > * { gap: 7px; }
  .join { padding-inline: 17px; }
}
@media (max-width: 767px) {
  .story { --header: 64px; }
}
@media (max-width: 759px) {
  .frame { width: min(89%, 490px); }
  .story-links { padding-top: 5px; }
  .story-links a { font-size: 12px; gap: 6px; }
  .other-stories { gap: clamp(9px, 3vw, 18px); }
  .other-stories [aria-current] { display: none; }
  .replay { position: static; }
  .actions:has(.replay) { gap: clamp(5px, 2.4vw, 10px); }
  .actions:has(.replay) > * { font-size: 12px; gap: 4px; padding-inline: 0; }
  .actions:has(.replay) .join { padding-inline: clamp(6px, 2.6vw, 11px); }
  .choices button { min-width: 72px; padding-inline: 14px; }
  .chapter, .pinned .spread { grid-template-columns: 100%; }
  .chapter { gap: 26px; padding-block: 30px; }
  .pinned .spread { grid-template-rows: auto minmax(0, 1fr); padding-top: clamp(12px, 2.5svh, 35px); }
  .pinned .art { height: min(94%, 77vw, 410px); width: auto; }
  .pinned .spread:has(.replay) .art { height: min(94%, 63vw, 410px); }
  .chapter:has(.replay) .art { max-width: 63vw; }
  .copy { text-align: center; }
  .kicker { font-size: 10px; margin-bottom: 12px; justify-content: center; }
  .kicker::before { display: none; }
  .title { font-size: clamp(48px, min(15vw, 7.7svh), 78px); }
  .intro { font-size: 15px; line-height: 1.45; margin: 15px auto; max-width: 355px; }
  .actions, .choices { justify-content: center; }
  .actions > *, .choices button { font-size: 13px; min-height: 44px; }
  .chapters { gap: 12px; margin-right: 44px; padding-bottom: max(8px, env(safe-area-inset-bottom)); }
  .chapters button { font-size: 11px; }
  .chapters button span { display: none; }
}
</style>
