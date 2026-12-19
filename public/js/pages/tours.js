import { DATA } from '../data.js'
import { icon } from '../icons.js'
import { initReveal } from '../ui.js'
import { btnLink, chip, emptyState, pageHero, tourCard } from '../components.js'

const DURATIONS = [
  { value: '', label: 'Any length' },
  { value: 'short', label: 'Up to 5 days' },
  { value: 'mid', label: '6 to 9 days' },
  { value: 'long', label: '10 days or more' },
]
const SORTS = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'rating', label: 'Highest rated' },
  { value: 'days', label: 'Shortest first' },
]

function filterTours(state) {
  const needle = state.q.trim().toLowerCase()
  const out = DATA.tours.filter((t) => {
    if (needle && !`${t.title} ${t.summary} ${t.route}`.toLowerCase().includes(needle)) return false
    if (state.style && t.style !== state.style) return false
    if (state.dest && !t.destinations.includes(state.dest)) return false
    if (state.duration === 'short' && t.days > 5) return false
    if (state.duration === 'mid' && (t.days < 6 || t.days > 9)) return false
    if (state.duration === 'long' && t.days < 10) return false
    return true
  })
  const sorters = {
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
    rating: (a, b) => b.rating - a.rating || b.reviews - a.reviews,
    days: (a, b) => a.days - b.days,
  }
  const by = sorters[state.sort]
  return by ? [...out].sort(by) : out
}

export default {
  title: () => 'Safaris and tours in Uganda',
  html(ctx) {
    const qp = ctx.query
    const state = {
      q: qp.get('q') ?? '',
      style: qp.get('style') ?? '',
      duration: qp.get('duration') ?? '',
      dest: qp.get('destination') ?? '',
      sort: qp.get('sort') ?? 'recommended',
    }
    const options = (list, value) =>
      list.map((o) => `<option value="${o.value}"${o.value === value ? ' selected' : ''}>${o.label}</option>`).join('')

    return `${pageHero({
      photo: 'rwenzoriTrek',
      eyebrow: 'All tours',
      title: 'Safaris and tours in Uganda',
      lead: 'Eight journeys, from a three-day gorilla trek to ten days across Uganda’s parks and the Rwenzori ranges. Every one runs as a small group or privately for your party.',
      crumbs: [{ label: 'Home', to: '/' }, { label: 'Tours' }],
    })}
    <section class="section wrap-wide tours-section" aria-labelledby="tour-filters">
      <h2 id="tour-filters" class="sr-only">Filter tours</h2>
      <div class="filter-card">
        <div class="filter-row">
          <div class="search-wrap">
            <label for="tour-q" class="sr-only">Search tours</label>
            <span class="search-icon">${icon('search', 16)}</span>
            <input id="tour-q" type="search" class="input search-input" placeholder="Search gorillas, Rwenzori, Nile…" value="${state.q.replace(/"/g, '&quot;')}">
          </div>
          <div>
            <label for="tour-dest" class="sr-only">Destination</label>
            <select id="tour-dest" class="input select">
              <option value="">All destinations</option>
              ${DATA.destinations.map((d) => `<option value="${d.slug}"${d.slug === state.dest ? ' selected' : ''}>${d.name}</option>`).join('')}
            </select>
          </div>
          <div>
            <label for="tour-len" class="sr-only">Length</label>
            <select id="tour-len" class="input select">${options(DURATIONS, state.duration)}</select>
          </div>
          <div>
            <label for="tour-sort" class="sr-only">Sort by</label>
            <select id="tour-sort" class="input select">${options(SORTS, state.sort)}</select>
          </div>
        </div>
        <div class="filter-chips" role="group" aria-label="Travel style">
          ${icon('sliders', 16, 'filter-chips-icon')}
          ${chip({ label: 'All styles', active: !state.style, attrs: 'data-style=""' })}
          ${DATA.tourStyles.map((s) => chip({ label: s, active: state.style === s, attrs: `data-style="${s}"` })).join('')}
        </div>
      </div>
      <div class="filter-meta">
        <p class="filter-count" id="tour-count" aria-live="polite"></p>
        <button type="button" class="btn btn-ghost btn-sm filter-clear" id="tour-clear" hidden>${icon('x', 16)}<span>Clear filters</span></button>
      </div>
      <div id="tour-results" class="tours-results"></div>
    </section>`
  },
  mount(root) {
    const qp = new URLSearchParams(location.search)
    const state = {
      q: qp.get('q') ?? '',
      style: qp.get('style') ?? '',
      duration: qp.get('duration') ?? '',
      dest: qp.get('destination') ?? '',
      sort: qp.get('sort') ?? 'recommended',
    }
    const qInput = root.querySelector('#tour-q')
    const destSel = root.querySelector('#tour-dest')
    const lenSel = root.querySelector('#tour-len')
    const sortSel = root.querySelector('#tour-sort')
    const results = root.querySelector('#tour-results')
    const countEl = root.querySelector('#tour-count')
    const clearBtn = root.querySelector('#tour-clear')
    const chips = [...root.querySelectorAll('[data-style]')]

    const syncUrl = () => {
      const params = new URLSearchParams()
      if (state.q) params.set('q', state.q)
      if (state.style) params.set('style', state.style)
      if (state.duration) params.set('duration', state.duration)
      if (state.dest) params.set('destination', state.dest)
      if (state.sort && state.sort !== 'recommended') params.set('sort', state.sort)
      const qs = params.toString()
      history.replaceState({}, '', `/tours${qs ? `?${qs}` : ''}`)
    }

    const paint = () => {
      const list = filterTours(state)
      const filtered = Boolean(state.q || state.style || state.duration || state.dest)
      countEl.innerHTML = `<strong class="filter-count-num">${list.length}</strong> ${list.length === 1 ? 'tour' : 'tours'}${filtered ? ' match your filters' : ''}`
      clearBtn.hidden = !filtered
      chips.forEach((c) => {
        const active = c.dataset.style === state.style || (c.dataset.style === '' && !state.style)
        c.classList.toggle('is-active', active)
        c.setAttribute('aria-pressed', String(active))
      })
      if (list.length) {
        results.innerHTML = `<div class="grid-tours tours-grid">${list
          .map((t, i) => `<div class="reveal" style="transition-delay:${(i % 3) * 50}ms">${tourCard(t, { priority: i < 3 })}</div>`)
          .join('')}</div>`
      } else {
        results.innerHTML = emptyState({
          iconName: 'search',
          title: 'No tours match those filters',
          body: 'Try a different destination or length, or ask us to build a private route around your dates.',
          action: `<button type="button" class="btn btn-outline" data-clear-filters><span>Clear all filters</span></button>`,
        })
      }
      initReveal(results)
      syncUrl()
    }

    const clear = () => {
      state.q = ''
      state.style = ''
      state.duration = ''
      state.dest = ''
      state.sort = 'recommended'
      qInput.value = ''
      destSel.value = ''
      lenSel.value = ''
      sortSel.value = 'recommended'
      paint()
    }

    qInput.addEventListener('input', () => {
      state.q = qInput.value
      paint()
    })
    destSel.addEventListener('change', () => {
      state.dest = destSel.value
      paint()
    })
    lenSel.addEventListener('change', () => {
      state.duration = lenSel.value
      paint()
    })
    sortSel.addEventListener('change', () => {
      state.sort = sortSel.value
      paint()
    })
    chips.forEach((c) =>
      c.addEventListener('click', () => {
        state.style = c.dataset.style === state.style ? '' : c.dataset.style
        paint()
      }),
    )
    clearBtn.addEventListener('click', clear)
    results.addEventListener('click', (e) => {
      if (e.target.closest('[data-clear-filters]')) clear()
    })

    paint()
  },
}
