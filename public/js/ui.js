// Shared browser helpers: modal with focus trap, toast, scroll reveals,
// scroll-filled statement, accordions and the footer newsletter form.
import { icon } from './icons.js'
import { postJson } from './api.js'
import { getSaved, getTrips } from './store.js'
import { validateSubscribe } from './validation.js'

export function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

// ---------------------------------------------------------------------------
// Toast

export function toast(message) {
  const root = document.getElementById('toast-root')
  if (!root) return
  while (root.children.length >= 3) root.firstElementChild.remove()
  const el = document.createElement('div')
  el.className = 'toast'
  el.innerHTML = `${icon('check-circle', 16, 'toast-icon')}<span>${escapeHtml(message)}</span><button type="button" class="toast-close" aria-label="Dismiss">${icon('x', 16)}</button>`
  root.append(el)
  const remove = () => el.remove()
  el.querySelector('button').addEventListener('click', remove)
  setTimeout(remove, 4200)
}

// ---------------------------------------------------------------------------
// Modal

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
let modalState = null

export function openModal({ title, description = '', body = '', side = false, className = '', onMount = null, onClose = null }) {
  closeModal(false)
  const root = document.getElementById('modal-root')
  const opener = document.activeElement
  root.innerHTML = `
    <div class="modal-layer">
      <div class="modal-backdrop" data-modal-close></div>
      <div class="modal-panel${side ? ' modal-side' : ''}${className ? ' ' + className : ''}" role="dialog" aria-modal="true" aria-labelledby="modal-title"${description ? ' aria-describedby="modal-desc"' : ''} tabindex="-1">
        <div class="modal-head">
          <h2 id="modal-title" class="modal-title">${escapeHtml(title)}</h2>
          <button type="button" class="icon-btn icon-btn-bare" data-modal-close aria-label="Close">${icon('x', 20)}</button>
        </div>
        ${description ? `<p id="modal-desc" class="modal-desc">${escapeHtml(description)}</p>` : ''}
        <div class="modal-body">${body}</div>
      </div>
    </div>`
  const layer = root.querySelector('.modal-layer')
  const panel = root.querySelector('.modal-panel')
  document.body.classList.add('modal-open')

  const focusable = () => [...panel.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null || el === document.activeElement)

  const onKey = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation()
      closeModal()
      return
    }
    if (e.key !== 'Tab') return
    const list = focusable()
    if (!list.length) {
      e.preventDefault()
      panel.focus()
      return
    }
    const i = list.indexOf(document.activeElement)
    if (e.shiftKey && i <= 0) {
      e.preventDefault()
      list[list.length - 1].focus()
    } else if (!e.shiftKey && (i === list.length - 1 || i === -1)) {
      e.preventDefault()
      list[0].focus()
    }
  }

  layer.addEventListener('click', (e) => {
    if (e.target.closest('[data-modal-close]')) closeModal()
  })
  document.addEventListener('keydown', onKey, true)
  modalState = { panel, onKey, onClose, opener }

  requestAnimationFrame(() => {
    const first = panel.querySelector('[data-autofocus]') || panel.querySelector('.modal-body ' + FOCUSABLE.split(', ').join(', .modal-body ')) || panel
    if (first && typeof first.focus === 'function') first.focus()
  })

  if (typeof onMount === 'function') onMount(panel, closeModal)
  return panel
}

export function closeModal(restoreFocus = true) {
  const root = document.getElementById('modal-root')
  if (modalState) {
    const { panel, onKey, onClose, opener } = modalState
    modalState = null
    document.removeEventListener('keydown', onKey, true)
    if (typeof onClose === 'function') onClose()
    if (restoreFocus && opener && document.contains(opener)) opener.focus()
    void panel
  }
  if (root) root.innerHTML = ''
  document.body.classList.remove('modal-open')
}

// ---------------------------------------------------------------------------
// Scroll reveal

let revealObserver = null

export function initReveal(root = document) {
  const els = [...root.querySelectorAll('.reveal:not(.is-visible)')]
  if (!els.length) return
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduce || !('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-visible'))
    return
  }
  if (!revealObserver) {
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
            revealObserver.unobserve(entry.target)
          }
        })
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0 },
    )
  }
  els.forEach((el) => revealObserver.observe(el))
}

// ---------------------------------------------------------------------------
// Scroll-filled statement (grey words turn ink as the block scrolls past)

function hexToRgb(hex) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
}

export function initScrollWords(root = document) {
  const el = root.querySelector('[data-scroll-words]')
  if (!el) return () => {}
  const words = [...el.querySelectorAll('[data-word]')]
  const from = hexToRgb('#8a909d')
  const to = hexToRgb('#36425e')
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const paint = () => {
    if (reduce) {
      words.forEach((w) => (w.style.color = '#36425e'))
      return
    }
    const rect = el.getBoundingClientRect()
    const vh = window.innerHeight || document.documentElement.clientHeight
    const start = vh * 0.85
    const end = vh * 0.45
    const span = rect.height + (start - end)
    const progress = Math.min(1, Math.max(0, (start - rect.top) / span))
    const n = words.length
    words.forEach((w, i) => {
      const local = Math.min(1, Math.max(0, progress * n - i))
      const c = from.map((v, k) => Math.round(v + (to[k] - v) * local))
      w.style.color = `rgb(${c[0]} ${c[1]} ${c[2]})`
    })
  }

  let ticking = false
  const onScroll = () => {
    if (ticking) return
    ticking = true
    requestAnimationFrame(() => {
      ticking = false
      paint()
    })
  }
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll)
  paint()
  return () => {
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('resize', onScroll)
  }
}

// ---------------------------------------------------------------------------
// Navigation badges (saved tours + trips)

export function updateNavBadges() {
  const saved = getSaved().length
  const trips = getTrips().length
  const count = saved + trips
  document.querySelectorAll('[data-nav-saved]').forEach((el) => {
    el.setAttribute('aria-label', `My trips${count ? `, ${saved} saved, ${trips} booked` : ''}`)
    const badgeEl = el.querySelector('[data-nav-badge]')
    if (badgeEl) {
      badgeEl.textContent = String(count)
      badgeEl.hidden = count === 0
    }
  })
}

// ---------------------------------------------------------------------------
// Newsletter forms (footer and style guide)

async function handleNewsletter(form) {
  const input = form.querySelector('input[type="email"]')
  const errorEl = form.querySelector('[data-nl-error]')
  const btn = form.querySelector('button[type="submit"]')
  const email = input.value
  const errs = validateSubscribe({ email })
  if (errs.email) {
    errorEl.textContent = errs.email
    errorEl.hidden = false
    input.setAttribute('aria-invalid', 'true')
    input.focus()
    return
  }
  errorEl.hidden = true
  errorEl.textContent = ''
  input.removeAttribute('aria-invalid')
  const original = btn.innerHTML
  btn.disabled = true
  btn.setAttribute('aria-busy', 'true')
  btn.innerHTML = `${icon('loader', 16, 'spin')}<span>Sending</span>`
  const res = await postJson('/api/subscribe', { email })
  btn.disabled = false
  btn.removeAttribute('aria-busy')
  btn.innerHTML = original
  if (!res.ok) {
    errorEl.textContent = res.fieldErrors?.email ?? res.error
    errorEl.hidden = false
    return
  }
  const done = document.createElement('p')
  const carried = [...form.classList].filter((c) => c !== 'js-newsletter' && c !== 'newsletter')
  done.className = ['newsletter-done', ...carried].join(' ')
  done.setAttribute('role', 'status')
  done.textContent = 'You are on the list. The next offer email goes out on the first of the month.'
  form.replaceWith(done)
}

// ---------------------------------------------------------------------------
// Document-level listeners (bound once by app.js)

export function bindUI() {
  document.addEventListener('click', (e) => {
    const acc = e.target.closest('[data-acc-btn]')
    if (!acc) return
    const item = acc.closest('.acc-item')
    if (!item) return
    const open = item.classList.toggle('is-open')
    acc.setAttribute('aria-expanded', String(open))
  })
  document.addEventListener('submit', (e) => {
    const form = e.target.closest('form.js-newsletter')
    if (!form) return
    e.preventDefault()
    handleNewsletter(form)
  })
}
