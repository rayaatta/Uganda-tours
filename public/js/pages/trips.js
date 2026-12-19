import { DATA, tourBySlug } from '../data.js'
import { icon } from '../icons.js'
import { cancelTrip, getSaved, getTrips } from '../store.js'
import { addDays, formatDate, money } from '../departures.js'
import { closeModal, initReveal, openModal, toast, updateNavBadges } from '../ui.js'
import { badge, btnLink, emptyState, pageHero, photo, tourCard } from '../components.js'
import { escapeHtml as esc } from '../ui.js'

function tripCard(trip) {
  const tour = tourBySlug(trip.tour)
  if (!tour) return ''
  const cancelled = trip.status === 'Cancelled'
  const party = trip.adults + trip.children
  return `<article class="trip-card">
    ${photo(tour.photo, { alt: '', className: 'trip-img' })}
    <div class="trip-body">
      <div class="trip-top">
        ${badge(cancelled ? 'Cancelled' : 'Awaiting confirmation', cancelled ? 'neutral' : 'success')}
        <span class="trip-ref">Ref ${esc(trip.reference)}</span>
      </div>
      <h3 class="trip-title"><a href="/tours/${tour.slug}" class="trip-link">${esc(tour.title)}</a></h3>
      <ul class="trip-meta">
        <li>${icon('calendar-days', 16)}${formatDate(trip.date)} – ${formatDate(addDays(trip.date, tour.days - 1))}</li>
        <li>${icon('users', 16)}${party} ${party === 1 ? 'traveller' : 'travellers'}</li>
      </ul>
      <div class="trip-foot">
        <p class="trip-total">Total <strong>${money(trip.total)}</strong> · deposit ${money(trip.deposit)}</p>
        ${!cancelled ? `<button type="button" class="btn btn-ghost btn-sm trip-cancel" data-cancel="${esc(trip.reference)}"><span>Cancel request</span></button>` : ''}
      </div>
    </div>
  </article>`
}

export default {
  title: () => 'My trips',
  html() {
    return `${pageHero({
      photo: 'boat',
      size: 'sm',
      eyebrow: 'Your account on this device',
      title: 'My trips',
      crumbs: [{ label: 'Home', to: '/' }, { label: 'My trips' }],
    })}
    <section class="section wrap-md trips-section" aria-label="Trips and saved tours">
      <div class="segmented" role="radiogroup" aria-label="Show">
        <button type="button" role="radio" class="seg-btn" data-tab="booked" aria-checked="true">Requested (<span data-trips-count>0</span>)</button>
        <button type="button" role="radio" class="seg-btn" data-tab="saved" aria-checked="false">Saved (<span data-saved-count>0</span>)</button>
      </div>
      <div id="trips-content" class="trips-content"></div>
    </section>`
  },
  mount(root) {
    const content = root.querySelector('#trips-content')
    const tabBtns = [...root.querySelectorAll('[data-tab]')]
    const tripsCountEl = root.querySelector('[data-trips-count]')
    const savedCountEl = root.querySelector('[data-saved-count]')
    const tripsNow = getTrips()
    const savedNow = getSaved()
    let tab = tripsNow.length || !savedNow.length ? 'booked' : 'saved'

    const paint = () => {
      const trips = getTrips()
      const saved = getSaved()
      tripsCountEl.textContent = String(trips.length)
      savedCountEl.textContent = String(saved.length)
      tabBtns.forEach((b) => {
        const active = b.dataset.tab === tab
        b.classList.toggle('is-active', active)
        b.setAttribute('aria-checked', String(active))
      })
      if (tab === 'booked') {
        content.innerHTML = trips.length
          ? `<div class="trips-list">${trips.map(tripCard).join('')}</div>`
          : emptyState({
              iconName: 'luggage',
              title: 'No trips requested yet',
              body: 'When you request a departure it appears here, with its reference and price.',
              action: btnLink('Browse tours', '/tours'),
            })
      } else {
        const savedTours = DATA.tours.filter((t) => saved.includes(t.slug))
        content.innerHTML = savedTours.length
          ? `<div class="grid-tours">${savedTours.map((t) => `<div class="reveal">${tourCard(t)}</div>`).join('')}</div>`
          : emptyState({
              iconName: 'heart',
              title: 'Nothing saved yet',
              body: 'Tap the heart on any tour to keep it here while you decide.',
              action: btnLink('Find a tour', '/tours'),
            })
      }
      initReveal(content)
    }

    const openCancel = (reference) => {
      openModal({
        title: 'Cancel this request?',
        description: 'Your places are released and the planner is told. You can request the tour again at any time.',
        body: `<div class="modal-actions">
          <button type="button" class="btn btn-ghost" data-autofocus data-keep><span>Keep it</span></button>
          <button type="button" class="btn btn-danger" data-confirm-cancel="${esc(reference)}"><span>Cancel request</span></button>
        </div>`,
        onMount(panel) {
          panel.addEventListener('click', (e) => {
            if (e.target.closest('[data-keep]')) {
              closeModal()
            } else if (e.target.closest('[data-confirm-cancel]')) {
              cancelTrip(reference)
              closeModal()
              toast('Request cancelled')
            }
          })
        },
      })
    }

    root.addEventListener('click', (e) => {
      const tabBtn = e.target.closest('[data-tab]')
      if (tabBtn) {
        tab = tabBtn.dataset.tab
        paint()
        return
      }
      const cancelBtn = e.target.closest('[data-cancel]')
      if (cancelBtn) openCancel(cancelBtn.dataset.cancel)
    })

    const onStoreChange = () => {
      paint()
      updateNavBadges()
    }
    document.addEventListener('store:change', onStoreChange)
    paint()
    return () => document.removeEventListener('store:change', onStoreChange)
  },
}
