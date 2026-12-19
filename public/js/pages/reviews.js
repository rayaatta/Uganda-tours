import { DATA } from '../data.js'
import { icon, starSvg } from '../icons.js'
import { addReview, getLocalReviews } from '../store.js'
import { postJson } from '../api.js'
import { validateReview } from '../validation.js'
import { closeModal, initReveal, openModal, toast } from '../ui.js'
import { emptyState, field, formMessage, inputHtml, pageHero, reviewCard, selectHtml, stars, textareaHtml } from '../components.js'
import { escapeHtml as esc } from '../ui.js'

const PAGE = 6
const EMPTY = { name: '', from: '', tour: '', rating: 0, title: '', body: '' }

function starPicker(value, invalid) {
  return `<div class="star-picker" role="radiogroup" aria-label="Rating"${invalid ? ' aria-invalid="true" aria-describedby="rating-err"' : ''}>
    ${[5, 4, 3, 2, 1]
      .map(
        (i) =>
          `<label class="star-opt"><input type="radio" name="rating" value="${i}"${value === i ? ' checked' : ''} class="sr-only" aria-label="${i} star${
            i > 1 ? 's' : ''
          }"><span class="star-opt-icon">${starSvg(32)}</span></label>`,
      )
      .join('')}
  </div>`
}

function reviewFormHtml(f, errors, loading, serverError) {
  return `<form id="review-form" novalidate class="review-form">
    <div class="field">
      <span class="field-label" id="rating-label">Your rating</span>
      ${starPicker(f.rating, Boolean(errors.rating))}
      ${errors.rating ? `<p id="rating-err" class="field-error">${icon('alert-circle', 14)}<span>${esc(errors.rating)}</span></p>` : ''}
    </div>
    ${field({
      id: 'rf-tour',
      label: 'Which tour?',
      error: errors.tour,
      control: selectHtml({
        id: 'rf-tour',
        name: 'tour',
        value: f.tour,
        options: [{ value: '', label: 'Choose a tour' }, ...DATA.tours.map((t) => ({ value: t.slug, label: t.title }))],
      }),
    })}
    <div class="field-row">
      ${field({
        id: 'rf-name',
        label: 'Your name',
        error: errors.name,
        control: inputHtml({ id: 'rf-name', name: 'name', value: f.name, attrs: 'autocomplete="name" data-autofocus' }),
      })}
      ${field({
        id: 'rf-from',
        label: 'Where you’re from',
        optional: true,
        control: inputHtml({ id: 'rf-from', name: 'from', value: f.from, placeholder: 'City, country' }),
      })}
    </div>
    ${field({ id: 'rf-title', label: 'Headline', error: errors.title, control: inputHtml({ id: 'rf-title', name: 'title', value: f.title }) })}
    ${field({
      id: 'rf-body',
      label: 'Your review',
      error: errors.body,
      hint: 'At least 20 characters',
      control: textareaHtml({ id: 'rf-body', name: 'body', value: f.body }),
    })}
    ${serverError ? formMessage('error', esc(serverError)) : ''}
    <button type="submit" class="btn btn-brand review-submit"${loading ? ' disabled aria-busy="true"' : ''}>${
      loading ? icon('loader', 16, 'spin') : ''
    }<span>${loading ? 'Publishing…' : 'Publish review'}</span></button>
  </form>`
}

export default {
  title: () => 'Traveller reviews',
  html() {
    const summary = DATA.ratingSummary
    const max = Math.max(...summary.breakdown)
    return `${pageHero({
      photo: 'bwindi',
      size: 'sm',
      eyebrow: 'Reviews',
      title: 'In travellers’ words',
      crumbs: [{ label: 'Home', to: '/' }, { label: 'Reviews' }],
      position: 'center 35%',
    })}
    <section class="section wrap-wide reviews-layout" aria-label="Rating summary">
      <aside class="rating-card">
        <p class="display rating-avg">${summary.average.toFixed(1)}</p>
        ${stars(summary.average, 20)}
        <p class="rating-count">From ${summary.total.toLocaleString('en-US')} verified reviews</p>
        <ul class="rating-bars" aria-label="Rating breakdown">
          ${summary.breakdown
            .map(
              (n, i) =>
                `<li class="rating-bar-item"><span class="rating-bar-label">${5 - i}${starSvg(12, true, 'rating-star')}</span><span class="rating-bar-track"><span class="rating-bar-fill" style="width:${(n / max) * 100}%"></span></span><span class="rating-bar-count">${n.toLocaleString('en-US')}</span></li>`,
            )
            .join('')}
        </ul>
        <button type="button" class="btn btn-brand rating-write" data-action="write-review">${icon('message-plus', 16)}<span>Write a review</span></button>
      </aside>

      <div class="reviews-main">
        <div class="reviews-toolbar">
          <div class="reviews-chips" role="group" aria-label="Filter by rating">
            <button type="button" class="chip is-active" data-rating="0" aria-pressed="true">All ratings</button>
            ${[5, 4, 3].map((n) => `<button type="button" class="chip" data-rating="${n}" aria-pressed="false">${n} stars</button>`).join('')}
          </div>
          <div class="reviews-selects">
            <div class="reviews-select-tour">
              <label for="rv-tour" class="sr-only">Tour</label>
              <select id="rv-tour" class="input select">
                <option value="">All tours</option>
                ${DATA.tours.map((t) => `<option value="${t.slug}">${esc(t.title)}</option>`).join('')}
              </select>
            </div>
            <div class="reviews-select-sort">
              <label for="rv-sort" class="sr-only">Sort</label>
              <select id="rv-sort" class="input select">
                <option value="newest">Newest</option>
                <option value="highest">Highest</option>
                <option value="lowest">Lowest</option>
              </select>
            </div>
          </div>
        </div>
        <p class="reviews-shown" aria-live="polite"><strong id="rv-count" class="filter-count-num"></strong> reviews shown</p>
        <div id="reviews-list" class="reviews-list"></div>
        <div id="reviews-more" class="reviews-more"></div>
      </div>
    </section>`
  },
  mount(root) {
    let tour = ''
    let rating = 0
    let sort = 'newest'
    let shown = PAGE

    const listEl = root.querySelector('#reviews-list')
    const moreEl = root.querySelector('#reviews-more')
    const countEl = root.querySelector('#rv-count')
    const chips = [...root.querySelectorAll('[data-rating]')]
    const tourSel = root.querySelector('#rv-tour')
    const sortSel = root.querySelector('#rv-sort')

    const filtered = () => {
      const all = [...getLocalReviews().map((r) => ({ ...r, mine: true })), ...DATA.reviews]
      const out = all.filter((r) => (!tour || r.tour === tour) && (!rating || r.rating === rating))
      return out.sort((a, b) =>
        sort === 'newest' ? b.date.localeCompare(a.date) : sort === 'highest' ? b.rating - a.rating : a.rating - b.rating,
      )
    }

    const paint = () => {
      const list = filtered()
      countEl.textContent = String(list.length)
      chips.forEach((c) => {
        const active = Number(c.dataset.rating || 0) === rating
        c.classList.toggle('is-active', active)
        c.setAttribute('aria-pressed', String(active))
      })
      if (list.length) {
        listEl.innerHTML = `<div class="reviews-grid">${list
          .slice(0, shown)
          .map((r) => `<div class="reveal">${reviewCard(r)}</div>`)
          .join('')}</div>`
        moreEl.innerHTML =
          shown < list.length
            ? `<button type="button" class="btn btn-outline reviews-more-btn" data-more-reviews><span>Show more reviews (${list.length - shown})</span></button>`
            : ''
      } else {
        listEl.innerHTML = emptyState({
          iconName: 'message-circle',
          title: 'No reviews match',
          body: 'Try another tour or rating, or be the first to review this trip.',
          action: `<button type="button" class="btn btn-outline" data-show-all><span>Show all reviews</span></button>`,
        })
        moreEl.innerHTML = ''
      }
      initReveal(listEl)
    }

    chips.forEach((c) =>
      c.addEventListener('click', () => {
        const n = Number(c.dataset.rating || 0)
        rating = n === rating ? 0 : n
        shown = PAGE
        paint()
      }),
    )
    tourSel.addEventListener('change', () => {
      tour = tourSel.value
      shown = PAGE
      paint()
    })
    sortSel.addEventListener('change', () => {
      sort = sortSel.value
      paint()
    })
    moreEl.addEventListener('click', (e) => {
      if (!e.target.closest('[data-more-reviews]')) return
      shown += PAGE
      paint()
    })
    listEl.addEventListener('click', (e) => {
      if (!e.target.closest('[data-show-all]')) return
      tour = ''
      rating = 0
      tourSel.value = ''
      shown = PAGE
      paint()
    })

    const openReviewModal = () => {
      const f = { ...EMPTY }
      let errors = {}
      let loading = false
      let serverError = ''

      const panel = openModal({
        title: 'Write a review',
        description: 'Reviews you write here are saved in this browser.',
        body: '<div id="rf-wrap"></div>',
      })
      const wrap = panel.querySelector('#rf-wrap')
      const paintForm = () => {
        wrap.innerHTML = reviewFormHtml(f, errors, loading, serverError)
      }
      paintForm()

      wrap.addEventListener('input', (e) => {
        const el = e.target
        if (el.name in f && el.type !== 'radio') {
          f[el.name] = el.value
          delete errors[el.name]
        }
      })
      wrap.addEventListener('change', (e) => {
        const el = e.target
        if (el.name === 'rating') {
          f.rating = Number(el.value)
          delete errors.rating
        } else if (el.name === 'tour') {
          f.tour = el.value
          delete errors.tour
        }
      })
      wrap.addEventListener('submit', async (e) => {
        e.preventDefault()
        const errs = validateReview(f)
        if (Object.keys(errs).length) {
          errors = errs
          paintForm()
          requestAnimationFrame(() => {
            const target = wrap.querySelector(
              '.input[aria-invalid="true"], .star-picker[aria-invalid] input:checked, .star-picker[aria-invalid] input',
            )
            if (target && target.focus) target.focus()
          })
          return
        }
        loading = true
        serverError = ''
        paintForm()
        const res = await postJson('/api/reviews', f)
        loading = false
        if (!res.ok) {
          serverError = res.error
          errors = res.fieldErrors ?? {}
          paintForm()
          return
        }
        addReview({ ...f, id: res.data.id, from: f.from.trim() || 'Traveller', date: new Date().toISOString().slice(0, 10) })
        toast('Thank you. Your review is published on this device.')
        closeModal()
        paint()
      })
    }

    root.addEventListener('click', (e) => {
      if (e.target.closest('[data-action="write-review"]')) openReviewModal()
    })

    paint()
  },
}
