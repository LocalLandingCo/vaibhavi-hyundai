import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Section from './Section'
import { PhoneIcon, WhatsAppIcon } from './Icons'
import { business } from '../content'
import { quoteConfig, quotePrices } from '../quoteConfig'
import { telLink, waLink, kmTag } from '../lib/helpers'

const OTHER = 'other'
const EMPTY = {
  serviceId: '', typeId: '', make: '', model: '', fuel: '', year: '', km: '', note: '',
  extra: {}, date: '', window: '', name: '', phone: '',
}

// Today in India as YYYY-MM-DD, whatever the visitor's device timezone is.
const indiaToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())

// Order the fields appear on screen, so focus goes to the first one with a problem.
const ORDER = ['serviceId', 'typeId', 'make', 'model', 'fuel', 'date', 'window', 'name', 'phone']
const MODES = ['quote', 'book']

const LABEL = 'block text-sm font-semibold text-slate-700'
const INPUT =
  'mt-1 w-full rounded-lg border bg-white px-3 py-2.5 text-ink placeholder-slate-400 focus:outline-none focus:ring-2'

function Field({ id, label, error, children }) {
  return (
    <div>
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm font-semibold text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}

// One form for both jobs. No backend: it builds a wa.me message. Mode "quote" asks what
// exactly is needed and the car; mode "book" also needs a date, drop-off window, name and
// phone. Per-service questions live in quoteConfig.js; prices only show once the owner
// fills quotePrices.
export default function BookQuote({ t, lang }) {
  const q = t.quote
  const b = t.booking
  const c = t.bookQuote
  const [mode, setMode] = useState('quote')
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({}) // { field: message }
  const [minDate, setMinDate] = useState() // set in the browser, not at build time
  const tabs = useRef({})
  useEffect(() => setMinDate(indiaToday()), [])
  const booking = mode === 'book'

  const clearError = (...keys) =>
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !keys.includes(k))))
  const set = (key) => (ev) => {
    const { value } = ev.target
    setForm((f) => ({ ...f, [key]: value }))
    clearError(key)
  }
  const setExtra = (id) => (ev) => {
    const { value } = ev.target
    setForm((f) => ({ ...f, extra: { ...f.extra, [id]: value } }))
  }
  const pickService = (ev) => {
    const { value } = ev.target
    setForm((f) => ({ ...f, serviceId: value, typeId: '', extra: {} }))
    clearError('serviceId', 'typeId')
  }
  const pickMode = (m) => {
    setMode(m)
    setErrors({})
  }
  function onTabKey(ev) {
    const to = { ArrowLeft: booking ? 'quote' : 'book', ArrowRight: booking ? 'quote' : 'book', Home: 'quote', End: 'book' }[ev.key]
    if (!to) return
    ev.preventDefault()
    pickMode(to)
    tabs.current[to]?.focus()
  }

  const isOther = form.serviceId === OTHER
  const service = t.services.items.find((s) => s.id === form.serviceId)
  const cfg = service ? quoteConfig[lang]?.[service.id] : undefined
  const type = cfg?.types.find((x) => x.id === form.typeId)
  const price = service && type ? quotePrices[`${service.id}.${type.id}`] : undefined

  const phone = form.phone.replace(/[\s+-]/g, '').replace(/^(91|0)(?=\d{10}$)/, '')

  function validate() {
    const errs = {}
    const need = (...keys) => keys.forEach((k) => !form[k].trim() && (errs[k] = b.errors.required))
    need('serviceId', 'make', 'model', 'fuel')
    if (cfg && !type) errs.typeId = b.errors.required
    if (booking) {
      need('date', 'window', 'name', 'phone')
      if (!errs.phone && !/^[6-9]\d{9}$/.test(phone)) errs.phone = b.errors.phone
      if (!errs.date) {
        if (form.date < indiaToday()) errs.date = b.errors.past
        else if (new Date(`${form.date}T00:00`).getDay() === business.closedDay) errs.date = b.errors.closed
      }
    }
    return errs
  }

  function onSubmit(ev) {
    ev.preventDefault()
    const errs = validate()
    const first = ORDER.find((k) => errs[k])
    if (first) {
      // Show the messages first, so a screen reader reads them when focus arrives.
      flushSync(() => setErrors(errs))
      document.getElementById(`bq-${first}`)?.focus()
      return
    }

    const lines = [booking ? b.msg.hello : q.msg.hello, `${q.msg.service}: ${service ? service.title : b.serviceOther}`]
    if (type) lines.push(`${q.msg.type}: ${type.label}`)
    lines.push(`${q.msg.car}: ${form.make.trim()} ${form.model.trim()}`, `${q.msg.fuel}: ${form.fuel}`)
    if (!booking && form.year.trim()) lines.push(`${q.msg.year}: ${form.year.trim()}`)
    if (form.km.trim()) lines.push(`${q.msg.km}: ${form.km.trim()}`)
    if (cfg && type) {
      cfg.fields.filter((f) => form.extra[f.id]?.trim()).forEach((f) => lines.push(`${f.label}: ${form.extra[f.id].trim()}`))
    }

    if (booking) {
      const [y, m, d] = form.date.split('-').map(Number)
      const win = b.windows.find((w) => w.id === form.window)?.label ?? form.window
      lines.push(`${b.msg.date}: ${d}/${m}/${y}`, `${b.msg.window}: ${win}`, `${b.msg.name}: ${form.name.trim()}`, `${b.msg.phone}: ${phone}`)
    } else if (form.name.trim()) {
      lines.push(`${b.msg.name}: ${form.name.trim()}`)
    }

    if (!booking && form.note.trim()) lines.push(`${q.msg.note}: ${form.note.trim()}`)
    window.open(waLink(lines.join('\n')), '_blank', 'noopener,noreferrer')
  }

  // Props shared by every control: id, value, styling and error state.
  const control = (key, required) => ({
    id: `bq-${key}`,
    value: form[key],
    onChange: set(key),
    'aria-required': required || undefined,
    'aria-invalid': errors[key] ? true : undefined,
    'aria-describedby': errors[key] ? `bq-${key}-error` : undefined,
    className: `${INPUT} ${
      errors[key]
        ? 'border-red-600 focus:border-red-600 focus:ring-red-600/30'
        : 'border-slate-300 focus:border-brand-600 focus:ring-brand-600/30'
    }`,
  })
  const wrap = (key, text) => ({ id: `bq-${key}`, label: text, error: errors[key] })
  const heading = 'text-sm font-bold uppercase tracking-wide text-brand-700'
  const tab = (active) =>
    `flex-1 rounded-lg px-4 py-2.5 text-sm font-bold transition-colors ${
      active ? 'bg-brand-700 text-white shadow' : 'text-slate-700 hover:bg-slate-100'
    }`

  let step = 0
  const num = () => `${++step}. `

  return (
    <Section id="book" km={kmTag(t, 3)} title={c.title} subtitle={c.subtitle} tone="soft">
      <form onSubmit={onSubmit} noValidate className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div role="tablist" aria-label={c.title} className="flex gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 sm:max-w-md">
          {MODES.map((m) => (
            <button
              key={m}
              ref={(el) => (tabs.current[m] = el)}
              id={`bq-tab-${m}`}
              type="button"
              role="tab"
              aria-selected={mode === m}
              aria-controls="bq-panel"
              tabIndex={mode === m ? 0 : -1}
              onClick={() => pickMode(m)}
              onKeyDown={onTabKey}
              className={tab(mode === m)}
            >
              {m === 'quote' ? c.modeQuote : c.modeBook}
            </button>
          ))}
        </div>

        <div id="bq-panel" role="tabpanel" aria-labelledby={`bq-tab-${mode}`} className="space-y-6">
          <div>
            <h3 className={heading}>{num()}{q.service}</h3>
            <div className="mt-2 grid gap-4 md:grid-cols-2">
              <Field {...wrap('serviceId', q.service)}>
                <select {...control('serviceId', true)} onChange={pickService}>
                  <option value="">{q.servicePick}</option>
                  {t.services.items.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                  <option value={OTHER}>{b.serviceOther}</option>
                </select>
              </Field>
              {cfg && (
                <Field {...wrap('typeId', q.type)}>
                  <select {...control('typeId', true)}>
                    <option value="">{q.typePick}</option>
                    {cfg.types.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.label}
                      </option>
                    ))}
                  </select>
                </Field>
              )}
            </div>
          </div>

          <div>
            <h3 className={heading}>{num()}{q.yourCar}</h3>
            <div className="mt-2 grid gap-4 md:grid-cols-3">
              <Field {...wrap('make', q.make)}>
                <input type="text" {...control('make', true)} placeholder={q.makePh} />
              </Field>
              <Field {...wrap('model', q.model)}>
                <input type="text" {...control('model', true)} placeholder={q.modelPh} />
              </Field>
              <Field {...wrap('fuel', q.fuel)}>
                <select {...control('fuel', true)}>
                  <option value="">{q.fuelPick}</option>
                  {q.fuels.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </Field>
              {!booking && (
                <Field {...wrap('year', q.year)}>
                  <input type="text" inputMode="numeric" {...control('year')} placeholder={q.yearPh} />
                </Field>
              )}
              <Field {...wrap('km', q.km)}>
                <input type="text" inputMode="numeric" {...control('km')} placeholder={q.kmPh} />
              </Field>
            </div>
          </div>

          {type && cfg.fields.length > 0 && (
            <div>
              <h3 className={heading}>{num()}{q.extra}</h3>
              <div className="mt-2 grid gap-4 md:grid-cols-3">
                {cfg.fields.map((f) => (
                  <Field key={f.id} id={`bq-x-${f.id}`} label={f.label}>
                    {f.kind === 'select' ? (
                      <select {...control('')} id={`bq-x-${f.id}`} value={form.extra[f.id] ?? ''} onChange={setExtra(f.id)}>
                        <option value="">{q.select}</option>
                        {f.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input type="text" {...control('')} id={`bq-x-${f.id}`} value={form.extra[f.id] ?? ''} onChange={setExtra(f.id)} placeholder={f.ph} />
                    )}
                  </Field>
                ))}
              </div>
            </div>
          )}

          {booking && (
            <div>
              <h3 className={heading}>{num()}{c.slot}</h3>
              <div className="mt-2 grid gap-4 md:grid-cols-2">
                <Field {...wrap('date', b.date)}>
                  <input type="date" min={minDate} {...control('date', true)} />
                </Field>
                <Field {...wrap('window', b.window)}>
                  <select {...control('window', true)}>
                    <option value="">—</option>
                    {b.windows.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field {...wrap('name', b.name)}>
                  <input type="text" {...control('name', true)} autoComplete="name" />
                </Field>
                <Field {...wrap('phone', b.phone)}>
                  <input type="tel" inputMode="numeric" {...control('phone', true)} placeholder={b.phonePh} autoComplete="tel" />
                </Field>
              </div>
            </div>
          )}

          {!booking && (
            <Field {...wrap('note', q.note)}>
              <textarea rows={2} {...control('note')} placeholder={q.notePh} />
            </Field>
          )}

          {(type || isOther) && (
            <p className="rounded-lg bg-brand-50 p-3 text-sm text-brand-900" aria-live="polite">
              {price != null ? (
                <>
                  <strong>
                    {q.from} ₹{price.toLocaleString('en-IN')}
                  </strong>
                  . {q.priceNote}
                </>
              ) : (
                <strong>{q.askQuote}</strong>
              )}
            </p>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-wa px-6 py-3.5 text-base font-bold text-ink hover:bg-wa-dark"
            >
              <WhatsAppIcon /> {booking ? b.submit : q.submit}
            </button>
            <a href={telLink} className="inline-flex items-center justify-center gap-2 font-semibold text-brand-800 hover:underline">
              <PhoneIcon width={18} height={18} /> {b.callInstead}
            </a>
          </div>
          <p className="text-xs text-slate-500">{booking ? b.hint : c.quoteHint}</p>
        </div>
      </form>
    </Section>
  )
}
