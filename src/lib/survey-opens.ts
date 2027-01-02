const lifetime = 30 * 60 * 1000
const prefix = 'trovara-survey-open:'
const sources = ['qr', 'whatsapp', 'telegram', 'linkedin', 'instagram', 'facebook', 'tiktok', 'website', 'referral']
export const websiteSurvey = '/survey/?utm_source=website&utm_medium=navigation&utm_campaign=food_survey'
type Visit = { id: string; started: number; recorded: boolean }
const visits = new Map<string, Visit>()
const pending = new Set<string>()

export function surveyChannel(search: string) {
  const params = new URLSearchParams(search)
  const source = params.get('utm_source')?.trim().toLowerCase()
  if (source) return sources.includes(source) ? source : 'other'
  return /^TRV[A-Z0-9]{6,24}$/i.test(params.get('ref')?.trim() ?? '') ? 'referral' : 'untracked'
}

function remember(channel: string, visit: Visit) {
  visits.set(channel, visit)
  try {
    sessionStorage.setItem(prefix + channel, JSON.stringify(visit))
  } catch { /* Memory alone works when tab storage is unavailable. */ }
}

export function forgetSurveyVisits() {
  visits.clear()
  try {
    for (const channel of [...sources, 'other', 'untracked']) sessionStorage.removeItem(prefix + channel)
  } catch { /* Storage is optional. */ }
}

function getVisit(channel: string): Visit {
  let visit = visits.get(channel)
  if (!visit) {
    try {
      visit = JSON.parse(sessionStorage.getItem(prefix + channel) ?? 'null')
    } catch { /* No usable stored visit. */ }
  }
  if (visit && typeof visit.id === 'string' && Date.now() - visit.started < lifetime) return visit
  return { id: crypto.randomUUID(), started: Date.now(), recorded: false }
}

// One open per tab and channel in a 30-minute window. Never send the page URL,
// referrer, referral code, form answers or a persistent visitor identifier.
export async function recordSurveyOpen(allowed: boolean) {
  if (!allowed || document.visibilityState !== 'visible') return
  const channel = surveyChannel(window.location.search)
  if (pending.has(channel)) return
  pending.add(channel)
  try {
    const visit = getVisit(channel)
    if (visit.recorded) return
    remember(channel, visit)
    const result = await fetch('/.netlify/functions/survey', {
      method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event: 'open', analyticsConsent: true, channel, visitId: visit.id }),
    })
    if (result.ok && visits.get(channel) === visit) remember(channel, { ...visit, recorded: true })
  } catch { /* A measurement failure must never interfere with a survey. */ }
  finally { pending.delete(channel) }
}
