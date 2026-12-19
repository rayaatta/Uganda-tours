// Everything the site remembers lives in localStorage under these keys:
// booked trips, the saved tours list and reviews this browser has written.
const KEYS = { trips: 'ugandafamily.trips.v1', saved: 'ugandafamily.saved.v1', reviews: 'ugandafamily.reviews.v1' }

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage full or blocked: the session still works in memory */
  }
}

function emit(type) {
  document.dispatchEvent(new CustomEvent('store:change', { detail: { type } }))
}

let trips = null
let saved = null
let mine = null

function ensure() {
  if (trips === null) trips = read(KEYS.trips, [])
  if (saved === null) saved = read(KEYS.saved, [])
  if (mine === null) mine = read(KEYS.reviews, [])
}

export function getTrips() {
  ensure()
  return trips
}

export function getSaved() {
  ensure()
  return saved
}

export function getLocalReviews() {
  ensure()
  return mine
}

export function addTrip(trip) {
  ensure()
  trips = [trip, ...trips]
  write(KEYS.trips, trips)
  emit('trips')
}

export function cancelTrip(reference) {
  ensure()
  trips = trips.map((t) => (t.reference === reference ? { ...t, status: 'Cancelled' } : t))
  write(KEYS.trips, trips)
  emit('trips')
}

export function isSaved(slug) {
  ensure()
  return saved.includes(slug)
}

export function toggleSaved(slug) {
  ensure()
  saved = saved.includes(slug) ? saved.filter((s) => s !== slug) : [...saved, slug]
  write(KEYS.saved, saved)
  emit('saved')
}

export function addReview(review) {
  ensure()
  mine = [review, ...mine]
  write(KEYS.reviews, mine)
  emit('reviews')
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === KEYS.trips) trips = read(KEYS.trips, [])
    if (e.key === KEYS.saved) saved = read(KEYS.saved, [])
    if (e.key === KEYS.reviews) mine = read(KEYS.reviews, [])
    emit('external')
  })
}
