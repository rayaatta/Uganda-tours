# Uganda Family Tours: tour operator site

A travel site for a Uganda tour operator. The home page opens on a photo card
where the peaks of the Rwenzori range rise through the headline, then a
discover section, a scroll-filled statement, the peach "Why travel" band,
numbered promises, signature tours, destinations and reviews. Behind it sit the
pages a real operator ships: tour finder, tour detail with live departures, a
three-step booking request, destinations with a month-by-month season chart,
reviews you can add to, contact with FAQ, and My trips.

The site is plain **HTML, CSS, vanilla JavaScript and JSON**. There is no
framework and no build step.

## Run it

```sh
node server.mjs      # or: bun run dev   -> http://localhost:3000
node --check worker.js   # syntax check; or: bun run check
```

`server.mjs` is a small local dev server with no dependencies. It serves the
files in `public/` and sends `/api/*` requests to `worker.js`, the same plain
JavaScript module that runs on Cloudflare.

## Files

| Path | What it is |
| --- | --- |
| `public/index.html` | Page shell: loads `styles.css` and `js/app.js` |
| `public/styles.css` | All styles: design tokens, components, responsive rules |
| `public/js/app.js` | Router (History API), global click handlers, start-up |
| `public/js/data.js` | Loads the JSON files once into a shared object |
| `public/js/components.js` | HTML builders: nav, cards, accordion, fields, footer |
| `public/js/ui.js` | Modal with focus trap, toast, scroll reveal, newsletter form |
| `public/js/icons.js` | Inline SVG icons (no icon library) |
| `public/js/store.js` | `localStorage` for trips, saved tours and local reviews |
| `public/js/departures.js` | Departure dates, prices, date and money helpers |
| `public/js/validation.js` | Form rules shared by the pages |
| `public/js/api.js` | `getJson` / `postJson` helpers |
| `public/js/pages/*.js` | One module per page: `home`, `tours`, `tour`, `book`, `destinations`, `destination`, `reviews`, `contact`, `trips`, `styleguide`, `not-found` |
| `public/data/*.json` | Brand and home copy, destinations, tours, reviews, image map |
| `public/images/*.webp` | Photographs |
| `worker.js` | API: health, departures, bookings, enquiries, reviews, subscribe |
| `server.mjs` | Local dev server (static files + API) |
| `deploy.json` | Sites manifest: Worker `worker.js` and assets in `public/` |

## Pages

| Route | What it is |
| --- | --- |
| `/` | Home |
| `/tours` | Tour finder: search, destination, length, style, sort (kept in the URL) |
| `/tours/:slug` | Tour detail: highlights, gallery, itinerary, inclusions, departures, reviews |
| `/book/:slug` | Booking request in three steps; draft kept on this device |
| `/destinations`, `/destinations/:slug` | Regions, best months, tours per region |
| `/reviews` | Rating summary, filters, write a review |
| `/contact` | Enquiry / tailor-made form, office details, FAQ (`#faq`) |
| `/trips` | Requested trips (cancel) and saved tours |
| `/styleguide` | Tokens and every component in every state |

## Edit it

- Copy and contact details live in `public/data/brand.json`. The phone number
  is `+256 792 234115` (`brand.phone` for display, `brand.phoneHref` for
  `tel:` links and `brand.social` for WhatsApp).
- Tours, destinations, reviews, FAQ and image paths are JSON too:
  `public/data/tours.json`, `destinations.json`, `reviews.json`,
  `images.json`.
- `public/js/pages/` holds one module per page. Each exports `title`,
  `html(ctx)` and, when needed, `mount(root, ctx)`.
- `public/styles.css` starts with the design tokens (colours, radii, shadows,
  motion). `/styleguide` (linked in the footer) shows them all, plus every
  component.
- State lives in `localStorage` (`ugandafamily.*` keys): booked trips, saved
  tours, reviews written in this browser and the booking draft.
- The hero uses `hero.webp` and a matching cut-out `hero-front.webp` that sits
  in front of the "UGANDA" headline. If you change the hero photo, make a
  matching cut-out, or remove the `hero-front` image in
  `public/js/pages/home.js`.

## Photography

Photographs are from Wikimedia Commons and are used under the licenses listed
in the footer's "Photo credits" dialog and in `public/data/brand.json`. Replace
them with the operator's own photography before launch, or keep the credits.

## The Worker

`worker.js` validates every form and returns a reference. Connect the routes to
email, a booking system or a D1 table to keep the requests.

| Route | Returns |
| --- | --- |
| `GET /api/health` | `{ ok: true }` |
| `GET /api/tours/:slug/departures` | the next 10 departures, 404 for an unknown tour |
| `POST /api/bookings` | 201 `{ reference, total, deposit }`, 422 with `fieldErrors`, 400 for bad JSON |
| `POST /api/enquiries`, `/api/reviews`, `/api/subscribe` | 201, 422 or 400 |
| any other `/api/*` | JSON 404 |

No payment is taken anywhere.

## Deploy with Freebuff Sites

`deploy.json` points at `worker.js` and the static assets in `public/`. Deploy
those with the `sites` tool when you are ready to publish.
