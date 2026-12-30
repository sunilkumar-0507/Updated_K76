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

/* ---------- Splash: black ink is absorbed into the mark, then floods into the home page ---------- */
export function Splash() {
  const canvas = useRef(null)
  const [done, setDone] = useState(false)
  useEffect(() => {
    const root = document.documentElement
    if (!root.classList.contains('splash-on')) { setDone(true); return }
    let ink, gone = false, timer, watch
    const quit = () => { gone = true; clearTimeout(watch); ink?.stop(); removeEventListener('pointerdown', skip); removeEventListener('keydown', skip) }
    const open = () => {
      if (gone) return
      quit()
      try { sessionStorage.k76 = 1 } catch { /* storage blocked: it simply plays again next time */ }
      root.classList.add('splash-out'); root.classList.remove('splash-on')
      timer = setTimeout(() => { root.classList.remove('splash-out'); setDone(true) }, 700)
    }
    const skip = (e) => { if (e.type !== 'keydown' || ['Escape', 'Enter', ' ', 'Tab'].includes(e.key)) open() }
    import('../gl/ink.js').then(({ playInk }) => {
      if (gone) return
      ink = playInk(canvas.current, { half: () => Math.min(innerWidth * 0.34, 300), onBlack: open })
      watch = setTimeout(open, 7000) // a device too slow for the full film goes straight in
      addEventListener('pointerdown', skip); addEventListener('keydown', skip)
    }).catch(open)
    return () => { quit(); clearTimeout(timer); root.classList.remove('splash-out') }
  }, [])
  return done ? null : <div className="splash" aria-hidden="true"><canvas ref={canvas} /></div>
}

/* ---------- Blades: the section above ends in the same blades as the hero mark, sliding out as you scroll ---------- */
const W = 2400, PITCH = 30, GAP = 1.5, CUT = 9
const wave = (x, seed, move) => 0.5 + 0.32 * Math.sin(x * 0.0052 + seed * 1.7 - move) + 0.18 * Math.sin(x * 0.0117 + seed * 0.9 + move * 0.6)
function blades(seed, open, move, H) {
  let p = ''
  for (let x = 0; x < W; x += PITCH) {
    const y = 6 + (H - CUT - 8) * open * wave(x, seed, move) // the slanted foot is the cut of the logo
    p += `M${x} 0H${x + PITCH - GAP}V${y.toFixed(1)}L${x} ${(y + CUT).toFixed(1)}Z`
  }
  return p
}

export function Blades({ seed = 1, color = '#000', height = 120, live = true }) {
  const svg = useRef(null)
  useEffect(() => {
    if (!live || reduced()) return
    const el = svg.current, path = el.firstElementChild
    let raf = 0, cur = 0, last = 0
    const tick = (now) => {
      raf = requestAnimationFrame(tick)
      const goal = Math.min(1, Math.max(0, 1.1 - el.getBoundingClientRect().top / innerHeight))
      cur += (goal - cur) * (1 - Math.exp(-Math.min(0.1, (now - last) / 1000) * 5)); last = now
      path.setAttribute('d', blades(seed, cur, cur * 2.4 + now * 0.00035, height))
    }
    const io = new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting) { last = performance.now(); raf = requestAnimationFrame(tick) } })
    io.observe(el)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [seed, height, live])
  return (
    <svg ref={svg} className="blades" viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="xMidYMin slice" style={{ height }} aria-hidden="true">
      <path d={blades(seed, 1, 2.4, height)} fill={color} />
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
    // the video waits for the ink splash, so the two never compete for the graphics card
    const busy = () => document.documentElement.classList.contains('splash-on')
    const sync = () => { if (seen && !document.hidden && !busy()) v.play().catch(() => {}); else v.pause() }
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || !seen) return
      goal[0] = e.clientX / innerWidth * 2 - 1; goal[1] = e.clientY / innerHeight * 2 - 1
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick) }
    }, { signal: off.signal, passive: true })
    document.addEventListener('visibilitychange', sync, { signal: off.signal })
    if (busy()) { const mo = new MutationObserver(() => { if (!busy()) { mo.disconnect(); sync() } }); mo.observe(document.documentElement, { attributeFilter: ['class'] }); off.signal.addEventListener('abort', () => mo.disconnect()) }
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

/* ---------- Enquiry form: writes an email to K76 in the visitor's own mail app ---------- */
export function EmailForm({ heading, fields, submit, email }) {
  const [gmail, setGmail] = useState('')
  const onSubmit = (e) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const val = (n) => (data.get(n) || '').trim()
    const subject = encodeURIComponent(`${heading}: ${val('service') || val('role')} - ${val('name')}`)
    const body = encodeURIComponent(fields.map((f) => [f.label, val(f.name)]).filter((r) => r[1]).map(([l, v]) => `${l}: ${v}`).join('\r\n\r\n'))
    setGmail(`https://mail.google.com/mail/?view=cm&fs=1&to=${email}&su=${subject}&body=${body}`)
    window.location.href = `mailto:${email}?subject=${subject}&body=${body}`
  }
  return (
    <form className="form glass" onSubmit={onSubmit}>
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
        <p>This opens your email app with your details filled in. Press send there to reach us.</p>
      </div>
      <p className="wide form-status" role="status">
        {gmail && <>Your email to {email} is ready. Press send in your email app. If it did not open, <a href={gmail} target="_blank" rel="noopener noreferrer">send it with Gmail</a>.</>}
      </p>
    </form>
  )
}
