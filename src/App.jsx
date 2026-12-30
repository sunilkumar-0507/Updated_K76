import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation, useNavigationType } from 'react-router-dom'
import { NAV, SERVICES, SITE } from './data/site.js'
import { seoFor } from './data/seo.js'
import { Button, Blades, Logo, Splash, reduced } from './components/ui.jsx'
import * as P from './pages/pages.jsx'

function Header({ path }) {
  const [open, setOpen] = useState(false)
  const btn = useRef(null)
  useEffect(() => setOpen(false), [path])
  useEffect(() => {
    document.documentElement.classList.toggle('menu-open', open)
    if (!open) return
    const key = (e) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus() } }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [open])
  return (
    <header className={`site-header${open ? ' open' : ''}`}>
      <div className="wrap bar">
        <Link to="/" className="home-link" aria-label="K76 Business Solutions, home" onClick={() => setOpen(false)}><Logo className="logo" /></Link>
        <nav id="menu" aria-label="Main">
          {NAV.map(([n, to]) => <NavLink key={to} to={to} onClick={() => setOpen(false)}>{n}</NavLink>)}
          <div className="menu-extra">
            <Button to="/contact" onClick={() => setOpen(false)}>Free consultation</Button>
            <Button href={SITE.phoneHref} ghost>Call {SITE.phone}</Button>
          </div>
        </nav>
        <Button to="/contact">Free consultation</Button>
        <button ref={btn} className="burger" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'}</button>
      </div>
    </header>
  )
}

const Footer = () => (
  <footer className="dark site-footer">
    <div className="wrap foot-grid">
      <div><h2>Services</h2><ul>{SERVICES.map((s) => <li key={s.slug}><Link to={`/services/${s.slug}`}>{s.name}</Link></li>)}</ul></div>
      <div><h2>Company</h2><ul>{NAV.slice(1).map(([n, to]) => <li key={to}><Link to={to}>{n}</Link></li>)}</ul></div>
      <div><h2>Contact</h2><ul><li><a href={SITE.phoneHref}>{SITE.phone}</a></li><li><a href={`mailto:${SITE.email}`}>{SITE.email}</a></li>{SITE.social.map(([n, u]) => <li key={n}><a href={u} target="_blank" rel="noopener noreferrer">{n}</a></li>)}</ul></div>
      <div><h2>Office</h2><address>{SITE.address.street}, {SITE.address.locality}, {SITE.address.region} {SITE.address.zip}</address></div>
    </div>
    <div className="wrap foot-mark"><Logo title="K76 Business Solutions" /></div>
    <p className="wrap legal">© 2026 K76 Business Solutions. All rights reserved.</p>
  </footer>
)

function useHead(path) {
  useEffect(() => {
    const s = seoFor(path)
    const set = (sel, attr, v) => document.head.querySelector(sel)?.setAttribute(attr, v)
    document.title = s.title
    set('meta[name=description]', 'content', s.desc)
    set('meta[property="og:title"]', 'content', s.title)
    set('meta[property="og:description"]', 'content', s.desc)
    set('meta[name=robots]', 'content', s.noindex ? 'noindex' : 'index, follow, max-image-preview:large')
    if (s.canonical) { set('link[rel=canonical]', 'href', s.canonical); set('meta[property="og:url"]', 'content', s.canonical) }
  }, [path])
}

function useReveal(path) {
  useEffect(() => {
    const els = [...document.querySelectorAll('[data-reveal]')]
    if (reduced()) { els.forEach((e) => e.classList.add('in')); return }
    const io = new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { rootMargin: '0px 0px -8% 0px' })
    const add = () => document.querySelectorAll('[data-reveal]:not(.in)').forEach((e) => io.observe(e))
    add()
    const mo = new MutationObserver(add)
    mo.observe(document.getElementById('main'), { childList: true, subtree: true })
    return () => { io.disconnect(); mo.disconnect() }
  }, [path])
}

const norm = (p) => (p.length > 1 ? p.replace(/\/+$/, '') : p)
const scrolls = new Map()

export default function App() {
  const location = useLocation()
  const nav = useNavigationType()
  const [shown, setShown] = useState(location)
  const [phase, setPhase] = useState('idle')
  const main = useRef(null)
  const first = useRef(true)
  const path = norm(shown.pathname)
  useHead(path)
  useReveal(path)

  useEffect(() => { history.scrollRestoration = 'manual' }, [])
  // On navigation: blades drop from the header, the page swaps behind them, and they slide away.
  useEffect(() => {
    if (location === shown) return
    if (norm(location.pathname) === path) {
      setShown(location)
      if (!location.hash) scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' })
      return
    }
    scrolls.set(shown.key, scrollY)
    const swap = () => {
      setShown(location)
      requestAnimationFrame(() => {
        scrollTo({ top: nav === 'POP' ? scrolls.get(location.key) || 0 : 0, behavior: 'instant' })
        main.current?.focus({ preventScroll: true })
      })
    }
    if (reduced()) { swap(); return }
    setPhase('cover')
    const a = setTimeout(() => { swap(); setPhase('leave') }, 640)
    return () => clearTimeout(a)
  }, [location]) // eslint-disable-line
  useEffect(() => {
    if (first.current) { first.current = false; return }
    if (phase !== 'leave') return
    const b = setTimeout(() => setPhase('idle'), 1000)
    return () => clearTimeout(b)
  }, [phase])

  return (
    <>
      <Splash />
      <a className="skip" href="#main">Skip to content</a>
      <Header path={path} />
      <main id="main" ref={main} tabIndex={-1}>
        <Routes location={shown}>
          <Route path="/" element={<P.Home />} />
          <Route path="/about" element={<P.About />} />
          <Route path="/services" element={<P.Services />} />
          <Route path="/services/:slug" element={<P.Service key={path} />} />
          <Route path="/blog" element={<P.Blog />} />
          <Route path="/blog/:slug" element={<P.Post key={path} />} />
          <Route path="/careers" element={<P.Careers />} />
          <Route path="/contact" element={<P.Contact />} />
          <Route path="*" element={<P.NotFound />} />
        </Routes>
      </main>
      <Footer />
      <div className={`curtain ${phase}`} aria-hidden="true"><div /><Blades seed={2} live={false} /></div>
    </>
  )
}
