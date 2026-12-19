import { DATA, toursInDest } from '../data.js'
import { destinationCard, pageHero, sectionHeading } from '../components.js'
import { escapeHtml as esc } from '../ui.js'

const MONTHS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
// 2 = ideal, 1 = good, 0 = rainy or quiet season.
const LABEL = ['Rainy or quiet', 'Good', 'Ideal']

function seasonTable() {
  return `<div class="season-card" role="region" aria-label="Uganda by month, scrollable" tabindex="0">
    <table class="season-table">
      <caption class="sr-only">Best months to visit each destination</caption>
      <thead>
        <tr>
          <th scope="col" class="season-dest">Destination</th>
          ${MONTHS.map((m, i) => `<th scope="col" class="season-month"><abbr title="${MONTH_NAMES[i]}">${m}</abbr></th>`).join('')}
        </tr>
      </thead>
      <tbody>
        ${DATA.destinations
          .map(
            (d) => `<tr>
              <th scope="row" class="season-dest">${esc(d.name)}</th>
              ${(DATA.seasons[d.slug] ?? [])
                .map(
                  (v, i) =>
                    `<td class="season-cell season-${v}"><span class="sr-only">${MONTH_NAMES[i]}: ${LABEL[v]}</span></td>`,
                )
                .join('')}
            </tr>`,
          )
          .join('')}
      </tbody>
    </table>
    <ul class="season-legend" aria-label="Legend">
      ${LABEL.map((l, i) => `<li><span class="season-swatch season-${i}" aria-hidden="true"></span>${l}</li>`).join('')}
    </ul>
  </div>`
}

export default {
  title: () => 'Destinations in Uganda',
  html() {
    return `${pageHero({
      photo: 'rwenzori',
      eyebrow: 'Destinations',
      title: 'Six places, one wild country',
      lead: 'Uganda packs glaciers, rainforest, savannah and the Nile into one small country. Here is where we take you, and when each place is at its best.',
      crumbs: [{ label: 'Home', to: '/' }, { label: 'Destinations' }],
      position: 'center 40%',
    })}
    <section class="section wrap-wide" aria-label="All destinations">
      <div class="grid-dest">
        ${DATA.destinations
          .map(
            (d, i) =>
              `<div class="reveal" style="transition-delay:${(i % 3) * 60}ms">${destinationCard(d, toursInDest(d.slug).length, {
                className: 'dest-card-tall',
              })}</div>`,
          )
          .join('')}
      </div>
    </section>
    <section class="section wrap-wide months-section" aria-labelledby="when">
      ${sectionHeading({
        eyebrow: 'When to go',
        title: 'Uganda by month',
        id: 'when',
        lead: 'The drier months from December to February and June to September are best for gorillas, game drives and Rwenzori trails. Green-season months bring fewer crowds and lower prices.',
      })}
      ${seasonTable()}
    </section>`
  },
}
