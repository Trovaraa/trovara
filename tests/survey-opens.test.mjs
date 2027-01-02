import assert from 'node:assert/strict'
import { test } from 'node:test'
import { forgetSurveyVisits, recordSurveyOpen, surveyChannel } from '../src/lib/survey-opens.ts'

test('existing Trovara campaign links and referrals use the same channel vocabulary as OS', () => {
  for (const source of ['qr', 'telegram', 'whatsapp', 'facebook', 'instagram', 'linkedin', 'tiktok', 'website']) {
    assert.equal(surveyChannel(`?utm_source=${source}&utm_medium=offline&utm_campaign=food_survey`), source)
  }
  assert.equal(surveyChannel('?ref=TRVABCDEF'), 'referral')
  assert.equal(surveyChannel('?utm_source=SECRET'), 'other')
  assert.equal(surveyChannel(''), 'untracked')
})

test('only measures visible, consented visits and retries with the same anonymous ID', async (t) => {
  const requests = []
  const storage = new Map()
  const original = globalThis.fetch
  t.after(() => {
    forgetSurveyVisits()
    globalThis.fetch = original
    delete globalThis.window
    delete globalThis.document
    delete globalThis.sessionStorage
  })
  globalThis.window = { location: { search: '?utm_source=qr&ref=TRVSECRET' } }
  globalThis.document = { visibilityState: 'hidden' }
  globalThis.sessionStorage = {
    getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key),
  }
  t.mock.timers.enable({ apis: ['Date'], now: 1000 })
  globalThis.fetch = async (url, options) => {
    requests.push({ url, options })
    if (requests.length === 1) throw new Error('offline')
    return { ok: true }
  }
  await recordSurveyOpen(true)
  document.visibilityState = 'visible'
  await recordSurveyOpen(false)
  assert.equal(requests.length, 0)
  assert.equal(storage.size, 0)
  await Promise.all([recordSurveyOpen(true), recordSurveyOpen(true)])
  assert.equal(requests.length, 1)
  await recordSurveyOpen(true)
  await recordSurveyOpen(true)
  assert.equal(requests.length, 2)
  assert.equal(requests[0].options.body, requests[1].options.body)
  assert.equal(requests[0].options.referrerPolicy, 'no-referrer')
  assert.equal(requests[0].options.credentials, 'omit')
  assert.equal(JSON.stringify(requests).includes('SECRET'), false)
  const payload = JSON.parse(requests[0].options.body)
  assert.deepEqual(payload, { event: 'open', analyticsConsent: true, channel: 'qr', visitId: payload.visitId })
  window.location.search = '?utm_source=telegram'
  await recordSurveyOpen(true)
  assert.equal(JSON.parse(requests[2].options.body).channel, 'telegram')
  window.location.search = '?utm_source=qr'
  t.mock.timers.tick(1800000)
  await recordSurveyOpen(true)
  assert.notEqual(JSON.parse(requests[3].options.body).visitId, payload.visitId)
  forgetSurveyVisits()
  assert.equal(storage.size, 0)
})
