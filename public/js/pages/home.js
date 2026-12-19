import { DATA, toursInDest } from '../data.js'
import { icon } from '../icons.js'
import { initScrollWords } from '../ui.js'
import {
  badge,
  btnLink,
  destinationCard,
  featureCard,
  heroFrame,
  photo,
  reviewCard,
  sectionHeading,
  stars,
  tourCard,
} from '../components.js'
import { escapeHtml as esc } from '../ui.js'

function hero() {
  const { home, brand } = DATA
  const background = photo('hero', { alt: '', eager: true, className: 'hero-layer hero-drift' })
  const content = `
    <h1 class="home-hero-heading">
      <span class="hero-word" aria-hidden="true">${esc(home.heroWord)}</span>
      <span class="sr-only">${esc(brand.fullName)}: ${esc(home.heroTitle)}</span>
    </h1>
    ${photo('heroFront', { alt: '', eager: true, className: 'hero-layer hero-drift hero-front', ariaHidden: true })}
    <div class="hero-gradient"></div>
    <div class="home-hero-bottom">
      <dl class="home-stats">
        ${home.stats
          .map(
            (s) =>
              `<div class="stat stat-light"><dt class="stat-label">${esc(s.label)}</dt><dd class="stat-value">${esc(s.value)}</dd></div>`,
          )
          .join('')}
      </dl>
      <div class="hero-cta-row">
        <div class="hero-cta-buttons">
          ${btnLink('Book Now', '/tours', { variant: 'light', size: 'md', className: 'hero-book' })}
          <a href="/destinations" class="arrow-circle" aria-label="Explore destinations">${icon('arrow-up-right', 20)}</a>
        </div>
        <p class="hero-line">${esc(home.heroLine)}</p>
      </div>
    </div>`
  return heroFrame({ className: 'home-hero', background, content })
}

function discover() {
  const d = DATA.home.discover
  return `<section class="section wrap-wide discover">
    <div class="discover-text reveal">
      ${sectionHeading({ eyebrow: d.eyebrow, title: d.title, size: 'xl' })}
      <p class="discover-body">${esc(d.body)}</p>
      <a href="/tours" class="text-link">${'<span>Find your journey</span>'}${icon('arrow-right', 16, 'text-link-icon')}</a>
    </div>
    <div class="reveal discover-media" style="transition-delay:80ms">
      ${photo('crater', { alt: '', className: 'discover-img' })}
    </div>
  </section>`
}

function statement() {
  const s = DATA.home.statement
  const words = `${s.lead} ${s.tail}`.split(' ')
  return `<section class="statement wrap-narrow">
    <h2 class="sr-only">Our promise</h2>
    <p class="display statement-text" data-scroll-words>${words.map((w) => `<span data-word>${esc(w)}</span>`).join(' ')}</p>
  </section>`
}

function whyUganda() {
  const w = DATA.home.why
  const facts = [
    { iconName: 'sun', label: 'Best time to go', value: 'Jun–Aug & Dec–Feb' },
    { iconName: 'plane', label: 'Flight from Europe', value: '8 to 9 hours' },
    { iconName: 'calendar-days', label: 'Ideal trip length', value: '7 to 12 days' },
  ]
  return `<section class="section why-wrap wrap-wide">
    <div class="why-band reveal">
      <div class="why-photo">
        ${photo('gorillaPortrait', { alt: '', className: 'why-img' })}
        <span class="why-photo-label">${esc(w.photoLabel)}</span>
        ${btnLink('Explore More', '/destinations', { variant: 'light', size: 'sm', iconRight: icon('arrow-right', 14), className: 'why-cta' })}
      </div>
      <div class="why-text">
        <p class="eyebrow">${esc(w.eyebrow)}</p>
        <h2 class="display why-title">${esc(w.title)}</h2>
        <p class="why-body">${esc(w.body)}</p>
      </div>
      <div class="why-facts">
        ${facts
          .map(
            (f) => `<div class="why-fact">
              <span class="why-fact-icon">${icon(f.iconName, 18)}</span>
              <span class="why-fact-label">${esc(f.label)}</span>
              <span class="why-fact-value">${esc(f.value)}</span>
            </div>`,
          )
          .join('')}
      </div>
    </div>
  </section>`
}

function promises() {
  const p = DATA.home.promises
  return `<section class="section wrap-wide promises">
    <div class="promises-intro reveal">
      ${sectionHeading({ eyebrow: p.eyebrow, title: p.title, size: 'lg' })}
      <p class="promises-note">${esc(p.note)}</p>
      ${btnLink('Plan a tailor-made trip', '/contact?type=custom', { variant: 'outline', className: 'promises-cta' })}
    </div>
    <div class="promises-grid">
      ${p.items
        .map(
          (it, i) =>
            `<div class="reveal promise-item${i % 2 === 1 ? ' promise-offset' : ''}" style="transition-delay:${i * 60}ms">${featureCard(i + 1, it.title, it.body, 'feature-tall')}</div>`,
        )
        .join('')}
    </div>
  </section>`
}

function featured() {
  const f = DATA.home.featured
  return `<section class="section wrap-wide featured">
    <div class="reveal">
      ${sectionHeading({
        eyebrow: f.eyebrow,
        title: f.title,
        size: 'lg',
        action: btnLink(f.cta, '/tours', { variant: 'outline', className: 'section-btn' }),
      })}
    </div>
    <div class="grid-tours featured-grid">
      ${DATA.tours
        .slice(0, 3)
        .map((t, i) => `<div class="reveal" style="transition-delay:${i * 80}ms">${tourCard(t)}</div>`)
        .join('')}
    </div>
  </section>`
}

function places() {
  const p = DATA.home.places
  return `<section class="section wrap-wide places">
    <div class="reveal">
      ${sectionHeading({
        eyebrow: p.eyebrow,
        title: p.title,
        size: 'lg',
        action: btnLink('All destinations', '/destinations', { variant: 'outline', className: 'section-btn' }),
      })}
    </div>
    <div class="places-grid">
      ${DATA.destinations
        .slice(0, 3)
        .map(
          (d, i) =>
            `<div class="reveal places-item${i === 0 ? ' places-item-wide' : ''}" style="transition-delay:${i * 80}ms">${destinationCard(
              d,
              toursInDest(d.slug).length,
              { className: 'dest-card-tall' },
            )}</div>`,
        )
        .join('')}
    </div>
  </section>`
}

function homeReviews() {
  const r = DATA.home.reviews
  const summary = DATA.ratingSummary
  return `<section class="section wrap-wide home-reviews">
    <div class="reveal">
      ${sectionHeading({
        eyebrow: r.eyebrow,
        title: r.title,
        size: 'lg',
        lead: `<span class="home-reviews-lead">${stars(summary.average)} Verified reviews from travellers in the last two years.</span>`,
        action: btnLink(r.cta, '/reviews', { variant: 'outline', className: 'section-btn' }),
      })}
    </div>
    <div class="home-reviews-grid">
      ${DATA.reviews
        .slice(0, 3)
        .map((review, i) => `<div class="reveal" style="transition-delay:${i * 80}ms">${reviewCard(review)}</div>`)
        .join('')}
    </div>
  </section>`
}

export default {
  title: () => null,
  html() {
    return `${hero()}${discover()}${statement()}${whyUganda()}${promises()}${featured()}${places()}${homeReviews()}`
  },
  mount(root) {
    return initScrollWords(root)
  },
}
