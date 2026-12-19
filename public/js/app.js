// Router, global event handlers and app start-up. No framework, no build step.
import { DATA, loadData } from './data.js'
import { bindUI, closeModal, escapeHtml as esc, initReveal, openModal, toast, updateNavBadges } from './ui.js'
import { drawerNav, footerHtml } from './components.js'
import { isSaved, toggleSaved } from './store.js'
import home from './pages/home.js'
import tours from './pages/tours.js'
import tour from './pages/tour.js'
import book from './pages/book.js'
import destinations from './pages/destinations.js'
import destination from './pages/destination.js'
import reviews from './pages/reviews.js'
import contact from './pages/contact.js'
import trips from './pages/trips.js'
import styleguide from './pages/styleguide.js'
import notFound from './pages/not-found.js'

const ROUTES = [
  { pattern: /^\/$/, page: home },
  { pattern: /^\/tours\/?$/, page: tours },
  { pattern: /^\/tours\/([^/]+)\/?$/, page: tour, params: ['slug'] },
  { pattern: /^\/book\/([^/]+)\/?$/, page: book, params: ['slug'] },
  { pattern: /^\/destinations\/?$/, page: destinations },
  { pattern: /^\/destinations\/([^/]+)\/?$/, page: destination, params: ['slug'] },
  { pattern: /^\/reviews\/?$/, page: reviews },
  { pattern: /^\/contact\/?$/, page: contact },
  { pattern: /^\/trips\/?$/, page: trips },
  { pattern: /^\/styleguide\/?$/, page: styleguide },
]

const main = document.getElementById('main')
let cleanup = null

const normalize = (p) => p.replace(/\/+$/, '') || '/'

function defaultTitle() {
  return `${DATA.brand.fullName}: ${DATA.brand.tagline}`
}

function matchRoute(path) {
  for (const route of ROUTES) {
    const m = path.match(route.pattern)
    if (m) {
      const params = {}
      ;(route.params ?? []).forEach((name, i) => {
        try {
          params[name] = decodeURIComponent(m[i + 1])
        } catch {
          params[name] = m[i + 1]
        }
      })
      return { page: route.page, params }
    }
  }
  return { page: notFound, params: {} }
}

function scrollToHash(hash, smooth = true) {
  if (!hash) return false
  let id = hash.slice(1)
  try {
    id = decodeURIComponent(id)
  } catch {
    /* keep raw */
  }
  const el = document.getElementById(id)
  if (!el) return false
  requestAnimationFrame(() => {
    setTimeout(() => el.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' }), 60)
  })
  return true
}

function renderRoute() {
  if (typeof cleanup === 'function') {
    try {
      cleanup()
    } catch (err) {
      console.error(err)
    }
    cleanup = null
  }
  closeModal(false)
  closeDestMenu()

  const url = new URL(location.href)
  const path = normalize(url.pathname)
  const { page, params } = matchRoute(path)
  const ctx = { path, params, query: url.searchParams, hash: url.hash, url }

  let title = null
  try {
    title = page.title ? page.title(ctx) : null
  } catch (err) {
    console.error(err)
  }
  document.title = title ? `${title} | ${DATA.brand.fullName}` : defaultTitle()

  try {
    main.innerHTML = page.html(ctx)
  } catch (err) {
    console.error(err)
    main.innerHTML = `<div class="load-error"><h1>Something went wrong.</h1><p>Reload the page and try again.</p></div>`
    return
  }

  main.classList.remove('page-fade')
  void main.offsetWidth
  main.classList.add('page-fade')

  if (!scrollToHash(url.hash, false)) window.scrollTo({ top: 0, left: 0, behavior: 'instant' })

  updateNavBadges()

  if (page.mount) {
    try {
      const result = page.mount(main, ctx)
      if (typeof result === 'function') cleanup = result
    } catch (err) {
      console.error(err)
    }
  }
  initReveal(main)
}

function navigateTo(href, replace = false) {
  let url
  try {
    url = new URL(href, location.origin)
  } catch {
    return
  }
  if (url.origin !== location.origin) {
    location.href = href
    return
  }
  const cur = new URL(location.href)
  if (normalize(url.pathname) === normalize(cur.pathname) && url.search === cur.search) {
    if (url.hash) {
      history.replaceState({}, '', url.pathname + url.search + url.hash)
      scrollToHash(url.hash, true)
      return
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }
  history[replace ? 'replaceState' : 'pushState']({}, '', url.pathname + url.search + url.hash)
  renderRoute()
}

// ---------------------------------------------------------------------------
// Destination dropdown

function closeDestMenu() {
  const wrap = document.querySelector('[data-nav-dest]')
  if (!wrap) return
  const btn = wrap.querySelector('.nav-dest-btn')
  const menu = wrap.querySelector('.nav-dropdown')
  const wasOpen = wrap.classList.contains('is-open')
  wrap.classList.remove('is-open')
  if (btn) btn.setAttribute('aria-expanded', 'false')
  if (menu) menu.hidden = true
  return wasOpen
}

function toggleDestMenu(btn) {
  const wrap = btn.closest('[data-nav-dest]')
  const menu = wrap.querySelector('.nav-dropdown')
  const open = menu.hidden
  menu.hidden = !open
  btn.setAttribute('aria-expanded', String(open))
  wrap.classList.toggle('is-open', open)
}

// ---------------------------------------------------------------------------
// Footer modals

function openPrivacy() {
  const brand = DATA.brand
  openModal({
    title: 'Privacy policy',
    body: `<div class="prose">
      <p>We use the details you send us only to plan and run your trip, and to send offers if you subscribe.</p>
      <p>This site stores your saved tours, trip requests and reviews in your own browser (localStorage). Nothing is sent anywhere except the forms you submit.</p>
      <p>Write to <a href="mailto:${brand.email}" class="text-underline">${esc(brand.email)}</a> to see or delete anything we hold about you.</p>
    </div>`,
  })
}

function openCredits() {
  const list = DATA.photoCredits
    .map(
      (c) =>
        `<li><a href="${c.source}" target="_blank" rel="noreferrer" class="credits-link">${esc(c.title)}</a> · ${esc(c.author)} · <a href="${
          c.licenseHref
        }" target="_blank" rel="noreferrer" class="credits-link">${esc(c.license)}</a></li>`,
    )
    .join('')
  openModal({
    title: 'Photo credits',
    description: 'Photographs from Wikimedia Commons, used under the licenses listed.',
    body: `<ul class="credits-list">${list}</ul>`,
  })
}

// ---------------------------------------------------------------------------
// Save buttons

function syncSaveButtons(slug) {
  document.querySelectorAll('[data-action="save"]').forEach((btn) => {
    if (slug && btn.dataset.slug !== slug) return
    const on = isSaved(btn.dataset.slug)
    const title = btn.dataset.title || ''
    btn.setAttribute('aria-pressed', String(on))
    btn.setAttribute('aria-label', on ? `Remove ${title} from saved tours` : `Save ${title}`)
  })
}

// ---------------------------------------------------------------------------
// Global listeners (bound once)

function bindGlobalEvents() {
  // Internal links -> client-side navigation.
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const a = e.target.closest('a[href]')
    if (!a) return
    if (a.target === '_blank' || a.hasAttribute('download')) return
    const href = a.getAttribute('href')
    if (!href || /^(https?:|mailto:|tel:)/i.test(href)) return
    if (href.startsWith('#')) {
      e.preventDefault()
      history.replaceState({}, '', location.pathname + location.search + href)
      scrollToHash(href, true)
      return
    }
    e.preventDefault()
    navigateTo(href, false)
  })

  document.addEventListener('click', (e) => {
    const toggle = e.target.closest('[data-action="toggle-dest-menu"]')
    if (toggle) {
      e.preventDefault()
      toggleDestMenu(toggle)
      return
    }
    if (!e.target.closest('[data-nav-dest]')) closeDestMenu()
  })

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return
    const wrap = document.querySelector('[data-nav-dest].is-open')
    if (wrap) {
      closeDestMenu()
      wrap.querySelector('.nav-dest-btn')?.focus()
    }
  })

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action="save"]')
    if (!btn) return
    e.preventDefault()
    const slug = btn.dataset.slug
    const wasSaved = isSaved(slug)
    toggleSaved(slug)
    syncSaveButtons(slug)
    updateNavBadges()
    toast(wasSaved ? 'Removed from your saved tours' : 'Saved to My trips')
  })

  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-action="open-drawer"]')) {
      openModal({ title: 'Menu', side: true, body: drawerNav(location.pathname) })
      return
    }
    if (e.target.closest('[data-action="open-privacy"]')) {
      openPrivacy()
      return
    }
    if (e.target.closest('[data-action="open-credits"]')) openCredits()
  })

  window.addEventListener('popstate', renderRoute)
}

async function init() {
  try {
    await loadData()
  } catch (err) {
    console.error(err)
    main.innerHTML = `<div class="load-error"><h1>We could not load the site data.</h1><p>Check your connection and reload the page.</p></div>`
    return
  }
  document.getElementById('site-footer').innerHTML = footerHtml()
  bindUI()
  bindGlobalEvents()
  renderRoute()
}

init()
