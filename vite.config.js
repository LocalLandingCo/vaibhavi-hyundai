import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Base path logic (important for GitHub Pages):
//  - VITE_BASE set (e.g. "/" for a custom domain)  -> use it as-is
//  - otherwise, build in a repo named "<user>.github.io" -> "/"  (that site lives at the root)
//  - otherwise, build  -> "/<repo-name>/"  (the github.io project URL)
//  - otherwise, dev    -> "/"
// In GitHub Actions, GITHUB_REPOSITORY ("owner/repo") is provided automatically.
const repoName = process.env.GITHUB_REPOSITORY?.split('/')[1] || 'vaibhaviautomotive.github.io'

function resolveBase(command) {
  const fromEnv = process.env.VITE_BASE
  if (fromEnv) {
    let b = fromEnv
    if (!b.startsWith('/')) b = '/' + b
    if (!b.endsWith('/')) b += '/'
    return b
  }
  if (command !== 'build' || repoName.toLowerCase().endsWith('.github.io')) return '/'
  return `/${repoName}/`
}

export default defineConfig(({ command }) => ({
  base: resolveBase(command),
  plugins: [react()],
}))
