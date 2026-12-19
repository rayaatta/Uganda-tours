import { DATA, tourBySlug } from '../data.js'
import { icon } from '../icons.js'
import { getJson, postJson } from '../api.js'
import { addTrip } from '../store.js'
import { addDays, formatDate, money } from '../departures.js'
import { MAX_PARTY, quote, validateBookingStep } from '../validation.js'
import {
  badge,
  btn,
  btnLink,
  checkbox,
  field,
  formMessage,
  inputHtml,
  pageHero,
  photo,
  selectHtml,
  textareaHtml,
} from '../components.js'
import { escapeHtml as esc } from '../ui.js'
import { notFoundHtml } from './not-found.js'

const STEPS = ['Trip', 'Travellers', 'Review']
const STEP_OF = { tour: 0, date: 0, adults: 0, children: 0, room: 0, addOns: 0, name: 1, email: 1, phone: 1, country: 1, notes: 1, terms: 2 }
const draftKey = (slug) => `ugandafamily.draft.${slug}`

function loadDraft(slug) {
  try {
    return JSON.parse(localStorage.getItem(draftKey(slug)) ?? '{}') || {}
  } catch {
    return {}
  }
}

function stepsHtml(current) {
  return `<ol class="steps" aria-label="Booking progress">${STEPS.map((s, i) => {
    const isDone = i < current
    const active = i === current
    return `<li class="step${active ? ' is-active' : ''}"${active ? ' aria-current="step"' : ''}>
      <span class="step-dot${isDone ? ' is-done' : ''}${active ? ' is-current' : ''}">${isDone ? icon('check', 14) : i + 1}</span>
      <span class="step-label">${s}</span>
      <span class="sr-only">${isDone ? '(done)' : active ? '(current)' : ''}</span>
      ${i < STEPS.length - 1 ? '<span class="step-line" aria-hidden="true"></span>' : ''}
    </li>`
  }).join('')}</ol>`
}

function counterHtml({ label, note = '', value, min, max, key }) {
  const id = `ctr-${key}`
  return `<div class="counter">
    <div class="counter-text">
      <p class="counter-label" id="${id}">${label}</p>
      ${note ? `<p class="counter-note">${esc(note)}</p>` : ''}
    </div>
    <div class="counter-controls" role="group" aria-labelledby="${id}">
      <button type="button" class="icon-btn icon-btn-sm" data-counter="${key}" data-delta="-1" aria-label="Fewer ${label.toLowerCase()}"${value <= min ? ' disabled' : ''}>${icon('minus', 16)}</button>
      <output class="counter-value" aria-live="polite">${value}</output>
      <button type="button" class="icon-btn icon-btn-sm" data-counter="${key}" data-delta="1" aria-label="More ${label.toLowerCase()}"${value >= max ? ' disabled' : ''}>${icon('plus', 16)}</button>
    </div>
  </div>`
}

export default {
  title(ctx) {
    const tour = tourBySlug(ctx.params.slug)
    return tour ? `Book ${tour.title}` : 'Tour not found'
  },
  html(ctx) {
    const tour = tourBySlug(ctx.params.slug)
    if (!tour) return notFoundHtml()
    return `${pageHero({
      size: 'sm',
      photo: tour.photo,
      eyebrowHtml: `<span id="book-eyebrow">Step 1 of 3</span>`,
      titleHtml: `<span id="book-title">Book ${esc(tour.title)}</span>`,
      crumbs: [{ label: 'Tours', to: '/tours' }, { label: tour.title, to: `/tours/${tour.slug}` }, { label: 'Book' }],
    })}
    <div id="book-root" class="book-layout wrap-md"></div>`
  },
  mount(root, ctx) {
    const slug = ctx.params.slug
    const tour = tourBySlug(slug)
    if (!tour) return
    const rootEl = root.querySelector('#book-root')
    const eyebrowEl = root.querySelector('#book-eyebrow')
    const titleEl = root.querySelector('#book-title')
    const draft = loadDraft(slug)
    const qAdults = Number(ctx.query.get('adults'))

    const form = {
      tour: slug,
      date: ctx.query.get('date') ?? draft.date ?? '',
      adults: qAdults >= 1 && qAdults <= MAX_PARTY ? qAdults : (draft.adults ?? 2),
      children: draft.children ?? 0,
      room: draft.room ?? 'shared',
      addOns: Array.isArray(draft.addOns) ? draft.addOns : [],
      name: draft.name ?? '',
      email: draft.email ?? '',
      phone: draft.phone ?? '',
      country: draft.country ?? '',
      notes: draft.notes ?? '',
      terms: false,
    }

    let step = 0
    let errors = {}
    let status = 'idle'
    let serverError = ''
    let done = null
    let deps = { status: 'loading', list: [] }

    const getDep = () => deps.list.find((d) => d.date === form.date)

    const saveDraft = () => {
      if (done) return
      const { terms: _terms, ...rest } = form
      try {
        localStorage.setItem(draftKey(slug), JSON.stringify(rest))
      } catch {
        /* ignore */
      }
    }

    const depOption = (d) => {
      const full = d.seatsLeft === 0
      const checked = form.date === d.date
      return `<label class="dep-option${checked ? ' is-checked' : ''}${full ? ' is-full' : ''}">
        <input type="radio" name="date" value="${d.date}" data-date-radio${checked ? ' checked' : ''}${full ? ' disabled' : ''} class="sr-only">
        <span class="dep-option-info">
          <span class="dep-option-dates">${formatDate(d.date, { day: 'numeric', month: 'short' })} – ${formatDate(addDays(d.date, tour.days - 1))}</span>
          <span class="dep-option-note">${esc(d.season)} season · ${full ? 'Full' : `${d.seatsLeft} ${d.seatsLeft === 1 ? 'place' : 'places'} left`}</span>
        </span>
        <span class="dep-option-price">
          <span class="dep-option-amount">${money(d.price)}</span>
          ${checked ? badge('Selected', 'brand', '', 'dep-option-badge') : ''}
        </span>
      </label>`
    }

    const stepZero = () => {
      const departureBlock =
        deps.status === 'loading'
          ? `<div class="book-dep-skeletons" aria-hidden="true">${Array.from({ length: 4 }, () => '<div class="skeleton book-dep-skeleton"></div>').join('')}</div>
             <p class="sr-only" role="status">Loading departures</p>`
          : deps.status === 'error'
            ? formMessage('error', `We could not load departures. <button type="button" class="text-underline-strong" data-retry-deps>Try again</button>`)
            : deps.list.length
              ? `<div class="book-dep-grid">${deps.list.map(depOption).join('')}</div>`
              : formMessage('error', 'No departures are open right now. Please contact us for a private date.')

      return `<fieldset class="book-fieldset"${errors.date ? ' aria-describedby="err-date"' : ''}>
          <legend class="book-legend">Choose a departure</legend>
          ${departureBlock}
          ${errors.date ? `<p id="err-date" role="alert" class="field-error">${icon('alert-circle', 14)}<span>${esc(errors.date)}</span></p>` : ''}
        </fieldset>

        <fieldset class="book-card">
          <legend class="sr-only">Travellers</legend>
          <div class="counter-list">
            ${counterHtml({ label: 'Adults', note: 'Age 12 and over', value: form.adults, min: 1, max: MAX_PARTY - form.children, key: 'adults' })}
            ${counterHtml({ label: 'Children', note: 'Age 2 to 11, 75% of the adult price', value: form.children, min: 0, max: MAX_PARTY - form.adults, key: 'children' })}
          </div>
          ${
            errors.adults || errors.children
              ? `<p role="alert" class="field-error book-counter-error">${icon('alert-circle', 14)}<span>${esc(errors.adults ?? errors.children)}</span></p>`
              : ''
          }
        </fieldset>

        <fieldset class="book-fieldset">
          <legend class="book-legend">Room</legend>
          <div class="book-room-grid">
            ${DATA.roomTypes
              .map(
                (r) => `<label class="room-option${form.room === r.id ? ' is-checked' : ''}">
                  <input type="radio" name="room" value="${r.id}"${form.room === r.id ? ' checked' : ''} class="radio-input">
                  <span><span class="room-option-title">${esc(r.label)}</span><span class="room-option-note">${esc(r.note)}</span></span>
                </label>`,
              )
              .join('')}
          </div>
        </fieldset>

        <fieldset class="book-fieldset">
          <legend class="book-legend">Extras</legend>
          <div class="book-extras">
            ${DATA.addOns
              .map((a) =>
                checkbox({
                  id: `addon-${a.id}`,
                  name: 'addOns',
                  label: `${esc(a.label)} <span class="checkbox-note">· ${money(a.price)} ${a.id === 'guide' ? 'per day' : 'per person'}</span>`,
                  checked: form.addOns.includes(a.id),
                  attrs: `value="${a.id}"`,
                }),
              )
              .join('')}
          </div>
        </fieldset>`
    }

    const stepOne = () => `<div class="book-card book-personal">
      ${field({
        id: 'book-name',
        label: 'Lead traveller’s full name',
        error: errors.name,
        className: 'field-wide',
        control: inputHtml({ id: 'book-name', name: 'name', value: form.name, attrs: 'autocomplete="name"' }),
      })}
      ${field({
        id: 'book-email',
        label: 'Email',
        error: errors.email,
        control: inputHtml({ id: 'book-email', name: 'email', type: 'email', value: form.email, attrs: 'autocomplete="email"' }),
      })}
      ${field({
        id: 'book-phone',
        label: 'Phone',
        error: errors.phone,
        hint: 'With country code, e.g. +44 7700 900123',
        control: inputHtml({ id: 'book-phone', name: 'phone', type: 'tel', value: form.phone, attrs: 'autocomplete="tel"' }),
      })}
      ${field({
        id: 'book-country',
        label: 'Country of residence',
        error: errors.country,
        className: 'field-wide',
        control: selectHtml({
          id: 'book-country',
          name: 'country',
          value: form.country,
          options: [{ value: '', label: 'Choose a country' }, ...DATA.countries.map((c) => ({ value: c, label: c }))],
        }),
      })}
      ${field({
        id: 'book-notes',
        label: 'Anything we should know?',
        optional: true,
        hint: 'Dietary needs, mobility, celebrations',
        error: errors.notes,
        className: 'field-wide',
        control: textareaHtml({ id: 'book-notes', name: 'notes', value: form.notes }),
      })}
    </div>`

    const stepTwo = () => {
      const dep = getDep()
      const room = DATA.roomTypes.find((r) => r.id === form.room)
      const extras = form.addOns.length ? DATA.addOns.filter((a) => form.addOns.includes(a.id)).map((a) => a.label).join(', ') : 'None'
      const rows = [
        ['Departure', dep ? `${formatDate(form.date)} – ${formatDate(addDays(form.date, tour.days - 1))}` : form.date, 0],
        ['Travellers', `${form.adults} ${form.adults === 1 ? 'adult' : 'adults'}${form.children ? `, ${form.children} ${form.children === 1 ? 'child' : 'children'}` : ''}`, 0],
        ['Room', room ? room.label : '', 0],
        ['Extras', extras, 0],
        ['Lead traveller', `${form.name} · ${form.email}`, 1],
        ['Phone & country', `${form.phone} · ${form.country}`, 1],
      ]
      return `<div class="book-review">
        <dl class="book-overview">${rows
          .map(
            ([k, v, s]) => `<div class="book-overview-row">
              <div><dt class="book-overview-k">${esc(k)}</dt><dd class="book-overview-v">${esc(v)}</dd></div>
              <button type="button" class="book-edit" data-edit-step="${s}" aria-label="Edit ${esc(String(k).toLowerCase())}">Edit</button>
            </div>`,
          )
          .join('')}</dl>
        ${checkbox({
          id: 'book-terms',
          label: 'I accept the booking conditions: a 20% deposit holds my place and is refundable up to 90 days before departure.',
          checked: form.terms,
          error: errors.terms,
        })}
        ${status === 'error' && serverError ? formMessage('error', esc(serverError)) : ''}
      </div>`
    }

    const formHtml = () => `<form id="book-form" novalidate class="book-form" aria-labelledby="book-step">
      ${stepsHtml(step)}
      <h2 id="book-step" class="sr-only">${STEPS[step]}</h2>
      ${step === 0 ? stepZero() : step === 1 ? stepOne() : stepTwo()}
      <div class="book-actions">
        ${
          step > 0
            ? btn('Back', { variant: 'ghost', iconName: 'arrow-left', attrs: 'data-book-back' })
            : `<a href="/tours/${tour.slug}" class="book-back-link">${icon('arrow-left', 16)}<span>Tour details</span></a>`
        }
        <button type="submit" class="btn btn-brand btn-lg book-submit"${status === 'loading' ? ' disabled aria-busy="true"' : ''}>
          ${status === 'loading' ? icon('loader', 16, 'spin') : ''}
          <span>${step < 2 ? `Continue to ${STEPS[step + 1].toLowerCase()}` : status === 'loading' ? 'Sending…' : 'Request booking'}</span>
          ${step < 2 ? icon('arrow-right', 16) : ''}
        </button>
      </div>
      <p class="book-fine">Your answers are kept on this device until you send the request. No payment is taken on this site.</p>
    </form>`

    const doneHtml = () => {
      const party = form.adults + form.children
      const first = done.name.split(' ')[0]
      const next = [
        { iconName: 'mail', t: 'Confirmation email', b: 'Your itinerary, hotel list and visa checklist, usually the same day.' },
        { iconName: 'shield-check', t: 'Secure your place', b: 'Pay the 20% deposit by card or bank transfer. The balance is due 60 days before departure.' },
        { iconName: 'calendar-check', t: 'Pre-departure call', b: 'Two weeks before you fly, your guide calls to talk through the route.' },
      ]
      return `<section class="book-done" aria-labelledby="done-title">
        <span class="book-done-icon">${icon('check', 28)}</span>
        <div class="book-done-head" role="status">
          <h2 id="done-title" class="display book-done-title">Thank you, ${esc(first)}.</h2>
          <p class="book-done-text">We are holding ${party} ${party === 1 ? 'place' : 'places'} on the ${formatDate(done.date)} departure. A planner will email ${esc(
            done.email,
          )} within 24 hours to confirm and take the deposit.</p>
        </div>
        <dl class="book-done-stats">
          <div><dt>Reference</dt><dd>${esc(done.reference)}</dd></div>
          <div><dt>Trip total</dt><dd>${money(done.total)}</dd></div>
          <div><dt>Deposit (20%)</dt><dd>${money(done.deposit)}</dd></div>
        </dl>
        <ol class="book-done-steps">${next
          .map(
            (s) => `<li class="book-done-step">
              <span class="book-done-step-icon">${icon(s.iconName, 16)}</span>
              <div><p class="book-done-step-title">${s.t}</p><p class="book-done-step-body">${s.b}</p></div>
            </li>`,
          )
          .join('')}</ol>
        <div class="book-done-actions">
          ${btnLink('View My trips', '/trips')}
          ${btnLink('Browse more tours', '/tours', { variant: 'outline' })}
        </div>
      </section>`
    }

    const asideHtml = () => {
      const dep = getDep()
      const q = dep ? quote(tour, dep.price, form) : null
      return `<div class="book-summary-card">
        ${photo(tour.photo, { alt: '', className: 'book-summary-img' })}
        <div class="book-summary-body">
          <p class="book-summary-eyebrow">${tour.days} days · ${esc(tour.route)}</p>
          <h2 class="book-summary-title">${esc(tour.title)}</h2>
          ${
            q && dep
              ? `<dl class="price-lines">
                <div class="price-line"><dt>${form.adults} × adult at ${money(dep.price)}</dt><dd>${money(dep.price * form.adults)}</dd></div>
                ${
                  form.children > 0
                    ? `<div class="price-line"><dt>${form.children} × child at ${money(q.childPrice)}</dt><dd>${money(q.childPrice * form.children)}</dd></div>`
                    : ''
                }
                ${q.supplement > 0 ? `<div class="price-line"><dt>Single room</dt><dd>${money(q.supplement)}</dd></div>` : ''}
                ${q.extras.map((x) => `<div class="price-line"><dt>${esc(x.label)}</dt><dd>${money(x.total)}</dd></div>`).join('')}
                <div class="price-total"><dt>Total</dt><dd class="display" aria-live="polite">${money(q.total)}</dd></div>
                <div class="price-line price-deposit"><dt>Deposit due on confirmation</dt><dd>${money(q.deposit)}</dd></div>
              </dl>`
              : `<p class="book-summary-empty">Choose a departure to see your price.</p>`
          }
          <p class="book-help">${icon('shield-check', 16, 'book-help-icon')}<span>Questions? Call ${esc(DATA.brand.phone)}, ${esc(DATA.brand.hours)}.</span></p>
        </div>
      </div>`
    }

    const paint = ({ focus = null } = {}) => {
      if (eyebrowEl) eyebrowEl.textContent = done ? 'Request received' : `Step ${step + 1} of 3`
      if (titleEl) titleEl.textContent = done ? 'Your journey is on hold' : `Book ${tour.title}`
      rootEl.innerHTML = `<div class="book-main">${done ? doneHtml() : formHtml()}</div>
        <aside class="book-aside" aria-label="Trip summary">${asideHtml()}</aside>`
      if (focus) {
        const selectors = Array.isArray(focus) ? focus : [focus]
        requestAnimationFrame(() => {
          for (const sel of selectors) {
            const el = rootEl.querySelector(sel)
            if (el && !el.disabled) {
              el.focus({ preventScroll: true })
              break
            }
          }
        })
      }
    }

    const scrollToForm = () => {
      requestAnimationFrame(() => rootEl.scrollIntoView({ behavior: 'smooth', block: 'start' }))
    }

    const submit = async () => {
      status = 'loading'
      serverError = ''
      paint()
      const res = await postJson('/api/bookings', form)
      if (!res.ok) {
        status = 'error'
        serverError = res.error
        errors = res.fieldErrors ?? {}
        if (res.fieldErrors) {
          const first = Math.min(...Object.keys(res.fieldErrors).map((k) => STEP_OF[k] ?? 2))
          if (first < step) step = first
        }
        paint({ focus: '[aria-invalid="true"]' })
        scrollToForm()
        return
      }
      const { terms: _terms, ...rest } = form
      const trip = {
        ...rest,
        reference: res.data.reference,
        total: res.data.total,
        deposit: res.data.deposit,
        createdAt: new Date().toISOString(),
        status: 'Requested',
      }
      addTrip(trip)
      try {
        localStorage.removeItem(draftKey(slug))
      } catch {
        /* ignore */
      }
      status = 'idle'
      errors = {}
      done = trip
      paint()
      scrollToForm()
    }

    const next = () => {
      const errs = validateBookingStep(step, form)
      if (Object.keys(errs).length) {
        errors = errs
        paint({ focus: '[aria-invalid="true"]' })
        return
      }
      if (step < 2) {
        step += 1
        errors = {}
        paint()
        scrollToForm()
        return
      }
      submit()
    }

    const loadDeps = async () => {
      deps = { status: 'loading', list: [] }
      paint()
      const res = await getJson(`/api/tours/${tour.slug}/departures`)
      if (!res.ok) {
        deps = { status: 'error', list: [] }
        paint()
        return
      }
      deps = { status: 'ready', list: res.data.departures ?? [] }
      paint()
    }

    rootEl.addEventListener('click', (e) => {
      if (e.target.closest('[data-retry-deps]')) {
        loadDeps()
        return
      }
      const ctr = e.target.closest('[data-counter]')
      if (ctr && !ctr.disabled) {
        const key = ctr.dataset.counter
        const delta = Number(ctr.dataset.delta)
        const nextVal = Math.min(MAX_PARTY, Math.max(0, form[key] + delta))
        if (key === 'adults') form.adults = Math.max(1, Math.min(MAX_PARTY - form.children, nextVal))
        else form.children = Math.max(0, Math.min(MAX_PARTY - form.adults, nextVal))
        saveDraft()
        const sign = String(delta)
        const opposite = sign === '1' ? '-1' : '1'
        paint({
          focus: [`[data-counter="${key}"][data-delta="${sign}"]`, `[data-counter="${key}"][data-delta="${opposite}"]`],
        })
        return
      }
      const back = e.target.closest('[data-book-back]')
      if (back) {
        if (step > 0) {
          step -= 1
          errors = {}
          paint()
          scrollToForm()
        }
        return
      }
      const edit = e.target.closest('[data-edit-step]')
      if (edit) {
        step = Number(edit.dataset.editStep)
        errors = {}
        paint()
        scrollToForm()
      }
    })

    rootEl.addEventListener('change', (e) => {
      const el = e.target
      if (el.name === 'date') {
        form.date = el.value
        saveDraft()
        paint({ focus: 'input[name="date"]:checked' })
      } else if (el.name === 'room') {
        form.room = el.value
        saveDraft()
        paint({ focus: 'input[name="room"]:checked' })
      } else if (el.name === 'addOns') {
        form.addOns = el.checked ? [...new Set([...form.addOns, el.value])] : form.addOns.filter((x) => x !== el.value)
        saveDraft()
        paint({ focus: `#${el.id}` })
      } else if (el.id === 'book-terms') {
        form.terms = el.checked
      } else if (el.name in form) {
        form[el.name] = el.value
        saveDraft()
      }
    })

    rootEl.addEventListener('input', (e) => {
      const el = e.target
      if (el.name in form && el.name !== 'date' && el.name !== 'room' && el.name !== 'addOns' && el.id !== 'book-terms') {
        form[el.name] = el.value
        saveDraft()
      }
    })

    rootEl.addEventListener('submit', (e) => {
      if (!e.target.closest('#book-form')) return
      e.preventDefault()
      next()
    })

    loadDeps()
  },
}
