<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { submitContactForm } from '../lib/contact'
import { MARKETING_LEAD_CONSENT_VERSION } from '../lib/marketing-lead-consent'
import { CONTACT_EMAILS } from '../lib/contact-emails'
import { buildWhatsAppLink } from '../lib/whatsapp'
import { TELEGRAM_CUSTOMER_BOT, TELEGRAM_ORDER_URL } from '../lib/telegram'
import BrandIcon from '../components/brand/BrandIcon.vue'

const contactWhatsAppLink = buildWhatsAppLink(
  "Hi Trovara Farm, I'd like to get in touch about your products.",
)

const route = useRoute()
const submitted = ref(false)
const submitting = ref(false)
const submitError = ref('')

const FIELD_LIMITS = {
  name: 120,
  email: 254,
  phone: 40,
  message: 4000,
} as const

const form = reactive({
  name: '',
  email: '',
  phone: '',
  subject: 'general',
  message: '',
  consent: false,
  honey: '',
})

const validSubjects = new Set([
  'general',
  'bulk-order',
  'waitlist',
  'shop',
  'farm-visit',
  'farm-os',
  'farm-advisory',
  'partnership',
  'export',
  'media',
  'other',
])

watch(
  () => route.query.subject,
  (value) => {
    if (typeof value === 'string' && validSubjects.has(value)) {
      form.subject = value
    }
  },
  { immediate: true },
)

const subjects = [
  { value: 'general',       label: 'General Enquiry' },
  { value: 'bulk-order',    label: 'Bulk Order / Wholesale' },
  { value: 'waitlist',      label: 'Product Waitlist / Availability' },
  { value: 'shop',          label: 'Shop Account / Orders' },
  { value: 'farm-visit',    label: 'Farm Visit' },
  { value: 'farm-os',       label: 'Trovara Farm OS (Operations System)' },
  { value: 'farm-advisory', label: 'Farm Advisory Services' },
  { value: 'partnership',   label: 'Distribution Partnership' },
  { value: 'export',        label: 'Export Enquiry' },
  { value: 'media',         label: 'Media & Press' },
  { value: 'other',         label: 'Other' },
]

function resetForm() {
  submitted.value = false
  submitError.value = ''
  Object.assign(form, {
    name: '',
    email: '',
    phone: '',
    subject: 'general',
    message: '',
    consent: false,
    honey: '',
  })
}

function validateContactForm(): string | null {
  const name = form.name.trim()
  const email = form.email.trim()
  const phone = form.phone.trim()
  const message = form.message.trim()

  if (!name || name.length > FIELD_LIMITS.name) {
    return `Please enter your name (max ${FIELD_LIMITS.name} characters).`
  }
  if (!email || email.length > FIELD_LIMITS.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return 'Please enter a valid email address.'
  }
  if (phone.length > FIELD_LIMITS.phone) {
    return `Phone number is too long (max ${FIELD_LIMITS.phone} characters).`
  }
  if (!message || message.length > FIELD_LIMITS.message) {
    return `Please enter a message (max ${FIELD_LIMITS.message} characters).`
  }
  if (!validSubjects.has(form.subject)) {
    return 'Please choose a valid subject.'
  }
  if (!form.consent) {
    return 'Please consent to Trovara processing your enquiry details.'
  }
  return null
}

async function handleSubmit() {
  submitError.value = ''

  // Honeypot: bots that fill hidden fields get a fake success.
  if (form.honey.trim() !== '') {
    submitted.value = true
    return
  }

  const validationError = validateContactForm()
  if (validationError) {
    submitError.value = validationError
    return
  }

  submitting.value = true

  const result = await submitContactForm({
    name: form.name.trim().slice(0, FIELD_LIMITS.name),
    email: form.email.trim().slice(0, FIELD_LIMITS.email),
    phone: form.phone.trim().slice(0, FIELD_LIMITS.phone),
    subject: form.subject,
    message: form.message.trim().slice(0, FIELD_LIMITS.message),
    consent: true,
    consentVersion: MARKETING_LEAD_CONSENT_VERSION,
    honey: form.honey,
  })

  submitting.value = false

  if (!result.ok) {
    submitError.value = result.error ?? 'Something went wrong. Please try again.'
    return
  }

  submitted.value = true
}

const contactInfo = [
  { label: 'Location', value: 'Trovara Farm, Abeokuta.' },
  { label: 'Phone', value: '+234 803 135 0724', href: 'tel:+2348031350724' },
  { label: 'General', value: CONTACT_EMAILS.hello, href: `mailto:${CONTACT_EMAILS.hello}` },
  { label: 'Finance', value: CONTACT_EMAILS.finance, href: `mailto:${CONTACT_EMAILS.finance}` },
]
</script>

<template>
  <div>

    <!-- Hero -->
    <header class="page-intro">
      <h1>Contact the farm</h1>
      <p>Ask us about a harvest, a wholesale order or a visit. We’ll reply within 24 business hours.</p>
    </header>

    <!-- Contact Section -->
    <section class="pb-20">
      <div class="container-trovara">
        <div class="grid md:grid-cols-5 gap-12 lg:gap-16">

          <!-- Contact Info -->
          <div class="md:col-span-2">
            <h2 class="farm-title text-3xl mb-7">Get in touch</h2>
            <div class="space-y-6">
              <div v-for="info in contactInfo" :key="info.label">
                <div class="farm-label mb-1">{{ info.label }}</div>
                <a
                  v-if="'href' in info"
                  class="font-medium hover:underline"
                  :href="info.href"
                >{{ info.value }}</a>
                <div v-else class="font-medium">{{ info.value }}</div>
              </div>
            </div>

            <div class="mt-10 border-t border-(--tv-border) pt-6">
              <h3 class="farm-title text-2xl mb-3">Ordering in bulk?</h3>
              <p class="text-(--tv-note) leading-relaxed mb-4">
                Choose “Bulk Order / Wholesale” and tell us how much you need, how often and where we’d deliver.
              </p>
              <div class="flex flex-wrap gap-x-6">
                <a
                  v-if="TELEGRAM_ORDER_URL"
                  :href="TELEGRAM_ORDER_URL"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="farm-link"
                >
                  Chat on Telegram
                  <span class="ml-2 font-normal">@{{ TELEGRAM_CUSTOMER_BOT }}</span>
                </a>
                <a
                  :href="contactWhatsAppLink"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="farm-link"
                >
                  WhatsApp Enquiry
                </a>
              </div>
            </div>
          </div>

          <!-- Form -->
          <div class="md:col-span-3">
            <div class="border-t border-(--tv-border) pt-7">

              <!-- Success State -->
              <div v-if="submitted" class="text-center py-12">
                <BrandIcon name="sprout" class="w-16 h-16 mx-auto mb-4" />
                <h3 class="text-2xl font-black text-trovara-dark mb-3">Message Received!</h3>
                <p class="text-gray-500 mb-6">
                  Thank you for reaching out to Trovara Farm. We'll get back to you within 24 business hours.
                </p>
                <button
                  class="btn-primary"
                  @click="resetForm"
                >
                  Send Another Message
                </button>
              </div>

              <!-- Form State -->
              <form v-else @submit.prevent="handleSubmit" class="space-y-6">
                <input
                  v-model="form.honey"
                  type="text"
                  name="_honey"
                  tabindex="-1"
                  autocomplete="off"
                  class="hidden"
                  aria-hidden="true"
                />
                <div class="grid sm:grid-cols-2 gap-6">
                  <div>
                    <label for="contact-name" class="block text-sm font-semibold text-trovara-dark mb-2">
                      Full Name <span class="text-trovara-green">*</span>
                    </label>
                    <input
                      id="contact-name"
                      v-model="form.name"
                      type="text"
                      autocomplete="name"
                      required
                      :maxlength="FIELD_LIMITS.name"
                      placeholder="Ada Okonkwo"
                      class="w-full px-4 py-3 rounded-sm border border-(--tv-note) bg-(--tv-surface) focus:outline-hidden focus:ring-2 focus:ring-trovara-green/30 focus:border-trovara-green transition text-trovara-dark placeholder:text-(--tv-note) text-sm"
                    />
                  </div>
                  <div>
                    <label for="contact-email" class="block text-sm font-semibold text-trovara-dark mb-2">
                      Email Address <span class="text-trovara-green">*</span>
                    </label>
                    <input
                      id="contact-email"
                      v-model="form.email"
                      type="email"
                      autocomplete="email"
                      inputmode="email"
                      required
                      :maxlength="FIELD_LIMITS.email"
                      placeholder="you@example.com"
                      class="w-full px-4 py-3 rounded-sm border border-(--tv-note) bg-(--tv-surface) focus:outline-hidden focus:ring-2 focus:ring-trovara-green/30 focus:border-trovara-green transition text-trovara-dark placeholder:text-(--tv-note) text-sm"
                    />
                  </div>
                </div>

                <div class="grid sm:grid-cols-2 gap-6">
                  <div>
                    <label for="contact-phone" class="block text-sm font-semibold text-trovara-dark mb-2">
                      Phone Number
                    </label>
                    <input
                      id="contact-phone"
                      v-model="form.phone"
                      type="tel"
                      autocomplete="tel"
                      inputmode="tel"
                      :maxlength="FIELD_LIMITS.phone"
                      placeholder="+234 810 000 0000"
                      class="w-full px-4 py-3 rounded-sm border border-(--tv-note) bg-(--tv-surface) focus:outline-hidden focus:ring-2 focus:ring-trovara-green/30 focus:border-trovara-green transition text-trovara-dark placeholder:text-(--tv-note) text-sm"
                    />
                  </div>
                  <div>
                    <label for="contact-subject" class="block text-sm font-semibold text-trovara-dark mb-2">
                      Subject <span class="text-trovara-green">*</span>
                    </label>
                    <select
                      id="contact-subject"
                      v-model="form.subject"
                      required
                      class="w-full px-4 py-3 rounded-sm border border-(--tv-note) bg-(--tv-surface) focus:outline-hidden focus:ring-2 focus:ring-trovara-green/30 focus:border-trovara-green transition text-trovara-dark text-sm"
                    >
                      <option v-for="s in subjects" :key="s.value" :value="s.value">
                        {{ s.label }}
                      </option>
                    </select>
                  </div>
                </div>

                <div>
                  <label for="contact-message" class="block text-sm font-semibold text-trovara-dark mb-2">
                    Message <span class="text-trovara-green">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    v-model="form.message"
                    required
                    rows="5"
                    :maxlength="FIELD_LIMITS.message"
                    placeholder="Tell us how we can help you..."
                    class="w-full px-4 py-3 rounded-sm border border-(--tv-note) bg-(--tv-surface) focus:outline-hidden focus:ring-2 focus:ring-trovara-green/30 focus:border-trovara-green transition text-trovara-dark placeholder:text-(--tv-note) text-sm resize-none"
                  />
                  <p class="mt-1.5 text-xs text-gray-400 text-right">
                    {{ form.message.length }} / {{ FIELD_LIMITS.message }}
                  </p>
                </div>

                <label class="flex items-start gap-3 text-xs leading-relaxed text-gray-600 cursor-pointer">
                  <input
                    v-model="form.consent"
                    type="checkbox"
                    required
                    class="mt-0.5 h-6 w-6 flex-shrink-0 rounded-sm border-gray-300 text-trovara-green focus:ring-trovara-gold"
                    :disabled="submitting"
                  />
                  <span>
                    I agree that Trovara Farm may process my details to respond to this enquiry, as described in the
                    <RouterLink to="/privacy" class="font-semibold text-trovara-green underline underline-offset-2 hover:text-trovara-dark">
                      Privacy Notice
                    </RouterLink>.
                  </span>
                </label>

                <button
                  type="submit"
                  :disabled="submitting"
                  class="btn-primary w-full py-4 text-base"
                  :class="submitting ? 'opacity-75 cursor-not-allowed' : ''"
                >
                  <span v-if="submitting" class="flex items-center justify-center gap-2">
                    <svg class="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
                      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                    </svg>
                    Sending...
                  </span>
                  <span v-else>Send Message →</span>
                </button>
                <p v-if="submitError" class="text-sm text-red-600" role="alert">
                  {{ submitError }}
                </p>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>

  </div>
</template>
