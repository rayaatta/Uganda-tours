import { DATA, tourBySlug } from '../data.js'
import { icon } from '../icons.js'
import { postJson } from '../api.js'
import { validateEnquiry } from '../validation.js'
import {
  accordion,
  field,
  formMessage,
  inputHtml,
  pageHero,
  photo,
  sectionHeading,
  selectHtml,
  textareaHtml,
} from '../components.js'
import { escapeHtml as esc } from '../ui.js'

export default {
  title: () => 'Contact a planner',
  html(ctx) {
    const contact = DATA.contact
    return `${pageHero({
      photo: 'kampala',
      size: 'sm',
      eyebrow: contact.eyebrow,
      title: contact.title,
      crumbs: [{ label: 'Home', to: '/' }, { label: 'Contact' }],
    })}
    <div class="wrap-wide contact-layout">
      <section aria-labelledby="c-form" class="contact-form-col">
        ${sectionHeading({ title: 'Send us a message', id: 'c-form', size: 'md', lead: esc(contact.body) })}
        <div id="contact-form-area"></div>
      </section>
      <aside aria-label="Our office" class="contact-aside">
        <div class="contact-photo-wrap">${photo('rwenzoriTrek', { alt: '', className: 'contact-photo' })}</div>
        <ul class="contact-card">
          <li>${icon('map-pin', 16, 'contact-icon')}<span>${esc(DATA.brand.address)}</span></li>
          <li>${icon('clock', 16, 'contact-icon')}<span>${esc(DATA.brand.hours)}</span></li>
          <li><a href="tel:${DATA.brand.phoneHref}" class="contact-link">${icon('phone', 16)}<span>${esc(DATA.brand.phone)}</span></a></li>
          <li><a href="mailto:${DATA.brand.email}" class="contact-link">${icon('mail', 16)}<span>${esc(DATA.brand.email)}</span></a></li>
        </ul>
      </aside>
    </div>
    <section id="faq" class="section wrap-narrow faq-section" aria-labelledby="faq-title">
      ${sectionHeading({ eyebrow: 'Before you go', title: 'Frequently asked questions', id: 'faq-title', size: 'md', align: 'center' })}
      ${accordion(DATA.faq.map((x) => ({ title: x.q, body: x.a })), { defaultOpen: [0], className: 'faq-accordion' })}
    </section>`
  },
  mount(root, ctx) {
    const area = root.querySelector('#contact-form-area')
    const contact = DATA.contact
    const presetTour = tourBySlug(ctx.query.get('tour') ?? '')
    const f = {
      topic: ctx.query.get('type') === 'custom' ? contact.topics[1] : presetTour ? contact.topics[0] : '',
      tour: presetTour ? presetTour.slug : '',
      name: '',
      email: '',
      phone: '',
      month: '',
      travellers: '2',
      budget: '',
      message: presetTour ? `I’d like to know more about ${presetTour.title}.` : '',
    }
    let errors = {}
    let status = 'idle'
    let serverError = ''
    let sent = null

    const formHtml = () => `<form id="contact-form" novalidate class="form-card contact-form">
        ${field({
          id: 'c-topic',
          label: 'What is it about?',
          error: errors.topic,
          control: selectHtml({
            id: 'c-topic',
            name: 'topic',
            value: f.topic,
            options: [{ value: '', label: 'Choose a topic' }, ...contact.topics.map((t) => ({ value: t, label: t }))],
          }),
        })}
        ${field({
          id: 'c-tour',
          label: 'Tour',
          optional: true,
          control: selectHtml({
            id: 'c-tour',
            name: 'tour',
            value: f.tour,
            options: [{ value: '', label: 'No particular tour' }, ...DATA.tours.map((t) => ({ value: t.slug, label: t.title }))],
          }),
        })}
        ${field({ id: 'c-name', label: 'Full name', error: errors.name, control: inputHtml({ id: 'c-name', name: 'name', value: f.name, attrs: 'autocomplete="name"' }) })}
        ${field({ id: 'c-email', label: 'Email', error: errors.email, control: inputHtml({ id: 'c-email', name: 'email', type: 'email', value: f.email, attrs: 'autocomplete="email"' }) })}
        ${field({ id: 'c-phone', label: 'Phone', optional: true, error: errors.phone, control: inputHtml({ id: 'c-phone', name: 'phone', type: 'tel', value: f.phone, attrs: 'autocomplete="tel"' }) })}
        ${field({ id: 'c-month', label: 'When would you travel?', optional: true, error: errors.month, control: inputHtml({ id: 'c-month', name: 'month', type: 'month', value: f.month }) })}
        ${field({ id: 'c-travellers', label: 'Travellers', error: errors.travellers, control: inputHtml({ id: 'c-travellers', name: 'travellers', type: 'number', value: f.travellers, attrs: 'min="1" max="40" inputmode="numeric"' }) })}
        ${field({
          id: 'c-budget',
          label: 'Budget per person',
          optional: true,
          control: selectHtml({
            id: 'c-budget',
            name: 'budget',
            value: f.budget,
            options: [{ value: '', label: 'Not sure yet' }, ...contact.budgets.map((b) => ({ value: b, label: b }))],
          }),
        })}
        ${field({
          id: 'c-message',
          label: 'Your message',
          error: errors.message,
          className: 'field-wide',
          control: textareaHtml({ id: 'c-message', name: 'message', value: f.message, placeholder: 'Dates, interests, who is travelling…' }),
        })}
        ${status === 'error' && serverError ? `<div class="field-wide">${formMessage('error', esc(serverError))}</div>` : ''}
        <div class="form-actions field-wide">
          <p class="form-note">We reply within one working day.</p>
          <button type="submit" class="btn btn-brand btn-lg"${status === 'loading' ? ' disabled aria-busy="true"' : ''}>${
            status === 'loading' ? icon('loader', 16, 'spin') : ''
          }<span>${status === 'loading' ? 'Sending…' : 'Send message'}</span>${status === 'loading' ? '' : icon('send', 16)}</button>
        </div>
      </form>`

    const successHtml = () => `<div class="form-card contact-success">
        ${formMessage(
          'success',
          `<p class="form-msg-strong">Message sent. Your reference is ${esc(sent)}.</p><p>A planner will reply to ${esc(f.email)} within one working day.</p>`,
        )}
        <button type="button" class="btn btn-outline" id="contact-again"><span>Send another message</span></button>
      </div>`

    const paint = () => {
      area.innerHTML = sent ? successHtml() : formHtml()
    }

    const focusInvalid = () => {
      requestAnimationFrame(() => {
        const el = area.querySelector('[aria-invalid="true"]')
        if (el && el.focus) el.focus()
      })
    }

    const onField = (e) => {
      const el = e.target
      if (el.name && el.name in f) {
        f[el.name] = el.value
        delete errors[el.name]
      }
    }
    area.addEventListener('input', onField)
    area.addEventListener('change', onField)

    area.addEventListener('click', (e) => {
      if (!e.target.closest('#contact-again')) return
      sent = null
      status = 'idle'
      serverError = ''
      errors = {}
      f.message = ''
      paint()
    })

    area.addEventListener('submit', async (e) => {
      if (!e.target.closest('#contact-form')) return
      e.preventDefault()
      const payload = { ...f, travellers: f.travellers ? Number(f.travellers) : undefined }
      const errs = validateEnquiry(payload)
      if (Object.keys(errs).length) {
        errors = errs
        paint()
        focusInvalid()
        return
      }
      status = 'loading'
      serverError = ''
      paint()
      const res = await postJson('/api/enquiries', payload)
      if (!res.ok) {
        status = 'error'
        serverError = res.error
        errors = res.fieldErrors ?? {}
        paint()
        focusInvalid()
        return
      }
      status = 'idle'
      errors = {}
      sent = res.data.reference
      paint()
    })

    paint()
  },
}
