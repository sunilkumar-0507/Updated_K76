import { SITE, SERVICES, FOUNDER } from './site.js'
import { POSTS } from './posts.js'

const abs = (p) => SITE.url + p
const ORG = {
  '@type': 'ProfessionalService', '@id': abs('/#organization'), name: SITE.name, alternateName: 'K76', url: abs('/'),
  logo: abs('/icon-512.png'), image: abs('/og.jpg'), telephone: SITE.phone.replace(/ /g, ''), email: SITE.email, foundingDate: '2021',
  founder: { '@type': 'Person', name: FOUNDER.name, jobTitle: FOUNDER.role, image: abs('/img/founder.webp'), sameAs: [FOUNDER.linkedin] },
  description: 'Digital marketing, software development, branding, AI automation and consulting for growing businesses in India.',
  areaServed: { '@type': 'Country', name: 'India' },
  address: { '@type': 'PostalAddress', streetAddress: SITE.address.street, addressLocality: SITE.address.locality, addressRegion: SITE.address.region, postalCode: SITE.address.zip, addressCountry: 'IN' },
  openingHoursSpecification: { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], opens: '10:00', closes: '22:00' },
  sameAs: SITE.social.map((s) => s[1]),
}
const crumbs = (...c) => ({ '@type': 'BreadcrumbList', itemListElement: [['Home', '/'], ...c].map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(p) })) })
const org = { '@id': ORG['@id'] }

const pages = {
  '/': { title: 'K76 | Digital Marketing, Software & AI Company in India', desc: 'K76 Business Solutions brings digital marketing, software development, branding and AI automation together for growing businesses across India.',
    ld: [ORG, { '@type': 'WebSite', '@id': abs('/#website'), url: abs('/'), name: SITE.name, publisher: org, inLanguage: 'en-IN' }] },
  '/about': { title: 'About K76 | Marketing, Software & AI Company in India', desc: 'K76 started in 2021 to replace the usual tangle of vendors with one accountable partner for marketing, software, branding and AI in India.', ld: [ORG, { '@type': 'AboutPage', url: abs('/about'), about: org }, crumbs(['About', '/about'])] },
  '/services': { title: 'Marketing, Software, Branding & AI Services in India | K76', desc: 'Explore K76 services: digital marketing, software development, branding and design, AI automation, consulting and analytics for businesses across India.',
    ld: [{ '@type': 'ItemList', itemListElement: SERVICES.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.name, url: abs(`/services/${s.slug}`) })) }, crumbs(['Services', '/services'])] },
  '/blog': { title: 'Blog: Marketing, Software, Branding & AI Advice | K76', desc: 'Practical guides on lead generation, websites, CRM and ERP, branding and AI automation, written by the K76 team for business owners in India.', ld: [{ '@type': 'Blog', url: abs('/blog'), name: 'K76 Blog', publisher: org }, crumbs(['Blog', '/blog'])] },
  '/careers': { title: 'Careers at K76 | Engineering, Marketing & Design Jobs in India', desc: 'Open roles at K76 Business Solutions for engineers, marketers, designers and AI specialists in India. Remote-first, with real ownership of your work.', ld: [crumbs(['Careers', '/careers'])] },
  '/contact': { title: 'Contact K76 India | Book a Free 30-Minute Consultation', desc: 'Email hello@k76.in, call +91 91762 37622 or send your project details. K76 works with businesses across India and replies within one business day.', ld: [ORG, { '@type': 'ContactPage', url: abs('/contact'), about: org }, crumbs(['Contact', '/contact'])] },
}
for (const s of SERVICES) {
  const p = `/services/${s.slug}`
  pages[p] = { title: s.title, desc: s.desc, ld: [
    { '@type': 'Service', name: s.name, serviceType: s.name, description: s.desc, url: abs(p), provider: { ...org, '@type': 'ProfessionalService', name: SITE.name, url: abs('/') }, areaServed: 'IN' },
    { '@type': 'FAQPage', mainEntity: s.faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    crumbs(['Services', '/services'], [s.name, p])] }
}
for (const b of POSTS) {
  const p = `/blog/${b.slug}`
  const author = { ...org, '@type': 'Organization', name: SITE.name, url: abs('/') }
  pages[p] = { title: `${b.title} | K76`, desc: b.desc, type: 'article', date: b.date, ld: [
    { '@type': 'BlogPosting', headline: b.title, description: b.desc, datePublished: b.date, dateModified: b.date, author, publisher: author, image: abs('/og.jpg'), mainEntityOfPage: abs(p), articleSection: b.topic, inLanguage: 'en-IN' },
    crumbs(['Blog', '/blog'], [b.title, p])] }
}
export const ROUTES = Object.keys(pages)
export function seoFor(path) {
  const p = pages[path]
  if (!p) return { title: 'Page not found | K76', desc: 'This page does not exist or has moved.', noindex: true, ld: [] }
  return { type: 'website', ...p, canonical: path === '/' ? abs('/') : abs(path) }
}
