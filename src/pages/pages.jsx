import { useEffect, useState } from 'react'
import { Link, useParams, useLocation } from 'react-router-dom'
import { FOUNDER, SITE, SERVICES, PROCESS, VALUES, QUOTES, INDUSTRIES, ROLES, BENEFITS } from '../data/site.js'
import { POSTS, readTime } from '../data/posts.js'
import { Arrow, Button, CTA, Blades, Faqs, PageHero, Monolith, EmailForm } from '../components/ui.jsx'

const ServiceRows = ({ skip }) => (
  <ul className="rows">
    {SERVICES.filter((s) => s.slug !== skip).map((s) => (
      <li key={s.slug}><Link to={`/services/${s.slug}`}><h3>{s.name}</h3><p>{s.short}</p><Arrow /></Link></li>
    ))}
  </ul>
)
const Pairs = ({ items, ordered }) => {
  const T = ordered ? 'ol' : 'ul'
  return <T className={`pairs${ordered ? ' steps' : ''}`}>{items.map(([h, p]) => <li key={h} className={ordered ? 'glass' : undefined} data-reveal><h3>{h}</h3><p>{p}</p></li>)}</T>
}

export function Home() {
  return (
    <>
      <section className="dark hero">
        <Monolith />
        <div className="wrap hero-copy">
          <h1><span>Build smarter. </span><span>Market better. </span><span>Grow faster.</span></h1>
          <p className="lede">K76 is one team for digital marketing, software, branding and AI automation. We help businesses across India grow.</p>
          <div className="actions"><Button to="/contact">Get a free consultation</Button><Button to="/services" ghost>See our services</Button></div>
        </div>
      </section>

      <section className="light has-blades">
        <Blades seed={3} />
        <div className="wrap section">
          <div className="head" data-reveal><h2>Everything growth needs, bonded into one team.</h2><p>Hire us for a single service or hand over the whole system. Either way, one team is accountable for the result.</p></div>
          <ServiceRows />
        </div>
      </section>

      <section className="light wrap statement" data-reveal>
        <p>Since 2021 we have delivered <b>100+ projects</b> for <b>50+ clients</b>, with <b>95% client satisfaction</b>.</p>
        <Link className="link" to="/about">Read our story <Arrow /></Link>
      </section>

      <section className="dark glow has-blades">
        <Blades seed={8} color="#fff" />
        <div className="wrap section">
          <div className="head" data-reveal><h2>How a project runs.</h2><p>Four stages, one point of contact and no surprises on the invoice.</p></div>
          <Pairs items={PROCESS} ordered />
        </div>
        <div className="wrap section quotes">
          <h2 data-reveal>What clients say.</h2>
          <div className="quote-grid">
            {QUOTES.map(([q, n, r]) => <figure key={n} className="glass" data-reveal><blockquote>“{q}”</blockquote><figcaption><b>{n}</b> {r}</figcaption></figure>)}
          </div>
        </div>
      </section>

      <section className="light mist glow has-blades">
        <Blades seed={12} />
        <div className="wrap section">
          <div className="head" data-reveal><h2>Advice you can use this week.</h2><p>Short, practical guides from the people who do the work.</p></div>
          <PostList posts={POSTS.slice(0, 3)} />
          <Link className="link" to="/blog">All articles <Arrow /></Link>
        </div>
      </section>
      <CTA />
    </>
  )
}

export function About() {
  return (
    <>
      <PageHero title="One partner, instead of four vendors." intro="K76 Business Solutions brings marketing, software, branding and AI together, so growing a business stops being an exercise in chasing suppliers." />
      <section className="dark wrap section split">
        <h2 data-reveal>How K76 began</h2>
        <div className="prose" data-reveal>
          <p>We started in 2021 as a three-person studio with a simple frustration. The businesses we met had an agency for marketing, a freelancer for the website, a designer for the brand and “someone” for automation. Nothing connected, and when something went wrong nobody owned it.</p>
          <p>So we built the partner we wished existed. Today we deliver websites, CRMs, brand identities, advertising campaigns and AI automations for founders and growing companies across India.</p>
        </div>
      </section>
      <section className="dark wrap section founder" aria-labelledby="founder">
        <img src="/img/founder.webp" srcSet="/img/founder-sm.webp 560w, /img/founder.webp 886w" sizes="(max-width: 760px) 86vw, 36vw" width="886" height="1108" loading="lazy" alt={`${FOUNDER.name}, ${FOUNDER.role} of K76 Business Solutions`} data-reveal />
        <div data-reveal>
          <h2 id="founder">{FOUNDER.name}</h2>
          <p className="founder-role">{FOUNDER.role}</p>
          <div className="prose">{FOUNDER.bio.map((p) => <p key={p}>{p}</p>)}</div>
          <blockquote>“{FOUNDER.quote}”</blockquote>
          <a className="link" href={FOUNDER.linkedin} target="_blank" rel="noopener noreferrer">Connect on LinkedIn <Arrow /></a>
        </div>
      </section>
      <section className="light has-blades">
        <Blades seed={5} />
        <div className="wrap section">
          <div className="head" data-reveal><h2>What we hold ourselves to.</h2></div>
          <Pairs items={VALUES} />
        </div>
        <div className="wrap section split">
          <h2 data-reveal>Mission and vision</h2>
          <div className="prose" data-reveal>
            <p><b>Our mission</b> is to help 1,000 businesses scale by 2030, using systems whose results can be measured and keep building.</p>
            <p><b>Our vision</b> is to be India’s most trusted partner for marketing, software and AI together.</p>
            <p><b>Our promise</b> is senior people, transparent reporting and work we are happy to put our name on.</p>
          </div>
        </div>
      </section>
      <section className="dark glow has-blades">
        <Blades seed={9} color="#fff" />
        <div className="wrap section split">
          <h2 data-reveal>Milestones</h2>
          <dl className="timeline" data-reveal>
            <div><dt>2021</dt><dd><b>K76 is founded</b>A small marketing studio with three founding clients.</dd></div>
            <div><dt>2022</dt><dd><b>Engineering joins</b>We launch our software practice: websites, CRMs and dashboards.</dd></div>
            <div><dt>2024</dt><dd><b>AI solutions</b>Our AI lab begins building automations, chatbots and agents.</dd></div>
            <div><dt>Today</dt><dd><b>One connected team</b>100+ projects delivered for 50+ clients.</dd></div>
          </dl>
        </div>
      </section>
      <CTA title="Let’s see if we are a good fit." />
    </>
  )
}

export function Services() {
  return (
    <>
      <PageHero title="Marketing, software, branding and AI services." intro="From a first ad campaign to a custom ERP, the work is planned together and delivered by one team." />
      <section className="light has-blades"><Blades seed={6} />
        <div className="wrap section"><h2 className="vh">Our services</h2><ServiceRows /></div>
      </section>
      <section className="dark glow has-blades">
        <Blades seed={14} color="#fff" />
        <div className="wrap section"><div className="head" data-reveal><h2>The same four stages, every time.</h2></div><Pairs items={PROCESS} ordered /></div>
        <div className="wrap section split">
          <h2 data-reveal>Industries we serve</h2>
          <ul className="industries" data-reveal>{INDUSTRIES.map((i) => <li key={i}>{i}</li>)}</ul>
        </div>
      </section>
      <CTA />
    </>
  )
}

export function Service() {
  const s = SERVICES.find((x) => x.slug === useParams().slug)
  if (!s) return <NotFound />
  return (
    <>
      <PageHero title={s.h1} intro={s.intro} crumbs={[['Services', '/services'], [s.name, `/services/${s.slug}`]]}>
        <div className="actions"><Button to={`/contact?service=${s.slug}`}>Discuss your project</Button></div>
      </PageHero>
      <section className="light has-blades">
        <Blades seed={SERVICES.indexOf(s) + 20} />
        <div className="wrap section"><div className="head" data-reveal><h2>What is included</h2></div><Pairs items={s.items} /></div>
        {s.body.map(([h, p]) => <div className="wrap section split tight" key={h} data-reveal><h2>{h}</h2><p className="prose">{p}</p></div>)}
      </section>
      <section className="dark glow has-blades">
        <Blades seed={SERVICES.indexOf(s) + 30} color="#fff" />
        <div className="wrap section split"><h2 data-reveal>Common questions</h2><Faqs items={s.faqs} /></div>
      </section>
      <section className="light mist glow has-blades">
        <Blades seed={SERVICES.indexOf(s) + 40} />
        <div className="wrap section"><div className="head" data-reveal><h2>Works well with</h2></div><ServiceRows skip={s.slug} /></div>
      </section>
      <CTA to={`/contact?service=${s.slug}`} />
    </>
  )
}

const PostList = ({ posts }) => (
  <ul className="posts">
    {posts.map((p) => <li key={p.slug} data-reveal><Link className="glass" to={`/blog/${p.slug}`}><span>{p.topic}, {readTime(p)} min read</span><h3>{p.title}</h3><p>{p.desc}</p></Link></li>)}
  </ul>
)

export function Blog() {
  const topics = ['All', ...new Set(POSTS.map((p) => p.topic))]
  const [topic, setTopic] = useState('All')
  return (
    <>
      <PageHero title="Practical advice for growing businesses." intro="Guides on marketing, software, branding and AI, written by the people at K76 who do this work every day." />
      <section className="light has-blades"><Blades seed={7} />
        <div className="wrap section">
          <h2 className="vh">Articles</h2>
          <div className="filters" role="group" aria-label="Filter by topic">{topics.map((t) => <button key={t} aria-pressed={t === topic} onClick={() => setTopic(t)}>{t}</button>)}</div>
          <PostList key={topic} posts={POSTS.filter((p) => topic === 'All' || p.topic === topic)} />
        </div>
      </section>
      <CTA />
    </>
  )
}

export function Post() {
  const p = POSTS.find((x) => x.slug === useParams().slug)
  if (!p) return <NotFound />
  const service = SERVICES.find((s) => s.slug === p.service)
  const date = new Date(`${p.date}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  return (
    <>
      <article>
        <header className="dark page-hero post-hero wrap">
          <nav className="crumbs" aria-label="Breadcrumb"><Link to="/blog">Blog</Link></nav>
          <h1>{p.title}</h1>
          <p className="meta">By the K76 team. <time dateTime={p.date}>{date}</time>. {readTime(p)} min read.</p>
        </header>
        <div className="light has-blades"><Blades seed={POSTS.indexOf(p) + 50} />
          <div className="wrap section article">
            {p.body.map(([t, c], i) => t === 'h' ? <h2 key={i}>{c}</h2> : t === 'l' ? <ul key={i}>{c.map((x) => <li key={x}>{x}</li>)}</ul> : <p key={i}>{c}</p>)}
            <p className="article-end">Need a hand with this? See our <Link to={`/services/${service.slug}`}>{service.name} services</Link>, or <Link to="/contact">book a free consultation</Link>.</p>
          </div>
          <div className="wrap section"><h2>Read next</h2><PostList posts={[...POSTS.filter((x) => x !== p && x.topic === p.topic), ...POSTS.filter((x) => x !== p && x.topic !== p.topic)].slice(0, 3)} /></div>
        </div>
      </article>
      <CTA />
    </>
  )
}

const PERSON = [
  { name: 'name', label: 'Full name', required: true, autoComplete: 'name' },
  { name: 'phone', label: 'Phone', type: 'tel', required: true, autoComplete: 'tel', inputMode: 'tel' },
  { name: 'email', label: 'Email', type: 'email', required: true, autoComplete: 'email' },
]

export function Careers() {
  const [role, setRole] = useState('')
  return (
    <>
      <PageHero title="Do work you would sign your name to." intro="We are a small, senior team that values craft, ownership and long careers. If that sounds like you, we would like to talk." />
      <section className="light has-blades"><Blades seed={16} />
        <div className="wrap section">
          <div className="head" data-reveal><h2>Open roles</h2></div>
          <ul className="rows roles">{ROLES.map(([t, l, k]) => <li key={t}><a href="#apply" onClick={() => setRole(t)}><h3>{t}</h3><p>{l}. {k}.</p><Arrow /></a></li>)}</ul>
        </div>
        <div className="wrap section"><div className="head" data-reveal><h2>What you can expect from us</h2></div><Pairs items={BENEFITS} /></div>
      </section>
      <section className="dark glow has-blades" id="apply">
        <Blades seed={18} color="#fff" />
        <div className="wrap section split">
          <div><h2>Apply</h2><p className="muted">Tell us about yourself and the role you want. We read every application.</p></div>
          <EmailForm heading="Job application" email={SITE.email} submit="Send application"
            fields={[...PERSON, { name: 'role', label: 'Role', required: true, options: ROLES.map((r) => r[0]), defaultValue: role }, { name: 'link', label: 'Portfolio, LinkedIn or CV link', type: 'url', wide: true, placeholder: 'https://' }, { name: 'message', label: 'Why this role?', area: true, required: true }]} />
        </div>
      </section>
    </>
  )
}

export function Contact() {
  const { search } = useLocation()
  const [service, setService] = useState('')
  useEffect(() => { setService(SERVICES.find((s) => s.slug === new URLSearchParams(search).get('service'))?.name || '') }, [search])
  return (
    <>
      <section className="dark glow page-hero wrap contact">
        <div>
          <h1>Let’s talk about your business.</h1>
          <p className="lede">Tell us what you are working on. We reply within one business day, and the first 30-minute consultation is free.</p>
          <dl className="contact-list">
            <div><dt>Phone</dt><dd><a href={SITE.phoneHref}>{SITE.phone}</a></dd></div>
            <div><dt>Email</dt><dd><a href={`mailto:${SITE.email}`}>{SITE.email}</a></dd></div>
            <div><dt>Hours</dt><dd>{SITE.hours}</dd></div>
          </dl>
        </div>
        <EmailForm heading="New project enquiry" email={SITE.email} submit="Send enquiry"
          fields={[...PERSON, { name: 'business', label: 'Business name', autoComplete: 'organization' }, { name: 'service', label: 'Service', wide: true, required: true, options: [...SERVICES.map((s) => s.name), 'Not sure yet'], defaultValue: service }, { name: 'message', label: 'Your project, goals and timeline', area: true, required: true }]} />
      </section>
      <section className="light mist glow has-blades"><Blades seed={22} />
        <div className="wrap section split">
          <div><h2>Our office</h2>
            <address className="office">{SITE.address.street}, {SITE.address.locality}, {SITE.address.region} {SITE.address.zip}</address>
          </div>
          <iframe className="map" title="Map of the K76 office" loading="lazy" referrerPolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=Industrial+Estate,+Perungudi,+Chennai,+Tamil+Nadu+600096&output=embed" />
        </div>
      </section>
    </>
  )
}

export function NotFound() {
  return (
    <section className="dark page-hero wrap notfound">
      <h1>This page has been swallowed.</h1>
      <p className="lede">The page you were looking for does not exist or has moved.</p>
      <div className="actions"><Button to="/">Go to the home page</Button><Button to="/services" ghost>See our services</Button></div>
    </section>
  )
}
