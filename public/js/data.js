// Loads every JSON file once. Pages read the shared DATA object after loadData().
export const DATA = {
  brand: null,
  nav: null,
  home: null,
  footer: null,
  photoCredits: [],
  destinations: [],
  seasons: {},
  tourStyles: [],
  tours: [],
  addOns: [],
  roomTypes: [],
  reviews: [],
  ratingSummary: null,
  faq: [],
  contact: null,
  countries: [],
  images: {},
  alt: {},
}

async function fetchJson(url) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Could not load ${url} (${res.status})`)
  return res.json()
}

export async function loadData() {
  const [brand, destinations, tours, reviews, images] = await Promise.all([
    fetchJson('/data/brand.json'),
    fetchJson('/data/destinations.json'),
    fetchJson('/data/tours.json'),
    fetchJson('/data/reviews.json'),
    fetchJson('/data/images.json'),
  ])
  Object.assign(DATA, {
    brand: brand.brand,
    nav: brand.nav,
    home: brand.home,
    footer: brand.footer,
    photoCredits: brand.photoCredits,
    destinations: destinations.destinations,
    seasons: destinations.seasons,
    tourStyles: tours.tourStyles,
    tours: tours.tours,
    addOns: tours.addOns,
    roomTypes: tours.roomTypes,
    reviews: reviews.reviews,
    ratingSummary: reviews.ratingSummary,
    faq: reviews.faq,
    contact: reviews.contact,
    countries: reviews.countries,
    images: images.images,
    alt: images.alt,
  })
  return DATA
}

export const tourBySlug = (slug) => DATA.tours.find((t) => t.slug === slug)
export const destBySlug = (slug) => DATA.destinations.find((d) => d.slug === slug)
export const toursInDest = (slug) => DATA.tours.filter((t) => t.destinations.includes(slug))
