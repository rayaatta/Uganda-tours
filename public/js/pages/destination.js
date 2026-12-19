import { DATA, destBySlug, toursInDest } from '../data.js'
import { icon } from '../icons.js'
import {
  btnLink,
  destinationCard,
  emptyState,
  featureCard,
  pageHero,
  sectionHeading,
  tourCard,
} from '../components.js'
import { escapeHtml as esc } from '../ui.js'
import { notFoundHtml } from './not-found.js'

function facts(d) {
  return [
    { iconName: 'calendar-days', k: 'Best time to visit', v: d.bestTime },
    { iconName: 'plane', k: 'Getting there', v: d.gettingThere },
  ]
    .map(
      (f) => `<div class="dest-fact">
        <span class="dest-fact-icon">${icon(f.iconName, 20)}</span>
        <span class="dest-fact-label">${esc(f.k)}</span>
        <span class="dest-fact-value">${esc(f.v)}</span>
      </div>`,
    )
    .join('')
}

export default {
  title(ctx) {
    const d = destBySlug(ctx.params.slug)
    return d ? `${d.name}, Uganda` : 'Destination not found'
  },
  html(ctx) {
    const d = destBySlug(ctx.params.slug)
    if (!d) return notFoundHtml()
    const tours = toursInDest(d.slug)
    const others = DATA.destinations.filter((x) => x.slug !== d.slug).slice(0, 3)
    return `${pageHero({
      photo: d.photo,
      eyebrow: d.region,
      title: d.name,
      lead: d.summary,
      crumbs: [{ label: 'Home', to: '/' }, { label: 'Destinations', to: '/destinations' }, { label: d.name }],
    })}
    <section class="section wrap-wide dest-intro" aria-labelledby="d-intro">
      <div class="dest-intro-text">
        ${sectionHeading({ eyebrow: 'Why go', title: `About ${d.name}`, id: 'd-intro', size: 'md' })}
        <p class="dest-intro-body">${esc(d.intro)}</p>
      </div>
      <dl class="dest-facts">${facts(d)}</dl>
    </section>
    <section class="section dest-highlights wrap-wide" aria-label="Highlights">
      ${d.highlights
        .map(
          (h, i) =>
            `<div class="reveal" style="transition-delay:${i * 60}ms">${featureCard(i + 1, h.title, h.body, 'feature-tall')}</div>`,
        )
        .join('')}
    </section>
    <section class="section wrap-wide" aria-labelledby="d-tours">
      ${sectionHeading({
        eyebrow: 'Tours',
        title: `Journeys through ${d.name}`,
        id: 'd-tours',
        size: 'md',
        action: btnLink('Filter all tours', `/tours?destination=${d.slug}`, { variant: 'outline', className: 'section-btn' }),
      })}
      ${
        tours.length
          ? `<div class="grid-tours section-grid">${tours.map((t) => `<div class="reveal">${tourCard(t)}</div>`).join('')}</div>`
          : `<div class="section-grid">${emptyState({
              iconName: 'calendar-days',
              title: 'No scheduled tours yet',
              body: 'We run private trips here on request.',
              action: btnLink('Plan a private trip', '/contact?type=custom'),
            })}</div>`
      }
    </section>
    <section class="section wrap-wide" aria-labelledby="d-more">
      ${sectionHeading({ eyebrow: 'Keep exploring', title: 'More of Uganda', id: 'd-more', size: 'md' })}
      <div class="grid-dest section-grid">
        ${others.map((o) => `<div class="reveal">${destinationCard(o, toursInDest(o.slug).length)}</div>`).join('')}
      </div>
    </section>`
  },
}
