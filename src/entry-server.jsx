// Build-time only (scripts/prerender.mjs): renders the page to HTML for each language.
import { renderToString } from 'react-dom/server'
import App from './App'

export { headTags, redirectScript, LANGS } from './seo'
export { langHref } from './lib/helpers'
export const base = import.meta.env.BASE_URL
export const render = (lang) => renderToString(<App initialLang={lang} />)
