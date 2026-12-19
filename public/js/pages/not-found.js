import { btnLink, pageHero } from '../components.js'

export function notFoundHtml() {
  return pageHero({
    photo: 'rwenzori',
    eyebrow: 'Error 404',
    title: 'Lost on the mountain trail',
    lead: 'The page you were looking for has wandered off the map. The trail leads back this way.',
    position: 'center 45%',
    children: `<div class="hero-cta-badges">${btnLink('Back to home', '/', { variant: 'light' })}${btnLink('Browse tours', '/tours', {
      variant: 'glass',
      iconName: 'compass',
    })}</div>`,
  })
}

export default {
  title: () => 'Page not found',
  html: () => notFoundHtml(),
}
