import { useEffect, useRef, useState } from 'react'
import { useScrollProgress, useSpotlight } from './lib/hooks'
import { langFromPath, langHref } from './lib/helpers'
import { content } from './content'
import Header from './components/Header'
import Hero from './components/Hero'
import TrustStrip from './components/TrustStrip'
import Assurance from './components/Assurance'
import BookQuote from './components/BookQuote'
import Services from './components/Services'
import Brands from './components/Brands'
import Process from './components/Process'
import Amenities from './components/Amenities'
import WhyUs from './components/WhyUs'
import Gallery from './components/Gallery'
import Reviews from './components/Reviews'
import Visit from './components/Visit'
import Footer from './components/Footer'
import FloatingWhatsApp from './components/FloatingWhatsApp'
import ScrollToTop from './components/ScrollToTop'

export default function App({ initialLang }) {
  const [lang, setLang] = useState(initialLang)
  const t = content[lang]
  const progress = useRef(null)
  useSpotlight()
  useScrollProgress(progress)

  useEffect(() => {
    document.documentElement.lang = lang
    document.title = content[lang].meta.title
  }, [lang])

  // Back/forward between the two language URLs.
  useEffect(() => {
    const onPop = () => setLang(langFromPath())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  // Switch in place, so scroll position and a half-filled form are kept.
  function switchLang(next) {
    try {
      localStorage.setItem('lang', next)
    } catch {
      /* storage can be blocked; ignore */
    }
    history.pushState(null, '', langHref(next))
    setLang(next)
  }

  return (
    <>
      <div
        ref={progress}
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-[60] h-[3px] origin-left scale-x-0 bg-accent"
      />
      <Header t={t} lang={lang} switchLang={switchLang} />
      <main>
        <Hero t={t} />
        <TrustStrip t={t} />
        <Assurance t={t} />
        <Brands t={t} />
        <Services t={t} />
        <Process t={t} />
        <BookQuote t={t} lang={lang} />
        <Amenities t={t} />
        <WhyUs t={t} />
        <Reviews t={t} />
        <Gallery t={t} />
        <Visit t={t} />
      </main>
      <Footer t={t} />
      <FloatingWhatsApp t={t} />
      <ScrollToTop t={t} />
    </>
  )
}
