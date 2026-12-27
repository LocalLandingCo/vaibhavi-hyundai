// Runs after `vite build`. Fills dist/index.html (English) and dist/mr/index.html (Marathi) with
// the real page HTML, SEO tags and styles, and writes sitemap.xml and robots.txt.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { build } from 'vite'

// Public address of the site. The deploy workflow passes the real one (custom domain included).
const site =
  (process.env.SITE_URL || 'https://locallandingco.github.io/vaibhavi-hyundai')
    .replace(/^http:/, 'https:')
    .replace(/\/*$/, '') + '/'

const ssrDir = 'node_modules/.prerender'
await build({
  logLevel: 'warn',
  build: { ssr: 'src/entry-server.jsx', outDir: ssrDir, emptyOutDir: true, copyPublicDir: false },
})
const { render, headTags, redirectScript, base, LANGS } = await import(
  new URL(`../${ssrDir}/entry-server.js`, import.meta.url)
)

function fill(html, pattern, value) {
  if (!html.match(pattern)) throw new Error(`prerender: ${pattern} not found in dist/index.html`)
  return html.replace(pattern, () => value)
}

// Put the stylesheet inside the page. It is small, and as a separate file it holds back the first
// paint by a whole extra download on slow phones. Its font URLs are absolute, so they still work.
let template = await readFile('dist/index.html', 'utf8')
const cssLink = /<link rel="stylesheet"[^>]*href="[^"]*\/(assets\/[^"]+\.css)"[^>]*>/
const cssFile = template.match(cssLink)?.[1]
if (!cssFile) throw new Error('prerender: stylesheet link not found in dist/index.html')
const css = (await readFile(`dist/${cssFile}`, 'utf8')).trim()
if (/<\/style/i.test(css)) throw new Error('prerender: stylesheet cannot be inlined, it contains </style')
template = fill(template, cssLink, `<style>${css}</style>`)
if (cssLink.test(template)) throw new Error('prerender: expected only one stylesheet')
await rm(`dist/${cssFile}`)

for (const lang of LANGS) {
  let html = fill(template, /<html lang="en">/, `<html lang="${lang}">`)
  html = fill(html, /<!--seo-->[\s\S]*<!--\/seo-->/, (lang === 'en' ? `${redirectScript(base)}\n    ` : '') + headTags(lang, site))
  html = fill(html, /<div id="root"><\/div>/, `<div id="root">${render(lang)}</div>`)
  const dir = lang === 'en' ? 'dist' : `dist/${lang}`
  await mkdir(dir, { recursive: true })
  await writeFile(`${dir}/index.html`, html)
}

const urls = LANGS.map((l) => (l === 'en' ? site : `${site}${l}/`))
const alternates = LANGS.map((l, i) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${urls[i]}"/>`).join('\n')
await writeFile(
  'dist/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.map((u) => `  <url>\n    <loc>${u}</loc>\n${alternates}\n  </url>`).join('\n')}
</urlset>
`,
)
// Crawlers only read robots.txt at a domain's root, so this takes effect with a custom domain.
await writeFile('dist/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${site}sitemap.xml\n`)
await rm(ssrDir, { recursive: true, force: true })
console.log(`Pre-rendered ${LANGS.join(', ')} for ${site}`)
