import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { LOGO_PATH, LOGO_VIEWBOX } from '../logo-path.js'

export const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

export const Logo = ({ className, title = 'K76' }) => (
  <svg className={className} viewBox={LOGO_VIEWBOX} role="img" aria-label={title}><path d={LOGO_PATH} fill="currentColor" fillRule="evenodd" /></svg>
)

export const Arrow = () => (
  <svg className="arrow" viewBox="0 0 28 14" aria-hidden="true"><path d="M0 7h25M18.5 1l6.5 6-6.5 6" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
)

export const Button = ({ to, href, children, ghost, ...rest }) => {
  const cls = `btn${ghost ? ' btn-ghost' : ''}`
  const inner = <span>{children}</span>
  if (to) return <Link className={cls} to={to} {...rest}>{inner}</Link>
  if (href) return <a className={cls} href={href} {...rest}>{inner}</a>
  return <button className={cls} {...rest}>{inner}</button>
}

/* ---------- Drip: a liquid edge that hangs from the section above and stretches with scroll ---------- */
const W = 2400
function makeDrips(seed) {
  let s = seed * 7919 + 17
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
  const out = []
  for (let x = 20; x < W; x += 34 + r() * 120) { const len = 12 + r() ** 2 * 128; out.push({ x, len, w: 7 + r() * 5 + len * 0.05, lag: r() }) }
  return out
}
function edge(drips, k, H) {
  const y = (x) => {
    let v = 5 + 3 * Math.sin(x * 0.011) + 2 * Math.sin(x * 0.027)
    for (const d of drips) {
      const t = (x - d.x) / d.w
      if (t > -4 && t < 4) v += d.len * k(d) * (0.74 * Math.exp(-(Math.abs(t) ** 3.4)) + 0.26 * Math.exp(-t * t * 0.42))
    }
    return Math.min(v, H - 1)
  }
  let p = 'M0 0'
  for (let x = 0; x <= W; x += 4) p += `L${x} ${y(x).toFixed(1)}`
  return `${p}L${W} 0Z`
}
const shine = (drips, k) => drips.filter((d) => d.len > 46).map((d) => {
  const l = d.len * k(d), x = d.x - d.w * 0.38
  return `M${x.toFixed(1)} ${(l * 0.55 + 6).toFixed(1)}L${x.toFixed(1)} ${(l * 0.88 + 5).toFixed(1)}`
}).join('')

export function Drip({ seed = 1, color = '#000', gloss = '#fff', height = 160, live = true }) {
  const drips = useState(() => makeDrips(seed))[0]
  const svg = useRef(null)
  const full = () => 1
  useEffect(() => {
    if (!live || reduced()) return
    const el = svg.current, [body, hi] = el.querySelectorAll('path')
    let raf = 0, cur = 0.2, vel = 0, t0 = performance.now()
    const tick = (now) => {
      raf = requestAnimationFrame(tick)
      const top = el.getBoundingClientRect().top
      const goal = Math.min(1, Math.max(0.12, 1.12 - top / innerHeight))
      vel = (vel + (goal - cur) * 0.03) * 0.86
      cur += vel
      const t = (now - t0) / 1000
      const k = (d) => Math.max(0.05, cur * (0.55 + 0.45 * Math.min(1, cur + d.lag * 0.4)) + Math.sin(t * (0.5 + d.lag) + d.lag * 20) * 0.045)
      body.setAttribute('d', edge(drips, k, height))
      hi.setAttribute('d', shine(drips, k))
    }
    const io = new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); raf = 0; if (e.isIntersecting) raf = requestAnimationFrame(tick) })
    io.observe(el)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [drips, height, live])
  return (
    <svg ref={svg} className="drip" viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="xMidYMin slice" style={{ height }} aria-hidden="true">
      <path d={edge(drips, full, height)} fill={color} />
      <path d={shine(drips, full)} stroke={gloss} strokeWidth="2.5" strokeLinecap="round" opacity=".55" fill="none" />
    </svg>
  )
}

/* ---------- Monolith: the K76 mark as a kinetic sculpture, path traced in Blender (scripts/blender/monolith.py) ---------- */
export function Monolith() {
  const box = useRef(null), video = useRef(null)
  useEffect(() => {
    if (reduced() || navigator.connection?.saveData) return // the poster is the finished mark
    const el = box.current, v = video.current, off = new AbortController()
    let seen = false, raf = 0, last = 0
    const at = [0, 0], goal = [0, 0]
    // the sculpture leans a little towards the pointer
    const tick = (now) => {
      const k = 1 - Math.exp(-Math.min(0.1, (now - last) / 1000) * 3); last = now
      for (const i of [0, 1]) at[i] += (goal[i] - at[i]) * k
      v.style.transform = `perspective(1400px) rotateY(${(at[0] * 3.5).toFixed(3)}deg) rotateX(${(-at[1] * 2.5).toFixed(3)}deg) translate3d(${(at[0] * 12).toFixed(2)}px, ${(at[1] * 8).toFixed(2)}px, 0)`
      raf = Math.hypot(goal[0] - at[0], goal[1] - at[1]) > 0.002 ? requestAnimationFrame(tick) : 0
    }
    const sync = () => { if (seen && !document.hidden) v.play().catch(() => {}); else v.pause() }
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || !seen) return
      goal[0] = e.clientX / innerWidth * 2 - 1; goal[1] = e.clientY / innerHeight * 2 - 1
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick) }
    }, { signal: off.signal, passive: true })
    document.addEventListener('visibilitychange', sync, { signal: off.signal })
    v.muted = true // React does not write the attribute, and autoplay rules need it
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync() })
    io.observe(el)
    return () => { off.abort(); io.disconnect(); cancelAnimationFrame(raf); v.pause() }
  }, [])
  return (
    <div ref={box} className="monolith" aria-hidden="true">
      <video ref={video} poster="/hero/k76.webp" width="1200" height="1000" muted loop playsInline preload="none" disablePictureInPicture tabIndex={-1}>
        <source src="/hero/k76-av1.mp4" type='video/mp4; codecs="av01.0.08M.10"' />
        <source src="/hero/k76.mp4" type="video/mp4" />
      </video>
    </div>
  )
}

export function PageHero({ title, intro, children, crumbs }) {
  return (
    <section className="dark page-hero wrap">
      {crumbs && <nav className="crumbs" aria-label="Breadcrumb">{crumbs.map(([n, to]) => <Link key={to} to={to}>{n}</Link>)}</nav>}
      <h1>{title}</h1>
      {intro && <p className="lede">{intro}</p>}
      {children}
    </section>
  )
}

export function CTA({ title = 'Tell us where you want to be in 12 months.', text = 'Book a free 30-minute consultation. We will look at your current marketing and systems, and show you what to fix first.', to = '/contact' }) {
  return (
    <section className="dark cta wrap" data-reveal>
      <h2>{title}</h2>
      <div><p>{text}</p><Button to={to}>Book a free consultation</Button></div>
    </section>
  )
}

export const Faqs = ({ items }) => (
  <div className="faqs">{items.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
)

/* ---------- WhatsApp enquiry form ---------- */
export function WhatsAppForm({ heading, source, fields, submit, whatsapp, email }) {
  const [link, setLink] = useState('')
  const [text, setText] = useState('')
  const onSubmit = (e) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const body = [`*${heading}*`, ...fields.map((f) => [f.label, (data.get(f.name) || '').trim()]).filter((r) => r[1]).map(([l, v]) => `${l}: ${v}`), `Sent from ${source}`].join('\n\n')
    const url = `https://wa.me/${whatsapp}?text=${encodeURIComponent(body)}`
    setText(body); setLink(url)
    window.open(url, '_blank', 'noopener')
  }
  return (
    <form className="form" onSubmit={onSubmit}>
      {fields.map(({ name, label, options, area, wide, ...f }) => (
        <label key={name} className={wide || area ? 'wide' : ''}>
          <span>{label}{!f.required && <small> (optional)</small>}</span>
          {options ? (
            <select name={name} defaultValue={f.defaultValue || ''} key={f.defaultValue} required={f.required}>
              <option value="" disabled>Choose one</option>
              {options.map((o) => <option key={o}>{o}</option>)}
            </select>
          ) : area ? <textarea name={name} rows="5" {...f} /> : <input name={name} {...f} />}
        </label>
      ))}
      <div className="wide form-end">
        <Button type="submit">{submit}</Button>
        <p>This opens WhatsApp with your details filled in. Press send there to reach us.</p>
      </div>
      <p className="wide form-status" role="status">
        {link && <>Your message is ready in WhatsApp. If it did not open, <a href={link} target="_blank" rel="noopener noreferrer">open it here</a> or <a href={`mailto:${email}?subject=${encodeURIComponent(heading)}&body=${encodeURIComponent(text)}`}>send it by email</a>.</>}
      </p>
    </form>
  )
}
