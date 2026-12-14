<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import SectionHeader from '../components/ui/SectionHeader.vue'
import type { TeamMember } from '../types'

const selectedMember = ref<TeamMember | null>(null)

function openBio(member: TeamMember) {
  selectedMember.value = member
  document.body.style.overflow = 'hidden'
}

function closeBio() {
  selectedMember.value = null
  document.body.style.overflow = ''
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && selectedMember.value) closeBio()
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  document.body.style.overflow = ''
})

const team: TeamMember[] = [
  {
    initials: 'BA',
    name: 'Bamidele',
    roleShort: 'MD',
    role: 'Managing Director',
    bio: 'Sets company direction as Trovara builds a regenerative food business in Nigeria.',
    fullBio: [
      'Bamidele is the Managing Director of Trovara. He sets long-term direction, commercial strategy, and growth plans, and he checks that spending supports a durable business.',
      'His background is in accounting, audit, and corporate finance in Nigeria and the United Kingdom. He pairs financial discipline with practical farming decisions, and he treats trust as something earned by consistent food quality and care for the land, the people who produce it, and the communities Trovara serves.',
    ],
    image: '/images/team/bamidele-afolabi.png',
    imagePosition: 'center 18%',
  },
  {
    initials: 'AA',
    name: 'Adefemi',
    roleShort: 'CTO',
    role: 'Chief Technology Officer',
    bio: 'Runs the software that connects farm work, traceability, and customer ordering.',
    fullBio: [
      'Adefemi is the Chief Technology Officer of Trovara. He owns the systems that connect farm operations, traceability, customer ordering, and day-to-day field work. As a platform and cloud engineer, he has built and run software across engineering, infrastructure automation, and DevOps, including Kubernetes, Terraform, AWS, Azure, and modern CI/CD. His technology career spans Nigeria, Europe (including the Netherlands), and the United States.',
      'At Trovara he works across the stack: resilient cloud foundations, offline-friendly field tools, secure customer accounts, and machine learning that turns farm data into forecasts, advisory, and automation. With formal training in data science, machine learning, and artificial intelligence, plus hands-on work building AI-powered software, he focuses on tools that solve real farming problems and keep soil records tied to what reaches the plate.',
    ],
    image: '/images/team/adefemi-afuwape.png',
    imagePosition: 'center 42%',
  },
  {
    initials: 'AY',
    name: 'Ayodeji',
    roleShort: 'COO',
    role: 'Head of Operations',
    bio: 'Runs day-to-day production, supply chain, and fulfilment.',
    fullBio: [
      'Ayodeji is the Head of Operations at Trovara. He runs operational strategy and execution across farm production, supply chain coordination, customer fulfilment, and daily business work. His background covers operations management, process improvement, and agricultural systems, with a focus on processes that farmers, partners, and customers can rely on.',
      'He coordinates farm activities and logistics, product quality, and work across technology, commercial, and production teams so plans turn into consistent delivery as the business grows.',
      'He cares about clear accountability and transparent farming practices that make Trovara more efficient without losing track of what happens on the ground.',
    ],
    image: '/images/team/ayodeji.png',
    imagePosition: '28% 18%',
  },
  {
    initials: 'SA',
    name: 'Samuel',
    roleShort: 'CGO',
    role: 'Chief Growth Officer',
    bio: 'Builds partnerships and market reach as each harvest window opens.',
    fullBio: [
      'Samuel is the Chief Growth Officer of Trovara. He leads partnerships, market development, and the relationships that connect farm production to homes, kitchens, and trade buyers. He shapes how Trovara reaches customers across Nigeria as each harvest window opens.',
      'His focus is disciplined growth: clear offtake conversations, trusted wholesale relationships, and customer experiences that match regenerative farming. He believes Trovara grows best when quality, transparency, and long-term partnerships move together.',
    ],
    image: '/images/team/samuel-afolabi.png',
    imagePosition: 'center 18%',
  },
]
</script>

<template>
  <div>

    <section id="story" class="container-trovara grid md:grid-cols-2 items-center gap-8 md:gap-16 pt-32 pb-16 md:pt-40">
      <div>
        <h1 class="farm-title text-5xl md:text-6xl lg:text-7xl">Our first coconut seedlings</h1>
        <p class="mt-7 leading-7 text-(--tv-note)">
          Trovara started with a handful of coconut seedlings in Ogun State.
          Our name means “to find”. One of our first jobs was finding varieties that would grow well on this land.
        </p>
        <p class="mt-4 leading-7 text-(--tv-note)">
          Our 24-acre plan now includes plantain, oil palm, pasture-raised chickens and laying hens. We’re finding ways to return what’s left after harvest to the soil, starting with coconut husks as mulch.
        </p>
        <div class="mt-5 flex flex-wrap gap-x-6">
          <RouterLink to="/farm/" class="farm-link">How we farm</RouterLink>
          <RouterLink to="/products/" class="farm-link">Harvest forecasts</RouterLink>
        </div>
      </div>
      <img src="/images/products/story-coconut.webp" class="mx-auto w-4/5 max-w-108" alt="Mature coconut in its fibrous shell" />
    </section>

    <section class="bg-trovara-light py-14 md:py-18">
      <div class="container-trovara grid md:grid-cols-2 gap-10 md:gap-16">
        <div>
          <h2 class="farm-title text-4xl mb-5">Our first harvests</h2>
          <p class="leading-7 text-(--tv-note)">
            We expect our first palm oil and chicken in December 2026, plantain in March 2027 and coconut in June 2027.
            These are forecasts. We’ll confirm a date for eggs when the flock is ready.
          </p>
        </div>
        <div>
          <h2 class="farm-title text-4xl mb-5">Why we keep records</h2>
          <p class="leading-7 text-(--tv-note)">
            A buyer should be able to ask where a product grew, when it was picked and how it was handled.
            We’re building our records around those questions as we prepare to supply customers across Nigeria.
          </p>
        </div>
      </div>
    </section>

    <section class="container-trovara py-16">
      <h2 class="farm-title text-4xl mb-8">Our mission</h2>
      <p class="max-w-3xl text-lg leading-8 text-(--tv-note)">
        We want people to know where their food came from. For Trovara, that means keeping reliable records,
        reducing waste and working with our neighbours to care for the soil. Our longer-term goal is to make
        traceable food from African farms a dependable choice for households and businesses.
      </p>
    </section>

    <!-- Team -->
    <section class="py-16 border-y border-(--tv-border)">
      <div class="container-trovara">
        <SectionHeader title="Meet the team" />
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
          <article
            v-for="member in team"
            :key="member.name"
            class="team-card p-5 text-center"
          >
            <button
              type="button"
              class="team-card__button w-full text-center outline-hidden focus-visible:ring-2 focus-visible:ring-trovara-green focus-visible:ring-offset-2 rounded-xl"
              :aria-label="`Read more about ${member.name}, ${member.role}`"
              @click="openBio(member)"
            >
              <div class="team-avatar mx-auto mb-4" aria-hidden="true">
                <div class="team-avatar__inner">
                  <div class="team-avatar__face team-avatar__front">
                    <img
                      v-if="member.image"
                      :src="member.image"
                      :alt="`${member.name}, ${member.role} at Trovara Farm`"
                      class="team-avatar__photo"
                      :style="{ objectPosition: member.imagePosition || 'center top' }"
                      width="112"
                      height="112"
                      loading="eager"
                      decoding="async"
                    />
                    <div v-else class="team-avatar__initials">
                      <span>{{ member.initials }}</span>
                    </div>
                  </div>
                  <div class="team-avatar__face team-avatar__back">
                    <img
                      src="/brand/trovara-monogram-tile-v1.svg"
                      alt=""
                      class="team-avatar__logo"
                      width="56"
                      height="56"
                    />
                  </div>
                </div>
              </div>
              <h3 class="team-card__name font-bold text-trovara-dark underline-offset-4">{{ member.name }}</h3>
              <p class="text-trovara-green text-sm font-medium mb-3" :title="member.role">{{ member.roleShort }}</p>
              <p class="text-gray-500 text-sm leading-relaxed">{{ member.bio }}</p>
              <span class="mt-4 inline-flex text-sm font-bold text-trovara-green">
                Read more →
              </span>
            </button>
          </article>
        </div>
      </div>
    </section>

    <Teleport to="body">
      <div
        v-if="selectedMember"
        class="fixed inset-0 z-90 grid place-items-center bg-black/70 p-4"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="`team-bio-${selectedMember.name}`"
        @click.self="closeBio"
      >
        <div class="w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl md:p-8">
          <div class="flex items-start justify-between gap-4">
            <div class="flex items-start gap-4">
              <img
                v-if="selectedMember.image"
                :src="selectedMember.image"
                :alt="selectedMember.name"
                class="h-16 w-16 rounded-full object-cover ring-4 ring-trovara-green/10"
                :style="{ objectPosition: selectedMember.imagePosition || 'center top' }"
                width="64"
                height="64"
              />
              <div v-else class="h-16 w-16 rounded-full bg-trovara-green flex items-center justify-center">
                <span class="text-trovara-gold font-black text-lg">{{ selectedMember.initials }}</span>
              </div>
              <div>
                <p class="text-xs font-black uppercase tracking-[0.2em] text-trovara-green">Bio</p>
                <h3 :id="`team-bio-${selectedMember.name}`" class="mt-1 text-2xl font-black text-trovara-dark">
                  {{ selectedMember.name }}
                </h3>
                <p class="mt-1 text-sm font-semibold text-trovara-green">{{ selectedMember.role }}</p>
              </div>
            </div>
            <button
              type="button"
              class="grid h-10 w-10 place-items-center rounded-xl border border-gray-200 text-xl text-trovara-dark"
              aria-label="Close biography"
              @click="closeBio"
            >
              ×
            </button>
          </div>
          <div class="mt-6 space-y-4 border-t border-gray-100 pt-6">
            <p
              v-for="(paragraph, index) in selectedMember.fullBio"
              :key="index"
              class="text-sm leading-7 text-gray-600"
            >
              {{ paragraph }}
            </p>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- CTA -->
    <section class="py-16 text-center">
      <div class="container-trovara max-w-2xl mx-auto">
        <h2 class="farm-title text-4xl mb-4">Working with Trovara</h2>
        <p class="text-(--tv-note) mb-6">Tell us what you’d like to buy or distribute and where you’re based.</p>
        <RouterLink to="/contact" class="btn-primary">
          Contact Trovara Farm
        </RouterLink>
      </div>
    </section>

  </div>
</template>

<style scoped>
.team-avatar {
  position: relative;
  width: 7rem;
  height: 7rem;
  border-radius: 9999px;
  perspective: 1200px;
  isolation: isolate;
}

.team-avatar::before {
  position: absolute;
  inset: 0;
  z-index: 0;
  border-radius: inherit;
  background:
    radial-gradient(circle at 30% 25%, rgb(232 164 39 / 0.22), transparent 55%),
    #1a6b3c;
  box-shadow: 0 0 0 4px rgb(26 107 60 / 0.1);
  content: '';
}

.team-avatar__inner {
  position: relative;
  z-index: 1;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  -webkit-transform-style: preserve-3d;
  transform-origin: center;
  will-change: transform;
}

.team-avatar__face {
  position: absolute;
  inset: 0;
  border-radius: 9999px;
  overflow: hidden;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  box-shadow: 0 0 0 4px rgb(26 107 60 / 0.1);
  transition: box-shadow 0.45s ease;
}

.team-avatar__front {
  background: #edf7f1;
  transform: translateZ(1px);
}

.team-avatar__photo {
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: grayscale(1) brightness(0.75) contrast(1.25);
  transition: filter 0.45s ease;
}

.team-avatar__initials {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  background: #1a6b3c;
  color: #e8a427;
  font-size: 1.25rem;
  font-weight: 900;
}

.team-avatar__back {
  display: grid;
  place-items: center;
  background:
    radial-gradient(circle at 30% 25%, rgb(232 164 39 / 0.28), transparent 55%),
    #1a6b3c;
  transform: rotateY(180deg) translateZ(1px);
}

.team-avatar__logo {
  width: 3.5rem;
  height: 3.5rem;
  border-radius: 0.9rem;
  box-shadow: 0 8px 20px rgb(0 0 0 / 0.22);
}

@keyframes team-avatar-spin {
  0% {
    transform: rotateY(0deg) scale(1);
  }

  42% {
    transform: rotateY(180deg) scale(1.06);
  }

  /* Hold the logo face briefly so the mid-spin read isn’t a blink. */
  58% {
    transform: rotateY(180deg) scale(1.06);
  }

  100% {
    transform: rotateY(360deg) scale(1);
  }
}

.team-card:hover .team-avatar__inner,
.team-card:focus-within .team-avatar__inner {
  animation: team-avatar-spin 1.6s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

.team-card:hover .team-avatar__photo,
.team-card:focus-within .team-avatar__photo {
  filter: grayscale(0) brightness(1) contrast(1);
}

.team-card:hover .team-avatar__face,
.team-card:focus-within .team-avatar__face {
  box-shadow:
    0 0 0 4px rgb(26 107 60 / 0.18),
    0 12px 28px rgb(26 107 60 / 0.18);
}

.team-card:hover .team-card__name,
.team-card:focus-within .team-card__name {
  text-decoration: underline;
}

@media (prefers-reduced-motion: reduce) {
  .team-card:hover .team-avatar__inner,
  .team-card:focus-within .team-avatar__inner {
    animation: none;
  }

  .team-card:hover .team-avatar__photo,
  .team-card:focus-within .team-avatar__photo {
    filter: grayscale(0) brightness(1) contrast(1);
  }
}
</style>
