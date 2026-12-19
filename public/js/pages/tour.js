import { DATA, destBySlug, tourBySlug } from '../data.js'
import { icon } from '../icons.js'
import { getSaved, getTrips } from '../store.js'
import { getJson } from '../api.js'
import { addDays, formatDate, money } from '../departures.js'
import { initReveal, openModal } from '../ui.js'
import {
  accordion,
  badge,
  badgeHtml,
  btnLink,
  pageHero,
  photo,
  reviewCard,
  sectionHeading,
  stars,
  tourCard,
} from '../components.js'
import { escapeHtml as esc } from '../ui.js'
import { notFoundHtml } from './not-found.js'

function departureSkeleton() {
  return `<div class="table-card">
    <table class="departure-table">
      <caption class="sr-only">Departure dates and prices per person</caption>
      <thead>
        <tr>
          <th scope="col">Dates</th>
          <th scope="col" class="dep-season-col">Season</th>
          <th scope="col">Availability</th>
          <th scope="col" class="dep-price-col">From</th>
        </tr>
      </thead>
      <tbody>
        ${Array.from({ length: 5 }, () => `<tr aria-hidden="true"><td class="dep-cell" colspan="4"><div class="skeleton skeleton-row"></div></td></tr>`).join('')}
      </tbody>
    </table>
  </div>`
}

function departureTable(list, selected, days) {
  return `<div class="table-card">
    <table class="departure-table">
      <caption class="sr-only">Departure dates and prices per person</caption>
      <thead>
        <tr>
          <th scope="col">Dates</th>
          <th scope="col" class="dep-season-col">Season</th>
          <th scope="col">Availability</th>
          <th scope="col" class="dep-price-col">From</th>
        </tr>
      </thead>
      <tbody>
        ${list
          .slice(0, 8)
          .map((d) => {
            const full = d.seatsLeft === 0
            const isSel = selected === d.date
            const avail = full
              ? badge('Full', 'danger')
              : d.seatsLeft <= 3
                ? badge(`${d.seatsLeft} left`, 'peach')
                : badge('Available', 'success')
            return `<tr class="dep-row${isSel ? ' is-selected' : ''}${full ? ' is-full' : ''}">
              <td class="dep-cell">
                <button type="button" class="dep-pick" data-pick="${d.date}"${full ? ' disabled' : ''} aria-pressed="${isSel}">
                  <span class="dep-dates${full ? ' is-struck' : ''}">${formatDate(d.date, { day: 'numeric', month: 'short' })} – ${formatDate(addDays(d.date, days - 1))}</span>
                  <span class="dep-pick-note">${isSel ? 'Selected' : full ? 'Full' : 'Choose this date'}</span>
                </button>
              </td>
              <td class="dep-cell dep-season-col">${esc(d.season)}</td>
              <td class="dep-cell">${avail}</td>
              <td class="dep-cell dep-price-col">${money(d.price)}</td>
            </tr>`
          })
          .join('')}
      </tbody>
    </table>
  </div>`
}

function galleryBody(shown, idx) {
  return `<div class="gallery-modal-body">
    ${photo(shown[idx], { alt: '', eager: true, className: 'gallery-modal-img' })}
    <div class="gallery-modal-nav">
      <button type="button" class="btn btn-outline btn-sm" data-gallery-prev><span>Previous</span></button>
      <span class="gallery-modal-count">${idx + 1} of ${shown.length}</span>
      <button type="button" class="btn btn-outline btn-sm" data-gallery-next><span>Next</span></button>
    </div>
  </div>`
}

function counterHtml(adults) {
  return `<div class="counter">
    <div class="counter-text"><p class="counter-label" id="ctr-tour-adults">Adults</p></div>
    <div class="counter-controls" role="group" aria-labelledby="ctr-tour-adults">
      <button type="button" class="icon-btn icon-btn-sm" data-adults="-1" aria-label="Fewer adults"${adults <= 1 ? ' disabled' : ''}>${icon('minus', 16)}</button>
      <output class="counter-value" id="tour-adults" aria-live="polite">${adults}</output>
      <button type="button" class="icon-btn icon-btn-sm" data-adults="1" aria-label="More adults"${adults >= 8 ? ' disabled' : ''}>${icon('plus', 16)}</button>
    </div>
  </div>`
}

export default {
  title(ctx) {
    const tour = tourBySlug(ctx.params.slug)
    return tour ? tour.title : 'Tour not found'
  },
  html(ctx) {
    const tour = tourBySlug(ctx.params.slug)
    if (!tour) return notFoundHtml()
    const reviews = DATA.reviews.filter((r) => r.tour === tour.slug)
    const related = DATA.tours
      .filter((t) => t.slug !== tour.slug && t.destinations.some((d) => tour.destinations.includes(d)))
      .slice(0, 3)
    const booked = getTrips().find((t) => t.tour === tour.slug && t.status === 'Requested')
    const saved = getSaved().includes(tour.slug)
    const savedLabel = saved ? `Remove ${tour.title} from saved tours` : `Save ${tour.title}`

    const heroBadges = `<div class="hero-badges">
      ${tour.badge ? badge(tour.badge, 'peach') : ''}
      ${badge(`${tour.days} days`, 'glass', icon('clock', 14))}
      ${badge(`Max ${tour.groupMax}`, 'glass', icon('users', 14))}
      ${badge(`${tour.pace} pace`, 'glass', icon('gauge', 14))}
      ${badgeHtml(`${stars(tour.rating, 12)} ${tour.rating.toFixed(1)} · ${tour.reviews} reviews`, 'glass')}
    </div>`

    const hero = pageHero({
      photo: tour.photo,
      title: tour.title,
      lead: tour.summary,
      crumbs: [{ label: 'Home', to: '/' }, { label: 'Tours', to: '/tours' }, { label: tour.title }],
      children: heroBadges,
    })

    const highlights = tour.highlights
      .map((h) => `<li class="highlight-item"><span class="highlight-check">${icon('check', 12)}</span><span>${esc(h)}</span></li>`)
      .join('')

    const gallery = `<div class="gallery">${tour.gallery
      .slice(0, 3)
      .map(
        (p, i) =>
          `<button type="button" class="gallery-btn${i === 0 ? ' gallery-first' : ''}" data-gallery-index="${i}" aria-label="Open photo: ${esc(
            DATA.alt[p],
          )}">${photo(p, { alt: '', className: 'gallery-img' })}</button>`,
      )
      .join('')}</div>`

    const included = tour.included
      .map((x) => `<li class="included-item">${icon('check', 16, 'included-icon')}<span>${esc(x)}</span></li>`)
      .join('')
    const excluded = tour.excluded
      .map((x) => `<li class="included-item excluded-item">${icon('minus', 16, 'excluded-icon')}<span>${esc(x)}</span></li>`)
      .join('')

    const reviewSection = reviews.length
      ? `<section class="tour-section" aria-labelledby="t-rev">
          ${sectionHeading({ eyebrow: 'Reviews', title: 'What travellers said', id: 't-rev', size: 'md' })}
          <div class="tour-reviews-grid">${reviews.map((r) => reviewCard(r, { showTour: false })).join('')}</div>
        </section>`
      : ''

    const relatedSection = related.length
      ? `<section class="section wrap-wide" aria-labelledby="t-rel">
          ${sectionHeading({ eyebrow: 'You might also like', title: 'Similar journeys', id: 't-rel', size: 'md' })}
          <div class="grid-tours section-grid">${related.map((t) => `<div class="reveal">${tourCard(t)}</div>`).join('')}</div>
        </section>`
      : ''

    return `${hero}
    <div class="wrap-wide tour-layout">
      <div class="tour-main">
        <section class="tour-section" aria-labelledby="t-over">
          ${sectionHeading({ eyebrow: 'Overview', title: 'The route', id: 't-over', size: 'md' })}
          <p class="tour-route-line">${icon('map-pin', 16, 'tour-route-icon')}<span>${esc(tour.route)}</span></p>
          <ul class="highlights-grid">${highlights}</ul>
          ${gallery}
        </section>
        <section class="tour-section" aria-labelledby="t-days">
          ${sectionHeading({ eyebrow: 'Day by day', title: 'Itinerary', id: 't-days', size: 'md' })}
          ${accordion(tour.itinerary.map((d, i) => ({ meta: `Day ${i + 1}`, title: d.title, body: d.body })))}
        </section>
        <section class="tour-section" aria-labelledby="t-inc">
          <h2 id="t-inc" class="sr-only">What is included</h2>
          <div class="included-grid">
            <div class="included-card">
              <h3 class="included-title">Included</h3>
              <ul class="included-list">${included}</ul>
            </div>
            <div class="excluded-card">
              <h3 class="included-title">Not included</h3>
              <ul class="included-list">${excluded}</ul>
            </div>
          </div>
        </section>
        <section class="tour-section" aria-labelledby="t-dates" id="dates">
          ${sectionHeading({
            eyebrow: 'Dates & prices',
            title: 'Upcoming departures',
            id: 't-dates',
            size: 'md',
            lead: 'Prices are per person sharing. Children aged 2 to 11 travel at 75% of the adult price; some treks have minimum age limits.',
          })}
          <div id="departure-table" class="departure-table-wrap" aria-live="polite"></div>
        </section>
        ${reviewSection}
      </div>

      <aside class="tour-aside" aria-label="Book this tour">
        <div class="tour-book-card">
          <div class="tour-book-head">
            <div>
              <p class="tour-book-from">From</p>
              <p class="display tour-book-price" id="tour-price">${money(tour.price)}</p>
              <p class="tour-book-per">per person</p>
            </div>
            <button type="button" class="save-btn save-btn-solid" data-action="save" data-slug="${tour.slug}" data-title="${esc(tour.title)}" aria-pressed="${saved}" aria-label="${esc(savedLabel)}">${icon('heart', 18)}</button>
          </div>
          <div class="tour-selected" id="tour-selected">
            <p>Choose a date in <a href="#dates" class="text-underline">Upcoming departures</a>, or pick one on the next step.</p>
          </div>
          <div class="tour-counter-wrap" id="tour-counter">${counterHtml(2)}</div>
          <a href="/book/${tour.slug}?adults=2" class="btn btn-brand btn-lg tour-book-btn" id="tour-book-btn"><span>Book this tour</span></a>
          ${
            booked
              ? `<p class="tour-booked-note">You already requested this tour (${esc(booked.reference)}). <a href="/trips" class="text-underline-strong">View in My trips</a></p>`
              : ''
          }
          ${btnLink('Ask a planner', `/contact?tour=${tour.slug}`, { variant: 'ghost', iconName: 'message-circle', className: 'tour-ask' })}
          <p class="tour-book-note">No payment now. A planner confirms within 24 hours.</p>
        </div>
        <div class="tour-dest-links">
          ${tour.destinations
            .map((slug) => {
              const dest = destBySlug(slug)
              return `<a href="/destinations/${slug}" class="tour-dest-chip">${esc(dest ? dest.name : slug)}</a>`
            })
            .join('')}
        </div>
      </aside>
    </div>
    ${relatedSection}`
  },
  mount(root, ctx) {
    const tour = tourBySlug(ctx.params.slug)
    if (!tour) return
    const tableEl = root.querySelector('#departure-table')
    const priceEl = root.querySelector('#tour-price')
    const selectedEl = root.querySelector('#tour-selected')
    const bookEl = root.querySelector('#tour-book-btn')
    const counterEl = root.querySelector('#tour-counter')

    let deps = { status: 'loading', list: [] }
    let date = null
    let adults = 2

    const updateBookHref = () => {
      const params = new URLSearchParams()
      if (date) params.set('date', date.date)
      params.set('adults', String(adults))
      bookEl.href = `/book/${tour.slug}?${params.toString()}`
    }

    const updateSidebar = () => {
      priceEl.textContent = money(date?.price ?? tour.price)
      selectedEl.innerHTML = date
        ? `<p class="tour-selected-text"><strong>${formatDate(date.date)}</strong> to ${formatDate(addDays(date.date, tour.days - 1))}</p>`
        : `Choose a date in <a href="#dates" class="text-underline">Upcoming departures</a>, or pick one on the next step.`
      updateBookHref()
    }

    const paintTable = () => {
      if (deps.status === 'loading') {
        tableEl.innerHTML = departureSkeleton()
        return
      }
      if (deps.status === 'error') {
        tableEl.innerHTML = `<div role="alert" class="dep-error"><p>We could not load the departure dates.</p><button type="button" class="btn btn-outline btn-sm" data-retry-deps><span>Try again</span></button></div>`
        return
      }
      if (!deps.list.length) {
        tableEl.innerHTML = `<div class="dep-error"><p>No departures are open right now. Ask a planner for a private date.</p></div>`
        return
      }
      tableEl.innerHTML = departureTable(deps.list, date?.date, tour.days)
    }

    const load = async () => {
      deps = { status: 'loading', list: [] }
      paintTable()
      const res = await getJson(`/api/tours/${tour.slug}/departures`)
      if (!res.ok) {
        deps = { status: 'error', list: [] }
        paintTable()
        return
      }
      deps = { status: 'ready', list: res.data.departures ?? [] }
      if (date) date = deps.list.find((d) => d.date === date.date) ?? null
      paintTable()
      updateSidebar()
    }

    tableEl.addEventListener('click', (e) => {
      if (e.target.closest('[data-retry-deps]')) {
        load()
        return
      }
      const pick = e.target.closest('[data-pick]')
      if (!pick || pick.disabled) return
      const dep = deps.list.find((d) => d.date === pick.dataset.pick)
      if (!dep) return
      date = dep
      paintTable()
      updateSidebar()
    })

    counterEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-adults]')
      if (!btn || btn.disabled) return
      adults = Math.min(8, Math.max(1, adults + Number(btn.dataset.adults)))
      counterEl.innerHTML = counterHtml(adults)
      updateBookHref()
      const next = counterEl.querySelector(`[data-adults="${btn.dataset.adults}"]:not([disabled])`) || counterEl.querySelector('[data-adults]:not([disabled])')
      if (next) next.focus({ preventScroll: true })
    })

    const galleryEl = root.querySelector('.gallery')
    if (galleryEl) {
      const shown = tour.gallery.slice(0, 3)
      galleryEl.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-gallery-index]')
        if (!btn) return
        let idx = Number(btn.dataset.galleryIndex)
        const panel = openModal({ title: DATA.alt[shown[idx]] || 'Photo', body: galleryBody(shown, idx) })
        const repaint = () => {
          panel.querySelector('.modal-body').innerHTML = galleryBody(shown, idx)
          panel.querySelector('#modal-title').textContent = DATA.alt[shown[idx]] || 'Photo'
        }
        panel.addEventListener('click', (e2) => {
          if (e2.target.closest('[data-gallery-prev]')) {
            idx = (idx + shown.length - 1) % shown.length
            repaint()
          } else if (e2.target.closest('[data-gallery-next]')) {
            idx = (idx + 1) % shown.length
            repaint()
          }
        })
      })
    }

    updateBookHref()
    load()
    initReveal(root)
  },
}
