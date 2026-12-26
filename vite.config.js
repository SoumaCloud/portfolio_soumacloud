import { defineConfig } from 'vite'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { details, home, legal, pages } from './src/pages.js'
import { origin, shell } from './src/shell.js'
import { markdown } from './src/agent.js'

const all = [home, ...pages, ...details, legal]
const at = p => new URL(p, import.meta.url).pathname
// A project picture keeps its name when it changes, and browsers keep it for days. So its address carries a stamp of its content.
const stamp = html => html.replace(/\/work\/art-[\w-]+\.webp/g, path => `${path}?${createHash('sha1').update(readFileSync(at(`./public${path}`))).digest('hex').slice(0, 8)}`)

// Each .html file only names its page. The markup is made here, so pages work before (and without) JavaScript.
const render = {
  name: 'pages',
  configureServer(server) {
    server.middlewares.use('/llms.txt', (_, res) => { res.setHeader('content-type', 'text/plain; charset=utf-8'); res.end(markdown()) })
    server.watcher.on('change', f => f.includes('/src/sections/') && !f.endsWith('.css') && server.ws.send({ type: 'full-reload' }))
  },
  generateBundle() { this.emitFile({ type: 'asset', fileName: 'llms.txt', source: markdown(origin) }) },
  transformIndexHtml: {
    order: 'pre',
    async handler(html) {
      const page = all.find(p => html.includes(`<!-- page:${p.slug} -->`))
      if (!page) return html
      const file = at(`./src/sections/${page.section}.js`)
      const body = existsSync(file) ? (await import(`${pathToFileURL(file)}?t=${Date.now()}`)).default(page) : ''
      return stamp(shell(page, body))
    }
  }
}

export default defineConfig({
  plugins: [render],
  build: { target: 'es2022', assetsInlineLimit: 0, rollupOptions: { input: all.map(p => at(`./${p.slug}.html`)) } }
})
