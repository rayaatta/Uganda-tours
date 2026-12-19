import { DATA } from '../data.js'
import { icon, starSvg } from '../icons.js'
import { openModal, toast } from '../ui.js'
import {
  accordion,
  badge,
  btn,
  btnLink,
  checkbox,
  destinationCard,
  emptyState,
  featureCard,
  field,
  formMessage,
  inputHtml,
  newsletterForm,
  pageHero,
  reviewCard,
  selectHtml,
  stars,
  textareaHtml,
  tourCard,
} from '../components.js'
import { escapeHtml as esc } from '../ui.js'

const COLORS = [
  { name: 'Paper', token: '--color-paper', hex: '#f7f5f1', use: 'Page background' },
  { name: 'Surface', token: '--color-surface', hex: '#ffffff', use: 'Cards, inputs' },
  { name: 'Sand', token: '--color-sand', hex: '#efe9e0', use: 'Hover fill, image wells' },
  { name: 'Line', token: '--color-line', hex: '#e4ded4', use: 'Hairlines' },
  { name: 'Line strong', token: '--color-line-strong', hex: '#cfc7ba', use: 'Control borders' },
  { name: 'Ink', token: '--color-ink', hex: '#36425e', use: 'Headlines, strong text' },
  { name: 'Ink 2', token: '--color-ink-2', hex: '#2a344b', use: 'Pressed and hover ink' },
  { name: 'Body', token: '--color-body', hex: '#586073', use: 'Body copy' },
  { name: 'Faint', token: '--color-faint', hex: '#8a909d', use: 'Placeholders, unrevealed words' },
  { name: 'Brand', token: '--color-brand', hex: '#3e5b93', use: 'Book Now, focus ring, links' },
  { name: 'Brand 2', token: '--color-brand-2', hex: '#324c7d', use: 'Brand hover' },
  { name: 'Brand soft', token: '--color-brand-soft', hex: '#e3e9f4', use: 'Selected rows, brand badge' },
  { name: 'Peach', token: '--color-peach', hex: '#fde3c6', use: 'Feature band, avatars' },
  { name: 'Peach 2', token: '--color-peach-2', hex: '#f6cfa4', use: 'Peach hover, selection' },
  { name: 'Slate', token: '--color-slate', hex: '#46536d', use: 'Footer band' },
  { name: 'Sun', token: '--color-sun', hex: '#e39a52', use: 'Stars, season chart' },
  { name: 'Success', token: '--color-success', hex: '#2f6b4f', use: 'Confirmations' },
  { name: 'Danger', token: '--color-danger', hex: '#b23b2e', use: 'Errors, saved heart' },
  { name: 'Scrim', token: '--color-scrim', hex: '#1d1a16', use: 'Dialog backdrop, photo gradients' },
]

const TYPE = [
  { label: 'Hero word', spec: 'Bricolage 800, 17.2vw, -0.045em', cls: 'sg-type-hero', sample: 'UGANDA' },
  { label: 'Display XL', spec: 'Bricolage 800, clamp(48px → 90px)', cls: 'sg-type-xl', sample: 'Discover Uganda' },
  { label: 'Display L', spec: 'Bricolage 800, clamp(38px → 64px)', cls: 'sg-type-l', sample: 'Why Travel to Uganda?' },
  { label: 'Display M', spec: 'Bricolage 800, clamp(30px → 44px)', cls: 'sg-type-m', sample: 'Upcoming departures' },
  { label: 'Stat', spec: 'Poppins 400, clamp(34px → 51px)', cls: 'sg-type-stat', sample: '10k+' },
  { label: 'Card title', spec: 'Poppins 600, 18px', cls: 'sg-type-title', sample: 'Bwindi Gorilla Trek' },
  { label: 'Body', spec: 'Poppins 400, 15px / 1.65', cls: 'sg-type-body', sample: 'Mist-covered mountains, crater lakes and rainforest in one small country.' },
  { label: 'Small', spec: 'Poppins 400–500, 13px', cls: 'sg-type-small', sample: 'Max 12 · 4.9 (312)' },
  { label: 'Eyebrow', spec: 'Poppins 600, 12px, +0.08em caps', cls: 'eyebrow', sample: 'The Pearl of Africa' },
]

const SPACING = [4, 8, 12, 16, 20, 24, 32, 48, 64, 96, 128]
const RADII = [
  { name: 'xs', v: '6px' },
  { name: 'sm', v: '10px' },
  { name: 'md', v: '14px' },
  { name: 'lg', v: '20px' },
  { name: 'pill', v: '999px' },
]
const SHADOWS = [
  { name: 'card', v: 'var(--shadow-card)', dark: false },
  { name: 'lift', v: 'var(--shadow-lift)', dark: false },
  { name: 'glass', v: 'var(--shadow-glass)', dark: true },
]
const MOTION = [
  { name: '--duration-fast', v: '160ms', use: 'Colour, press' },
  { name: '--duration-base', v: '320ms', use: 'Lift, chevrons' },
  { name: '--duration-slow', v: '700ms', use: 'Photo zoom on hover' },
  { name: '--ease-out-soft', v: 'cubic-bezier(.22,1,.36,1)', use: 'Every entrance' },
  { name: '--animate-rise', v: 'rise 0.9s', use: 'Section reveal' },
  { name: '--animate-drift', v: 'drift 14s alternate', use: 'Hero photo' },
  { name: '--animate-shimmer', v: 'shimmer 1.4s', use: 'Skeletons' },
]
const BUTTON_VARIANTS = ['brand', 'light', 'ink', 'outline', 'ghost', 'glass']
const BUTTON_STATES = [
  { cls: '', label: 'default' },
  { cls: 'is-hover', label: 'hover' },
  { cls: 'is-focus', label: 'focus' },
  { cls: 'is-pressed', label: 'pressed' },
]

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}

function block(id, title, body, note = '') {
  return `<section id="sg-${id}" class="sg-block" aria-labelledby="sg-${id}-h">
    <h2 id="sg-${id}-h" class="display sg-block-title">${title}</h2>
    ${note ? `<p class="sg-note">${note}</p>` : ''}
    <div class="sg-block-body">${body}</div>
  </section>`
}

function colorsBlock() {
  return block(
    'colors',
    'Colour',
    `<ul class="sg-colors">${COLORS.map(
      (c) => `<li class="sg-color">
        <div class="sg-color-chip" style="background:${c.hex}"></div>
        <div class="sg-color-info">
          <p class="sg-color-name">${c.name}</p>
          <p class="sg-color-code">${c.hex}</p>
          <p class="sg-color-code">${c.token}</p>
          <p class="sg-color-use">${c.use}</p>
          <p class="sg-color-contrast">${contrast(c.hex, '#f7f5f1').toFixed(2)}:1 on paper</p>
        </div>
      </li>`,
    ).join('')}</ul>`,
    'Contrast is measured against Paper. Faint and Sun never carry small text.',
  )
}

function typeBlock() {
  return block(
    'type',
    'Type',
    `<div class="sg-type-list">${TYPE.map(
      (t) => `<div class="sg-type-row">
        <div><p class="sg-type-label">${t.label}</p><p class="sg-type-spec">${t.spec}</p></div>
        <p class="${t.cls} sg-type-sample">${t.sample}</p>
      </div>`,
    ).join('')}</div>`,
    'Bricolage Grotesque (display, 800) and Poppins (text, 400–600), both from Google Fonts.',
  )
}

function spaceBlock() {
  return block(
    'space',
    'Spacing, radii, shadows',
    `<p class="sg-label">Spacing (px)</p>
    <div class="sg-space-row">${SPACING.map((s) => `<div class="sg-space-item"><div class="sg-space-bar" style="width:${Math.min(s, 128)}px"></div><span>${s}</span></div>`).join('')}</div>
    <p class="sg-label sg-label-gap">Radii</p>
    <div class="sg-radii-row">${RADII.map((r) => `<div class="sg-radius-item"><div class="sg-radius-box" style="border-radius:${r.v}"></div><span>${r.name} · ${r.v}</span></div>`).join('')}</div>
    <p class="sg-label sg-label-gap">Shadows</p>
    <div class="sg-shadows-row">${SHADOWS.map((s) => `<div class="sg-shadow-box${s.dark ? ' is-dark' : ''}" style="box-shadow:${s.v}">${s.name}</div>`).join('')}</div>`,
  )
}

function motionBlock() {
  return block(
    'motion',
    'Motion',
    `<ul class="sg-motion-list">${MOTION.map((m) => `<li><span class="sg-motion-name">${m.name}</span><span class="sg-motion-use">${m.v} · ${m.use}</span></li>`).join('')}</ul>
    <div class="sg-motion-demo">
      <button type="button" class="btn btn-outline btn-md" id="sg-replay">${icon('rotate-ccw', 16)}<span>Replay</span></button>
      <div class="sg-motion-box sg-rise" data-motion>rise</div>
      <div class="sg-motion-box sg-fade" data-motion>fade-in</div>
      <div class="sg-drift-box"><div class="sg-drift-img" data-motion></div></div>
      <div class="skeleton sg-skeleton-box"></div>
    </div>`,
    'All motion respects prefers-reduced-motion: CSS durations collapse and transforms are skipped.',
  )
}

function buttonsBlock() {
  const variantRows = BUTTON_VARIANTS.map((v) => {
    const onPhoto = v === 'light' || v === 'glass'
    return `<div class="sg-btn-group${onPhoto ? ' sg-btn-on-photo' : ''}">
      <p class="sg-label">${onPhoto ? `<span class="sg-label-on-photo">${v}</span>` : v}</p>
      <div class="sg-btn-row">
        ${BUTTON_STATES.map((s) => btn(s.label, { variant: v, className: s.cls })).join('')}
        ${btn('disabled', { variant: v, attrs: 'disabled' })}
        <button type="button" class="btn btn-${v} btn-md" disabled aria-busy="true">${icon('loader', 16, 'spin')}<span>loading</span></button>
      </div>
    </div>`
  }).join('')

  return block(
    'buttons',
    'Buttons',
    `<div class="sg-btn-groups">${variantRows}</div>
    <div class="sg-btn-extras">
      <div>
        <p class="sg-label">Sizes</p>
        <div class="sg-btn-row">${btn('Small', { size: 'sm' })}${btn('Medium')}${btn('Large', { size: 'lg', iconRight: icon('arrow-right', 16) })}</div>
      </div>
      <div>
        <p class="sg-label">Icon buttons</p>
        <div class="sg-btn-row">
          <button type="button" class="icon-btn" aria-label="Search">${icon('search', 16)}</button>
          <button type="button" class="icon-btn is-hover" aria-label="Search (hover)">${icon('search', 16)}</button>
          <button type="button" class="icon-btn icon-btn-ink" aria-label="Save">${icon('heart', 16)}</button>
          <button type="button" class="icon-btn" aria-label="Mail (disabled)" disabled>${icon('mail', 16)}</button>
        </div>
      </div>
      <div class="sg-arrow-dark">
        <p class="sg-label"><span class="sg-label-on-photo">Arrow circle</span></p>
        <div class="sg-btn-row">
          <a href="/tours" class="arrow-circle" aria-label="Arrow link">${icon('arrow-up-right', 20)}</a>
          <a href="/tours" class="arrow-circle is-hover" aria-label="Arrow link (hover)">${icon('arrow-up-right', 20)}</a>
        </div>
      </div>
      <div>
        <p class="sg-label">Logo</p>
        <a href="/" class="logo logo-dark" aria-label="${esc(DATA.brand.fullName)}, home">
          <svg viewBox="0 0 32 28" class="logo-mark" aria-hidden="true"><circle cx="24.5" cy="7" r="3" fill="currentColor" opacity="0.85" /><path d="M1 24 9 11l4.2 6.2L17.5 9l4.6 6.8L24.5 14 31 24z" fill="currentColor" /><path d="M9 11 7.2 14l1.8-.8 1.3 1.5 1.6-2.2zM17.5 9l-2.1 3 1.9-.8 1.1 1.3 1.9-2z" fill="currentColor" opacity="0.5" /></svg>
          <span class="logo-text">${esc(DATA.brand.name)}</span>
        </a>
      </div>
    </div>`,
    'Hover, focus and pressed states are shown with pinned copies of the real buttons.',
  )
}

function badgesBlock() {
  return block(
    'badges',
    'Badges & chips',
    `<div class="sg-badge-row">${['neutral', 'peach', 'brand', 'ink', 'success', 'danger', 'glass'].map((t) => badge(t, t)).join('')}</div>
    <div class="sg-chip-row">
      <button type="button" class="chip is-active" id="sg-chip" aria-pressed="true">Toggle me</button>
      ${chipStatic('Default')}${chipStatic('Active', true)}${chipStatic('Disabled', false, 'disabled')}
    </div>`,
  )
}

function chipStatic(label, active = false, attrs = '') {
  return `<button type="button" class="chip${active ? ' is-active' : ''}"${active ? ' aria-pressed="true"' : ''}${attrs ? ' ' + attrs : ''}>${label}</button>`
}

function formsBlock() {
  return block(
    'forms',
    'Forms',
    `<div class="sg-forms-grid">
      ${field({ id: 'sg-input-default', label: 'Default', hint: 'Helper text sits under the control', control: inputHtml({ id: 'sg-input-default', placeholder: 'Placeholder' }) })}
      ${field({ id: 'sg-input-error', label: 'Error', error: 'Enter a valid email address.', control: inputHtml({ id: 'sg-input-error', value: 'hannah@' }) })}
      ${field({ id: 'sg-input-disabled', label: 'Disabled', control: inputHtml({ id: 'sg-input-disabled', value: 'Not editable', attrs: 'disabled' }) })}
      ${field({
        id: 'sg-select',
        label: 'Optional',
        optional: true,
        control: selectHtml({ id: 'sg-select', value: '', options: [{ value: '', label: 'Choose a tour' }, ...DATA.tours.slice(0, 3).map((t) => ({ value: t.slug, label: t.title }))] }),
      })}
      ${field({ id: 'sg-textarea', label: 'Textarea', className: 'field-wide', control: textareaHtml({ id: 'sg-textarea', value: 'Dates, interests, who is travelling…' }) })}
      <div class="sg-checks">
        ${checkbox({ id: 'sg-check-1', label: 'Unchecked' })}
        ${checkbox({ id: 'sg-check-2', label: 'Checked', checked: true })}
        ${checkbox({ id: 'sg-check-3', label: 'Error', error: 'Accept the booking conditions to continue.' })}
        ${checkbox({ id: 'sg-check-4', label: 'Disabled', attrs: 'disabled' })}
      </div>
      <div class="sg-messages">
        ${formMessage('success', 'Message sent. Your reference is EQ-4K2P9A.')}
        ${formMessage('error', 'We could not reach the server. Check your connection and try again.')}
      </div>
    </div>`,
  )
}

function controlsBlock() {
  return block(
    'controls',
    'Controls',
    `<div class="sg-controls-grid">
      <div class="sg-panel" id="sg-counter"></div>
      <div class="sg-panel sg-star-panel">
        <div class="star-picker" role="radiogroup" aria-label="Rating demo">
          ${[5, 4, 3, 2, 1]
            .map((i) => `<label class="star-opt"><input type="radio" name="sg-rating" value="${i}"${i === 4 ? ' checked' : ''} class="sr-only" aria-label="${i} star${i > 1 ? 's' : ''}"><span class="star-opt-icon">${starSvg(32)}</span></label>`)
            .join('')}
        </div>
        ${stars(4)}
      </div>
      <div class="sg-panel">
        <ol class="steps" aria-label="Booking progress">
          ${['Trip', 'Travellers', 'Review']
            .map(
              (s, i) => `<li class="step${i === 1 ? ' is-active' : ''}"${i === 1 ? ' aria-current="step"' : ''}>
                <span class="step-dot${i < 1 ? ' is-done' : ''}${i === 1 ? ' is-current' : ''}">${i < 1 ? icon('check', 14) : i + 1}</span>
                <span class="step-label">${s}</span>
                ${i < 2 ? '<span class="step-line" aria-hidden="true"></span>' : ''}
              </li>`,
            )
            .join('')}
        </ol>
      </div>
      <div class="sg-panel">
        <div class="segmented" role="radiogroup" aria-label="Demo" id="sg-seg">
          <button type="button" role="radio" class="seg-btn is-active" data-sg-seg="a" aria-checked="true">Requested (1)</button>
          <button type="button" role="radio" class="seg-btn" data-sg-seg="b" aria-checked="false">Saved (3)</button>
        </div>
      </div>
      <div class="sg-panel sg-panel-wide">
        ${accordion(DATA.tours[0].itinerary.slice(0, 3).map((d, i) => ({ meta: `Day ${i + 1}`, title: d.title, body: d.body })))}
      </div>
    </div>`,
  )
}

function cardsBlock() {
  return block(
    'cards',
    'Cards',
    `<div class="sg-cards-grid">
      <div><p class="sg-label">Tour card</p>${tourCard(DATA.tours[1])}</div>
      <div><p class="sg-label">Destination</p>${destinationCard(DATA.destinations[1], 4)}</div>
      <div><p class="sg-label">Feature</p>${featureCard(1, 'Trusted Network', 'Our own local guides, drivers and family-run lodges.')}${featureCard(2, 'Numbered card', 'Lifts 4px with a deeper shadow on hover.')}</div>
      <div><p class="sg-label">Review</p>${reviewCard(DATA.reviews[1])}</div>
      <div><p class="sg-label">Stat</p><div class="sg-stat-dark"><div class="stat stat-light"><dt class="stat-label">Happy travellers</dt><dd class="stat-value">10k+</dd></div></div></div>
    </div>`,
  )
}

function feedbackBlock() {
  return block(
    'feedback',
    'Feedback',
    `<div class="sg-feedback-grid">
      ${emptyState({
        iconName: 'heart',
        title: 'Nothing saved yet',
        body: 'Tap the heart on any tour to keep it here while you decide.',
        action: btnLink('Find a tour', '/tours', { variant: 'outline', size: 'sm' }),
      })}
      <div class="sg-panel sg-feedback-actions">
        <button type="button" class="btn btn-outline" id="sg-toast"><span>Show a toast</span></button>
        <button type="button" class="btn btn-outline" id="sg-dialog"><span>Open a dialog</span></button>
        <div class="sg-newsletter-dark">${newsletterForm()}</div>
      </div>
    </div>`,
  )
}

const TOC = [
  ['colors', 'Colour'],
  ['type', 'Type'],
  ['space', 'Spacing, radii, shadows'],
  ['motion', 'Motion'],
  ['buttons', 'Buttons'],
  ['badges', 'Badges & chips'],
  ['forms', 'Forms'],
  ['controls', 'Controls'],
  ['cards', 'Cards'],
  ['feedback', 'Feedback'],
]

export default {
  title: () => 'Style guide',
  html() {
    return `${pageHero({
      photo: 'rwenzori',
      size: 'sm',
      eyebrow: 'Design system',
      title: 'Style guide',
      lead: 'Every token and component Uganda Family Tours is built from, rendered with the same HTML and CSS as the live pages.',
      crumbs: [{ label: 'Home', to: '/' }, { label: 'Style guide' }],
    })}
    <div class="wrap-wide sg-layout">
      <nav aria-label="Style guide sections" class="sg-toc">
        <ul>${TOC.map(([id, label]) => `<li><a href="#sg-${id}" class="sg-toc-link">${label}</a></li>`).join('')}</ul>
      </nav>
      <div class="sg-content">
        ${colorsBlock()}
        ${typeBlock()}
        ${spaceBlock()}
        ${motionBlock()}
        ${buttonsBlock()}
        ${badgesBlock()}
        ${formsBlock()}
        ${controlsBlock()}
        ${cardsBlock()}
        ${feedbackBlock()}
      </div>
    </div>`
  },
  mount(root) {
    const replay = root.querySelector('#sg-replay')
    if (replay) {
      replay.addEventListener('click', () => {
        root.querySelectorAll('[data-motion]').forEach((el) => {
          el.classList.remove('play')
          void el.offsetWidth
          el.classList.add('play')
        })
      })
    }
    root.querySelector('#sg-toast')?.addEventListener('click', () => toast('Saved to My trips'))
    root.querySelector('#sg-dialog')?.addEventListener('click', () =>
      openModal({
        title: 'Dialog',
        description: 'Focus is trapped here; Esc or the backdrop closes it and focus returns to the opener.',
        body: `<div class="modal-actions">
          <button type="button" class="btn btn-ghost" data-modal-close><span>Cancel</span></button>
          <button type="button" class="btn btn-brand" data-autofocus data-modal-close><span>Confirm</span></button>
        </div>`,
      }),
    )

    let count = 2
    const ctr = root.querySelector('#sg-counter')
    const paintCount = () => {
      ctr.innerHTML = `<div class="counter">
        <div class="counter-text"><p class="counter-label" id="sg-ctr-label">Adults</p><p class="counter-note">Age 12 and over</p></div>
        <div class="counter-controls" role="group" aria-labelledby="sg-ctr-label">
          <button type="button" class="icon-btn icon-btn-sm" data-sg-count="-1" aria-label="Fewer adults"${count <= 1 ? ' disabled' : ''}>${icon('minus', 16)}</button>
          <output class="counter-value" aria-live="polite">${count}</output>
          <button type="button" class="icon-btn icon-btn-sm" data-sg-count="1" aria-label="More adults"${count >= 8 ? ' disabled' : ''}>${icon('plus', 16)}</button>
        </div>
      </div>`
    }
    if (ctr) {
      paintCount()
      ctr.addEventListener('click', (e) => {
        const b = e.target.closest('[data-sg-count]')
        if (!b || b.disabled) return
        count = Math.min(8, Math.max(1, count + Number(b.dataset.sgCount)))
        paintCount()
        const next = ctr.querySelector(`[data-sg-count="${b.dataset.sgCount}"]:not([disabled])`) || ctr.querySelector('[data-sg-count]:not([disabled])')
        if (next) next.focus({ preventScroll: true })
      })
    }

    let seg = 'a'
    const segEl = root.querySelector('#sg-seg')
    const paintSeg = () => {
      segEl.querySelectorAll('[data-sg-seg]').forEach((b) => {
        const on = b.dataset.sgSeg === seg
        b.classList.toggle('is-active', on)
        b.setAttribute('aria-checked', String(on))
      })
    }
    segEl.addEventListener('click', (e) => {
      const b = e.target.closest('[data-sg-seg]')
      if (!b) return
      seg = b.dataset.sgSeg
      paintSeg()
    })

    const chipBtn = root.querySelector('#sg-chip')
    chipBtn.addEventListener('click', () => {
      const on = chipBtn.classList.toggle('is-active')
      chipBtn.setAttribute('aria-pressed', String(on))
    })
  },
}
