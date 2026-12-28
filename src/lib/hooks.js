import { useEffect, useRef, useState } from 'react'
import { business } from '../content'

const OPEN_HOUR = 10
const CLOSE_HOUR = 20

// Current weekday and hour in India, whatever the visitor's device timezone is.
function indiaNow() {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    hour: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(new Date())
  const get = (type) => parts.find((p) => p.type === type)?.value
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'))
  return { day, hour: Number(get('hour')) }
}

// Current { day, hour } in India, re-checked every minute. Null in the pre-rendered HTML and on
// first render, because the build cannot know when the page will be opened.
export function useIndiaNow() {
  const [now, setNow] = useState(null)
  useEffect(() => {
    const tick = () => setNow(indiaNow())
    tick()
    const id = setInterval(tick, 60_000)
    return () => clearInterval(id)
  }, [])
  return now
}

// Live status for the hero, e.g. { open: true, head: 'Open now', tail: 'closes at 8 PM' }.
// Skips the weekly closed day (business.closedDay) ; null until the time is known.
export function useShopStatus(t) {
  const now = useIndiaNow()
  if (!now) return null

  const s = t.status
  const openDay = (d) => d !== business.closedDay
  if (openDay(now.day) && now.hour >= OPEN_HOUR && now.hour < CLOSE_HOUR) {
    return { open: true, head: s.openNow, tail: s.closesAt }
  }
  if (openDay(now.day) && now.hour < OPEN_HOUR) {
    return { open: false, head: s.closedNow, tail: s.opensToday }
  }
  let next = (now.day + 1) % 7
  while (!openDay(next)) next = (next + 1) % 7
  const tail = next === (now.day + 1) % 7 ? s.opensTomorrow : s.opensOn.replace('{day}', t.visit.days[next])
  return { open: false, head: s.closedNow, tail }
}

// Scroll-in animation. Everything is visible by default, so the text still shows if this script
// never loads. Once running, it hides only what is still below the screen ('is-out') and
// animates it in when scrolled to ('is-in').
export function useReveal() {
  const ref = useRef(null)
  const [state, setState] = useState('')
  useEffect(() => {
    const el = ref.current
    if (!el || !('IntersectionObserver' in window)) return
    if (el.getBoundingClientRect().top < window.innerHeight) return // already seen: leave it alone
    setState('is-out')
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setState('is-in')
          io.disconnect()
        }
      },
      { rootMargin: '0px 0px -15% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return [ref, state]
}

// Cards marked `.spot` get a soft light that follows the pointer (CSS reads --mx / --my).
export function useSpotlight() {
  useEffect(() => {
    if (!window.matchMedia('(hover: hover)').matches) return
    const move = (e) => {
      const el = e.target.closest?.('.spot')
      if (!el) return
      const r = el.getBoundingClientRect()
      el.style.setProperty('--mx', `${e.clientX - r.left}px`)
      el.style.setProperty('--my', `${e.clientY - r.top}px`)
    }
    document.addEventListener('pointermove', move, { passive: true })
    return () => document.removeEventListener('pointermove', move)
  }, [])
}

// Thin marigold line across the very top that fills as the page is scrolled.
export function useScrollProgress(ref) {
  useEffect(() => {
    let raf = 0
    const update = () => {
      raf = 0
      const max = document.documentElement.scrollHeight - window.innerHeight
      const p = max > 0 ? Math.min(1, window.scrollY / max) : 0
      if (ref.current) ref.current.style.transform = `scaleX(${p})`
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [ref])
}
