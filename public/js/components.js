// Reusable HTML builders shared by every page.
import { DATA } from './data.js'
import { icon, socialIcon, starSvg } from './icons.js'
import { money, formatDate } from './departures.js'
import { getSaved, getTrips } from './store.js'
import { escapeHtml as esc } from './ui.js'

// ---------------------------------------------------------------------------
// Photos and brand

export function photo(key, opts = {}) {
  const { className = '', alt = null, eager = false, loading = 'lazy', style = '', ariaHidden = false } = opts
  const src = DATA.images[key] ?? ''
  const text = alt === null ? (DATA.alt[key] ?? '') : alt
  const attrs = [`src="${src}"`, `alt="${esc(text)}"`, 'decoding="async"', `loading="${eager ? 'eager' : loading}"`]
  if (eager) attrs.push('fetchpriority="high"')
  if (className) attrs.push(`class="${className}"`)
  if (style) attrs.push(`style="${style}"`)
  if (ariaHidden) attrs.push('aria-hidden="true"')
  return `<img ${attrs.join(' ')}>`
}

export function logo(light = false) {
  return `<a href="/" aria-label="${esc(DATA.brand.fullName)}, home" class="logo${light ? ' logo-light' : ''}">
    <svg viewBox="0 0 32 28" class="logo-mark" aria-hidden="true">
      <circle cx="24.5" cy="7" r="3" fill="currentColor" opacity="0.85" />
      <path d="M1 24 9 11l4.2 6.2L17.5 9l4.6 6.8L24.5 14 31 24z" fill="currentColor" />
      <path d="M9 11 7.2 14l1.8-.8 1.3 1.5 1.6-2.2zM17.5 9l-2.1 3 1.9-.8 1.1 1.3 1.9-2z" fill="currentColor" opacity="0.5" />
    </svg>
    <span class="logo-text">${esc(DATA.brand.name)}</span>
  </a>`
}

function isActive(href, path) {
  if (href === '/') return path === '/'
  return path === href || path.startsWith(href + '/')
}

// ---------------------------------------------------------------------------
// Header and navigation

export function nav(path = location.pathname) {
  const saved = getSaved().length
  const trips = getTrips().length
  const count = saved + trips
  const items = DATA.nav
    .map((n) => {
      if (n.menu) {
        const active = path.startsWith('/destinations')
        return `<div class="nav-dest" data-nav-dest>
          <button type="button" class="nav-pill nav-dest-btn${active ? ' is-active' : ''}" aria-expanded="false" aria-controls="dest-menu" data-action="toggle-dest-menu">${esc(n.label)}${icon('chevron-down', 14, 'nav-chev')}</button>
          <div id="dest-menu" class="nav-dropdown" hidden>
            <ul class="nav-dropdown-list">${DATA.destinations
              .map(
                (d) =>
                  `<li><a href="/destinations/${d.slug}" class="nav-dropdown-link"><span class="nav-dropdown-name">${esc(d.name)}</span><span class="nav-dropdown-region">${esc(d.region)}</span></a></li>`,
              )
              .join('')}</ul>
            <a href="/destinations" class="nav-dropdown-all">All destinations</a>
          </div>
        </div>`
      }
      const active = isActive(n.to, path)
      return `<a href="${n.to}" class="nav-pill${active ? ' is-active' : ''}"${active ? ' aria-current="page"' : ''}>${esc(n.label)}</a>`
    })
    .join('')

  return `<header class="site-header">
    ${logo(true)}
    <nav aria-label="Main" class="main-nav glass">${items}</nav>
    <div class="header-actions">
      <a href="/trips" class="header-icon glass" data-nav-saved aria-label="My trips${count ? `, ${saved} saved, ${trips} booked` : ''}">
        ${icon('heart', 16)}<span class="nav-count" data-nav-badge${count ? '' : ' hidden'}>${count}</span>
      </a>
      <a href="/tours" class="btn btn-brand btn-sm header-book"><span>Book Now</span></a>
      <button type="button" class="icon-btn icon-btn-outline-light glass header-menu" aria-label="Open menu" data-action="open-drawer">${icon('menu', 20)}</button>
    </div>
  </header>`
}

export function drawerNav(path = location.pathname) {
  const links = [...DATA.nav.map((n) => ({ label: n.label === 'Destination' ? 'Destinations' : n.label, to: n.to })), { label: 'My trips', to: '/trips' }]
  return `<nav aria-label="Mobile" class="drawer-nav">
    ${links.map((l) => `<a href="${l.to}" class="drawer-link${isActive(l.to, path) ? ' is-active' : ''}">${esc(l.label)}</a>`).join('')}
    <p class="eyebrow drawer-eyebrow">Destinations</p>
    <div class="drawer-chips">${DATA.destinations.map((d) => `<a href="/destinations/${d.slug}" class="drawer-chip">${esc(d.name)}</a>`).join('')}</div>
    <a href="/tours" class="btn btn-brand drawer-book"><span>Book Now</span></a>
  </nav>`
}

export function heroFrame({ className = '', background = '', content = '', path = location.pathname }) {
  return `<div class="hero-wrap"><section class="hero-frame ${className}"><div class="hero-bg">${background}</div>${nav(path)}${content}</section></div>`
}

export function pageHero({ photo: key, eyebrow = '', title = '', eyebrowHtml = null, titleHtml = null, lead = '', crumbs = null, size = 'md', children = '', position = 'center' }) {
  const background = `${photo(key, { alt: '', eager: true, className: 'hero-cover', style: `object-position:${position}` })}<div class="hero-scrim"></div>`
  const crumbHtml = crumbs
    ? `<nav aria-label="Breadcrumb"><ol class="crumbs">${crumbs
        .map(
          (c, i) =>
            `<li class="crumb">${
              c.to ? `<a href="${c.to}" class="crumb-link">${esc(c.label)}</a>` : `<span class="crumb-current" aria-current="page">${esc(c.label)}</span>`
            }${i < crumbs.length - 1 ? icon('chevron-right', 14, 'crumb-sep') : ''}</li>`,
        )
        .join('')}</ol></nav>`
    : ''
  const content = `<div class="page-hero-content">
    ${crumbHtml}
    ${eyebrowHtml || eyebrow ? `<p class="eyebrow page-hero-eyebrow">${eyebrowHtml ?? esc(eyebrow)}</p>` : ''}
    <h1 class="display page-hero-title">${titleHtml ?? esc(title)}</h1>
    ${lead ? `<p class="page-hero-lead">${esc(lead)}</p>` : ''}
    ${children}
  </div>`
  return heroFrame({ className: `hero-page ${size === 'sm' ? 'hero-page-sm' : ''}`, background, content })
}

// ---------------------------------------------------------------------------
// Headings, badges, buttons

export function sectionHeading({ eyebrow = '', title, lead = '', size = 'lg', align = 'left', action = '', id = '' }) {
  return `<div class="section-heading${align === 'center' ? ' is-center' : ''}${action ? ' has-action' : ''}">
    <div class="section-heading-text">
      ${eyebrow ? `<p class="eyebrow">${esc(eyebrow)}</p>` : ''}
      <h2 class="display section-title section-title-${size}"${id ? ` id="${id}"` : ''}>${esc(title)}</h2>
      ${lead ? `<p class="section-lead">${lead}</p>` : ''}
    </div>
    ${action ? `<div class="section-action">${action}</div>` : ''}
  </div>`
}

export function badge(text, tone = 'neutral', iconHtml = '', className = '') {
  return `<span class="badge badge-${tone}${className ? ' ' + className : ''}">${iconHtml}${esc(text)}</span>`
}

export function badgeHtml(innerHtml, tone = 'neutral', className = '') {
  return `<span class="badge badge-${tone}${className ? ' ' + className : ''}">${innerHtml}</span>`
}

export function chip({ label, active = false, attrs = '' }) {
  return `<button type="button" class="chip${active ? ' is-active' : ''}" aria-pressed="${active}"${attrs ? ' ' + attrs : ''}>${esc(label)}</button>`
}

export function stars(value, size = 16, className = '') {
  return `<span class="stars${className ? ' ' + className : ''}" role="img" aria-label="${value} out of 5 stars">${[1, 2, 3, 4, 5].map((i) => starSvg(size, i <= Math.round(value))).join('')}</span>`
}

export function btnLink(label, href, { variant = 'brand', size = 'md', iconName = '', iconRight = '', className = '', attrs = '' } = {}) {
  return `<a href="${href}" class="btn btn-${variant} btn-${size}${className ? ' ' + className : ''}"${attrs ? ' ' + attrs : ''}>${iconName ? icon(iconName, 16) : ''}<span>${label}</span>${
    iconRight ? icon(iconRight, 16) : ''
  }</a>`
}

export function btn(label, { variant = 'brand', size = 'md', type = 'button', iconName = '', iconRight = '', className = '', attrs = '' } = {}) {
  return `<button type="${type}" class="btn btn-${variant} btn-${size}${className ? ' ' + className : ''}"${attrs ? ' ' + attrs : ''}>${iconName ? icon(iconName, 16) : ''}<span>${label}</span>${
    iconRight ? icon(iconRight, 16) : ''
  }</button>`
}

// ---------------------------------------------------------------------------
// Cards

export function tourCard(tour, { priority = false } = {}) {
  const on = getSaved().includes(tour.slug)
  const label = on ? `Remove ${tour.title} from saved tours` : `Save ${tour.title}`
  return `<article class="tour-card group">
    <div class="tour-media">
      ${photo(tour.photo, { alt: '', className: 'tour-media-img', eager: priority })}
      ${tour.badge ? badge(tour.badge, 'glass', '', 'tour-badge') : ''}
      <button type="button" class="save-btn tour-save" data-action="save" data-slug="${tour.slug}" data-title="${esc(tour.title)}" aria-pressed="${on}" aria-label="${esc(label)}">${icon('heart', 18)}</button>
    </div>
    <div class="tour-body">
      <p class="tour-route">${esc(tour.route)}</p>
      <h3 class="tour-title"><a href="/tours/${tour.slug}" class="stretched-link">${esc(tour.title)}</a></h3>
      <div class="tour-meta">
        <span class="tour-meta-item">${icon('clock', 14)}${tour.days} days</span>
        <span class="tour-meta-item">${icon('users', 14)}Max ${tour.groupMax}</span>
        <span class="tour-meta-item">${stars(tour.rating, 13)}${tour.rating.toFixed(1)} (${tour.reviews})</span>
      </div>
      <p class="tour-price">From <strong class="tour-price-strong">${money(tour.price)}</strong> per person</p>
    </div>
  </article>`
}

export function destinationCard(d, toursCount, { className = '' } = {}) {
  return `<a href="/destinations/${d.slug}" class="dest-card group${className ? ' ' + className : ''}">
    ${photo(d.photo, { alt: '', className: 'dest-card-img' })}
    <span class="dest-card-gradient"></span>
    <span class="dest-card-arrow">${icon('arrow-up-right', 20)}</span>
    <p class="eyebrow dest-card-eyebrow">${esc(d.region)} · ${toursCount} ${toursCount === 1 ? 'tour' : 'tours'}</p>
    <h3 class="display dest-card-title">${esc(d.name)}</h3>
    <p class="dest-card-summary">${esc(d.summary)}</p>
  </a>`
}

export function reviewCard(review, { showTour = true } = {}) {
  const tour = DATA.tours.find((t) => t.slug === review.tour)
  const initials = review.name
    .split(/\s|&/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
  const tourLink =
    showTour && tour
      ? `<a href="/tours/${tour.slug}" class="review-tour-link">${esc(tour.title)}</a>${' · '}`
      : ''
  return `<article class="review-card">
    <div class="review-top">
      ${stars(review.rating)}
      ${review.mine ? badge('Your review', 'brand') : `<span class="review-quote" aria-hidden="true">“</span>`}
    </div>
    <h3 class="review-title">${esc(review.title)}</h3>
    <p class="review-body">${esc(review.body)}</p>
    <div class="review-foot">
      <span class="avatar" aria-hidden="true">${esc(initials)}</span>
      <div class="review-who">
        <p class="review-name">${esc(review.name)} <span class="review-from">· ${esc(review.from)}</span></p>
        <p class="review-meta">${tourLink}${formatDate(review.date, { month: 'short', year: 'numeric' })}</p>
      </div>
    </div>
  </article>`
}

export function featureCard(index, title, body, extra = '') {
  return `<article class="feature-card group${extra ? ' ' + extra : ''}">
    <span class="feature-num">${String(index).padStart(2, '0')}</span>
    <h3 class="feature-title">${esc(title)}</h3>
    <p class="feature-body">${esc(body)}</p>
  </article>`
}

export function emptyState({ iconName = 'compass', title, body, action = '' }) {
  return `<div class="empty-state">
    <span class="empty-icon">${icon(iconName, 24)}</span>
    <h3 class="empty-title">${esc(title)}</h3>
    <p class="empty-body">${esc(body)}</p>
    ${action}
  </div>`
}

// ---------------------------------------------------------------------------
// Accordion

let accUid = 0

export function accordion(items, { defaultOpen = [0], className = '' } = {}) {
  const base = `acc-${++accUid}`
  return `<div class="accordion${className ? ' ' + className : ''}">${items
    .map((item, i) => {
      const open = defaultOpen.includes(i)
      return `<div class="acc-item${open ? ' is-open' : ''}">
        <h3 class="acc-head">
          <button type="button" class="acc-btn" id="${base}-b${i}" aria-expanded="${open}" aria-controls="${base}-p${i}" data-acc-btn>
            ${item.meta ? `<span class="acc-meta">${esc(item.meta)}</span>` : ''}
            <span class="acc-title">${esc(item.title)}</span>
            <span class="acc-icon">${icon('plus', 16)}</span>
          </button>
        </h3>
        <div class="acc-panel" id="${base}-p${i}" role="region" aria-labelledby="${base}-b${i}">
          <div class="acc-panel-inner"><div class="acc-body${item.meta ? ' has-meta' : ''}">${esc(item.body)}</div></div>
        </div>
      </div>`
    })
    .join('')}</div>`
}

// ---------------------------------------------------------------------------
// Form controls

export function field({ id, label, control, hint = '', error = '', optional = false, className = '' }) {
  let ctrl = control
  if (error || hint) {
    ctrl = ctrl.replace(/^<(input|select|textarea)/, `<$1${error ? ' aria-invalid="true"' : ''}${error || hint ? ` aria-describedby="${id}-msg"` : ''}`)
  }
  return `<div class="field${className ? ' ' + className : ''}">
    <label for="${id}" class="field-label">${esc(label)}${optional ? ' <span class="field-opt">(optional)</span>' : ''}</label>
    ${ctrl}
    ${
      error
        ? `<p id="${id}-msg" class="field-error">${icon('alert-circle', 14)}<span>${esc(error)}</span></p>`
        : hint
          ? `<p id="${id}-msg" class="field-hint">${esc(hint)}</p>`
          : ''
    }
  </div>`
}

export function inputHtml({ id, name = '', type = 'text', value = '', placeholder = '', attrs = '' }) {
  const val = value === null || value === undefined ? '' : String(value)
  return `<input id="${id}" name="${name || id}" type="${type}" class="input"${val !== '' ? ` value="${esc(val)}"` : ''}${
    placeholder ? ` placeholder="${esc(placeholder)}"` : ''
  }${attrs ? ' ' + attrs : ''}>`
}

export function textareaHtml({ id, name = '', value = '', placeholder = '', attrs = '' }) {
  return `<textarea id="${id}" name="${name || id}" class="input textarea"${placeholder ? ` placeholder="${esc(placeholder)}"` : ''}${attrs ? ' ' + attrs : ''}>${esc(
    value ?? '',
  )}</textarea>`
}

export function selectHtml({ id, name = '', options = [], value = '', attrs = '' }) {
  return `<select id="${id}" name="${name || id}" class="input select"${attrs ? ' ' + attrs : ''}>${options
    .map((o) => `<option value="${esc(o.value)}"${String(o.value) === String(value) ? ' selected' : ''}>${esc(o.label)}</option>`)
    .join('')}</select>`
}

export function checkbox({ id, name = '', label, checked = false, error = '', attrs = '' }) {
  return `<div class="checkbox-field">
    <label for="${id}" class="checkbox-label">
      <span class="checkbox-box">
        <input id="${id}" name="${name || id}" type="checkbox" class="checkbox-input"${checked ? ' checked' : ''}${
          error ? ` aria-invalid="true" aria-describedby="${id}-err"` : ''
        }${attrs ? ' ' + attrs : ''}>
        ${icon('check', 14, 'checkbox-mark')}
      </span>
      <span class="checkbox-text">${label}</span>
    </label>
    ${error ? `<p id="${id}-err" class="checkbox-error">${icon('alert-circle', 14)}<span>${esc(error)}</span></p>` : ''}
  </div>`
}

export function formMessage(tone, content) {
  return `<div role="${tone === 'error' ? 'alert' : 'status'}" class="form-message form-message-${tone}">${icon(
    tone === 'error' ? 'alert-circle' : 'check',
    16,
  )}<div>${content}</div></div>`
}

let nlUid = 0

export function newsletterForm(className = '') {
  const id = `nl-email-${++nlUid}`
  return `<form class="newsletter js-newsletter${className ? ' ' + className : ''}" novalidate>
    <div class="newsletter-row">
      <label for="${id}" class="sr-only">Email address</label>
      <input id="${id}" type="email" autocomplete="email" placeholder="Your email address" class="newsletter-input">
      <button type="submit" class="btn btn-light btn-md newsletter-btn"><span>Get offers</span>${icon('arrow-right', 16)}</button>
    </div>
    <p class="newsletter-error" data-nl-error role="alert" hidden></p>
  </form>`
}

// ---------------------------------------------------------------------------
// Footer

export function footerHtml() {
  const { brand, footer } = DATA
  return `<div class="footer-inner">
    <div class="footer-cta">
      <h2 class="display footer-title">${esc(footer.ctaTitle)}</h2>
      <div class="footer-cta-side">
        <p class="footer-cta-body">${esc(footer.ctaBody)}</p>
        ${newsletterForm('newsletter-footer')}
      </div>
    </div>
    <div class="footer-grid">
      <div class="footer-brand">
        ${logo(true)}
        <ul class="footer-contact">
          <li>${icon('map-pin', 16)}<span>${esc(brand.address)}</span></li>
          <li><a href="mailto:${brand.email}" class="footer-link-inline">${icon('mail', 16)}<span>${esc(brand.email)}</span></a></li>
          <li><a href="tel:${brand.phoneHref}" class="footer-link-inline">${icon('phone', 16)}<span>${esc(brand.phone)}</span></a></li>
        </ul>
        <ul class="footer-social" aria-label="Social media">${brand.social
          .map(
            (s) =>
              `<li><a href="${s.href}" target="_blank" rel="noreferrer" aria-label="${esc(brand.fullName)} on ${esc(s.label)}" class="footer-social-link">${socialIcon(s.label, 16)}</a></li>`,
          )
          .join('')}</ul>
      </div>
      ${footer.columns
        .map(
          (col) => `<div class="footer-col">
            <h3 class="eyebrow footer-col-title">${esc(col.title)}</h3>
            <ul class="footer-col-list">${col.links.map((l) => `<li><a href="${l.to}" class="footer-col-link">${esc(l.label)}</a></li>`).join('')}</ul>
          </div>`,
        )
        .join('')}
    </div>
    <div class="footer-bottom">
      <p>© ${new Date().getFullYear()} ${esc(footer.legal)} ${esc(brand.licence)}.</p>
      <div class="footer-legal">
        <button type="button" class="footer-legal-btn" data-action="open-privacy">${esc(footer.privacy)}</button>
        <button type="button" class="footer-legal-btn" data-action="open-credits">${esc(footer.credits)}</button>
      </div>
    </div>
  </div>`
}
