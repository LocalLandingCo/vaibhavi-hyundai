// Search and social tags for each language page. Build-time only: used by scripts/prerender.mjs,
// never shipped in the browser bundle. Page titles live in content.js (`meta.title`).
import { business, content, links } from './content'

export const LANGS = ['en', 'mr']

const NAME = 'Vaibhavi Automotive'
const DESCRIPTION = {
  en: 'Multi-brand car service centre and car garage in Tambmal, Phaltan. Periodic service, car AC, denting & painting, tyres, battery, brakes, detailing. Open 10 AM – 8 PM, Tuesday closed. Call +91 94046 31159.',
  mr: 'तांबमाळ, फलटण येथील मल्टी-ब्रँड कार सर्विस सेंटर व कार गॅरेज. सर्विस, कार एसी, डेंटिंग-पेंटिंग, टायर, बॅटरी, ब्रेक, डिटेलिंग. सकाळी १० ते रात्री ८, मंगळवार बंद. कॉल करा +91 94046 31159.',
}
const LOCALE = { en: 'en_IN', mr: 'mr_IN' }
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const pageUrl = (site, lang) => site + (lang === 'mr' ? 'mr/' : '')

// No rating here on purpose: Google ignores ratings a business publishes about itself.
function structuredData(lang, site) {
  return {
    '@context': 'https://schema.org',
    '@type': 'AutoRepair',
    '@id': `${site}#business`,
    name: NAME,
    alternateName: [business.altName, 'वैभवी ऑटोमोटिव्ह'],
    description: DESCRIPTION[lang],
    url: pageUrl(site, lang),
    image: `${site}og-image.jpg`,
    logo: `${site}apple-touch-icon.png`,
    telephone: business.phoneDisplay,
    address: {
      '@type': 'PostalAddress',
      streetAddress: business.addressLines[0],
      addressLocality: 'Phaltan',
      addressRegion: 'Maharashtra',
      postalCode: '415523',
      addressCountry: 'IN',
    },
    geo: { '@type': 'GeoCoordinates', latitude: business.lat, longitude: business.lng },
    hasMap: links.googleProfile,
    sameAs: [links.instagram],
    areaServed: 'Phaltan',
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: DAYS.filter((_, d) => d !== business.closedDay),
      opens: '10:00',
      closes: '20:00',
    },
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: content[lang].services.title,
      itemListElement: content[lang].services.items.map((s) => ({
        '@type': 'Offer',
        itemOffered: { '@type': 'Service', name: s.title, description: s.list.join(', ') },
      })),
    },
  }
}

// `site` is the full public address with a trailing slash.
export function headTags(lang, site) {
  const title = esc(content[lang].meta.title)
  const description = esc(DESCRIPTION[lang])
  const url = pageUrl(site, lang)
  const other = LANGS.find((l) => l !== lang)
  return `<title>${title}</title>
    <meta name="description" content="${description}" />
    <link rel="canonical" href="${url}" />
    <link rel="alternate" hreflang="en" href="${pageUrl(site, 'en')}" />
    <link rel="alternate" hreflang="mr" href="${pageUrl(site, 'mr')}" />
    <link rel="alternate" hreflang="x-default" href="${pageUrl(site, 'en')}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${NAME}" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${site}og-image.jpg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${NAME}, multi-brand car service in Phaltan" />
    <meta property="og:locale" content="${LOCALE[lang]}" />
    <meta property="og:locale:alternate" content="${LOCALE[other]}" />
    <meta name="twitter:card" content="summary_large_image" />
    <script type="application/ld+json">${JSON.stringify(structuredData(lang, site)).replace(/</g, '\\u003c')}</script>`
}

// English page only: visitors who chose Marathi before, or whose browser is in Marathi, go to /mr/.
// Skipped when they came from another page of this site, so the language button always works.
export const redirectScript = (base) =>
  `<script>(function(){var s;try{s=localStorage.getItem('lang')}catch(e){}` +
  `if((s?s==='mr':/^mr/i.test(navigator.language||''))&&document.referrer.indexOf(location.origin+'${base}')!==0)` +
  `location.replace('${base}mr/'+location.search+location.hash)})()</script>`
