// Cloudflare Worker for the API (also used by the local dev server).
// This file has no imports, so the site manifest can deploy it on its own.
// It validates every form post and returns a reference. Connect the routes to
// email, a booking system or a D1 table when you want to keep the requests.

const DAY = 86_400_000

function iso(d) {
  return d.toISOString().slice(0, 10)
}

function hash(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

function seasonOf(month) {
  if (month === 11 || month <= 1 || (month >= 5 && month <= 8)) return 'Peak'
  if (month === 2) return 'Standard'
  return 'Low'
}

const SEASON_FACTOR = { Peak: 1.12, Standard: 1, Low: 0.88 }

function departuresFor(tour, today = new Date(), count = 10) {
  const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()) + 14 * DAY)
  const offset = (tour.departs.weekday - start.getUTCDay() + 7) % 7
  const first = start.getTime() + offset * DAY
  const out = []
  for (let i = 0; i < count; i++) {
    const d = new Date(first + i * tour.departs.every * DAY)
    const date = iso(d)
    const season = seasonOf(d.getUTCMonth())
    const h = hash(tour.slug + date)
    const seatsLeft = h % 7 === 3 ? 0 : 1 + (h % tour.groupMax)
    out.push({ date, season, seatsLeft, price: Math.round((tour.price * SEASON_FACTOR[season]) / 10) * 10 })
  }
  return out
}

// ---------------------------------------------------------------------------
// Validation (same rules as public/js/validation.js)

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PHONE = /^[+()\d\s-]{7,20}$/
const str = (v) => (typeof v === 'string' ? v.trim() : '')
const int = (v) => (typeof v === 'number' && Number.isInteger(v) ? v : Number.NaN)
const MAX_PARTY = 8

function validateBookingStep(step, input, data, today = new Date()) {
  const errors = {}
  if (step === 0) {
    const tour = data.tours.find((t) => t.slug === str(input.tour))
    if (!tour) errors.tour = 'Choose a tour.'
    const adults = int(input.adults)
    const children = int(input.children)
    if (!(adults >= 1)) errors.adults = 'At least one adult must travel.'
    if (!(children >= 0)) errors.children = 'Enter the number of children.'
    if (adults + children > MAX_PARTY) errors.adults = `For parties over ${MAX_PARTY}, contact us for a private departure.`
    if (!data.roomTypes.some((r) => r.id === input.room)) errors.room = 'Choose a room type.'
    const addOns = Array.isArray(input.addOns) ? input.addOns : []
    if (!addOns.every((a) => data.addOns.some((o) => o.id === a))) errors.addOns = 'Remove the unknown extra.'
    if (tour) {
      const date = str(input.date)
      const dep = departuresFor(tour, today).find((d) => d.date === date)
      if (!date) errors.date = 'Choose a departure date.'
      else if (!dep) errors.date = 'That departure is no longer available. Choose another date.'
      else if (dep.seatsLeft === 0) errors.date = 'That departure is full. Choose another date.'
      else if (!errors.adults && adults + (children || 0) > dep.seatsLeft)
        errors.adults = `Only ${dep.seatsLeft} ${dep.seatsLeft === 1 ? 'place is' : 'places are'} left on this date.`
    }
  }
  if (step === 1) {
    const name = str(input.name)
    if (name.length < 2) errors.name = 'Enter the lead traveller’s full name.'
    else if (name.length > 120) errors.name = 'Keep the name under 120 characters.'
    if (!EMAIL.test(str(input.email))) errors.email = 'Enter a valid email address.'
    if (!PHONE.test(str(input.phone))) errors.phone = 'Enter a phone number with country code.'
    if (!str(input.country)) errors.country = 'Choose your country of residence.'
    if (str(input.notes).length > 1000) errors.notes = 'Keep notes under 1,000 characters.'
  }
  if (step === 2) {
    if (input.terms !== true) errors.terms = 'Accept the booking conditions to continue.'
  }
  return errors
}

function validateBooking(input, data, today = new Date()) {
  return {
    ...validateBookingStep(2, input, data, today),
    ...validateBookingStep(1, input, data, today),
    ...validateBookingStep(0, input, data, today),
  }
}

function quote(tour, price, input, data) {
  const room = data.roomTypes.find((r) => r.id === input.room) ?? data.roomTypes[0]
  const childPrice = Math.round(price * 0.75)
  const base = price * input.adults + childPrice * input.children
  const supplement = Math.round(base * room.supplement)
  const party = input.adults + input.children
  const extras = data.addOns
    .filter((a) => input.addOns.includes(a.id))
    .map((a) => ({ ...a, total: a.id === 'guide' ? a.price * tour.days : a.price * party }))
  const total = base + supplement + extras.reduce((s, e) => s + e.total, 0)
  return { childPrice, base, supplement, extras, total, deposit: Math.round(total * 0.2) }
}

function validateEnquiry(input) {
  const errors = {}
  if (str(input.name).length < 2) errors.name = 'Enter your full name.'
  if (!EMAIL.test(str(input.email))) errors.email = 'Enter a valid email address.'
  const phone = str(input.phone)
  if (phone && !PHONE.test(phone)) errors.phone = 'Enter a valid phone number.'
  if (!str(input.topic)) errors.topic = 'Choose what your message is about.'
  const travellers = int(input.travellers)
  if (input.travellers !== undefined && input.travellers !== null && !(travellers >= 1 && travellers <= 40))
    errors.travellers = 'Enter between 1 and 40 travellers.'
  const month = str(input.month)
  if (month && !/^\d{4}-\d{2}$/.test(month)) errors.month = 'Choose a month.'
  const message = str(input.message)
  if (message.length < 10) errors.message = 'Tell us a little more (at least 10 characters).'
  else if (message.length > 2000) errors.message = 'Keep your message under 2,000 characters.'
  return errors
}

function validateReview(input, data) {
  const errors = {}
  if (str(input.name).length < 2) errors.name = 'Enter your name.'
  if (!data.tours.some((t) => t.slug === str(input.tour))) errors.tour = 'Choose the tour you took.'
  const rating = int(input.rating)
  if (!(rating >= 1 && rating <= 5)) errors.rating = 'Choose a rating from 1 to 5 stars.'
  const title = str(input.title)
  if (title.length < 3) errors.title = 'Add a short headline.'
  else if (title.length > 80) errors.title = 'Keep the headline under 80 characters.'
  const body = str(input.body)
  if (body.length < 20) errors.body = 'Write at least 20 characters about your trip.'
  else if (body.length > 1500) errors.body = 'Keep your review under 1,500 characters.'
  return errors
}

function validateSubscribe(input) {
  return EMAIL.test(str(input.email)) ? {} : { email: 'Enter a valid email address.' }
}

// ---------------------------------------------------------------------------

const reference = (prefix) => `${prefix}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`

async function readBody(req) {
  try {
    const body = await req.json()
    return body && typeof body === 'object' && !Array.isArray(body) ? body : null
  } catch {
    return null
  }
}

const invalid = (fieldErrors) => Response.json({ error: 'Please check the highlighted fields.', fieldErrors }, { status: 422 })
const badJson = () => Response.json({ error: 'Send a JSON object.' }, { status: 400 })

let cache = null

async function getData(env, url) {
  if (cache) return cache
  const res = await env.ASSETS.fetch(new Request(new URL('/data/tours.json', url)))
  if (!res.ok) throw new Error('Could not load tour data')
  const payload = await res.json()
  cache = { tours: payload.tours, addOns: payload.addOns, roomTypes: payload.roomTypes }
  return cache
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const path = url.pathname.replace(/\/+$/, '') || '/'
    if (!path.startsWith('/api/')) return env.ASSETS.fetch(request)

    const method = request.method.toUpperCase()

    if (path === '/api/health' && method === 'GET') return Response.json({ ok: true })

    const depMatch = path.match(/^\/api\/tours\/([^/]+)\/departures$/)
    if (depMatch && method === 'GET') {
      const data = await getData(env, url)
      let slug = depMatch[1]
      try {
        slug = decodeURIComponent(slug)
      } catch {
        /* keep raw */
      }
      const tour = data.tours.find((t) => t.slug === slug)
      if (!tour) return Response.json({ error: 'Tour not found' }, { status: 404 })
      return Response.json({ departures: departuresFor(tour) })
    }

    if (method === 'POST' && ['/api/bookings', '/api/enquiries', '/api/reviews', '/api/subscribe'].includes(path)) {
      const body = await readBody(request)
      if (!body) return badJson()
      const data = await getData(env, url)

      if (path === '/api/bookings') {
        const errors = validateBooking(body, data)
        if (Object.keys(errors).length) return invalid(errors)
        const tour = data.tours.find((t) => t.slug === body.tour)
        const dep = tour ? departuresFor(tour).find((d) => d.date === body.date) : null
        if (!tour || !dep) return invalid({ tour: 'Choose a tour.', date: 'That departure is no longer available. Choose another date.' })
        const q = quote(
          tour,
          dep.price,
          { adults: body.adults, children: body.children, room: body.room, addOns: Array.isArray(body.addOns) ? body.addOns : [] },
          data,
        )
        return Response.json({ ok: true, reference: reference('UG'), total: q.total, deposit: q.deposit }, { status: 201 })
      }

      if (path === '/api/enquiries') {
        const errors = validateEnquiry(body)
        if (Object.keys(errors).length) return invalid(errors)
        return Response.json({ ok: true, reference: reference('EQ') }, { status: 201 })
      }

      if (path === '/api/reviews') {
        const errors = validateReview(body, data)
        if (Object.keys(errors).length) return invalid(errors)
        return Response.json({ ok: true, id: reference('RV') }, { status: 201 })
      }

      if (path === '/api/subscribe') {
        const errors = validateSubscribe(body)
        if (Object.keys(errors).length) return invalid(errors)
        return Response.json({ ok: true }, { status: 201 })
      }
    }

    return Response.json({ error: 'Not found' }, { status: 404 })
  },
}
