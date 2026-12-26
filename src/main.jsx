import React from 'react'
import ReactDOM from 'react-dom/client'
import '@fontsource-variable/fraunces'
import '@fontsource-variable/instrument-sans'
import '@fontsource-variable/noto-sans-devanagari'
import '@fontsource-variable/noto-serif-devanagari'
import App from './App.jsx'
import { langFromPath } from './lib/helpers'
import './index.css'

const root = document.getElementById('root')
const app = (
  <React.StrictMode>
    <App initialLang={langFromPath()} />
  </React.StrictMode>
)

// The built site ships ready-made HTML (scripts/prerender.mjs); `npm run dev` starts empty.
if (root.firstElementChild) ReactDOM.hydrateRoot(root, app)
else ReactDOM.createRoot(root).render(app)
