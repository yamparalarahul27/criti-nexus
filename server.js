import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { nexusPlan } from './planner.js'
export { nexusPlan }

const host = '127.0.0.1'
const types = {
  'rahul.webp': 'image/webp',
  'icons.js': 'text/javascript',
  'flows.json': 'application/json',
  'navigation.js': 'text/javascript',
  'motion.css': 'text/css',
  'icon.svg': 'image/svg+xml',
  'index.html': 'text/html',
  'style.css': 'text/css',
  'responsive.css': 'text/css',
  'app.js': 'text/javascript',
  'art.js': 'text/javascript',
  'engine.js': 'text/javascript',
}
export function server(key, request) {
  let pending = false
  return createServer(async (req, res) => {
    const authority = host + ':' + req.socket.localPort
    function end(status, data, type = 'application/json') {
      res.writeHead(status, {
        'Content-Type': type + '; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'self'; frame-ancestors 'none'; base-uri 'none'",
      })
      res.end(data)
    }
    if (req.headers.host !== authority) return end(403, '{}')
    if (req.method === 'GET') {
      if (req.url === '/mode') return end(200, JSON.stringify({ nexus: !!key }))
      const resource = req.url.split('?')[0]
      const file = resource === '/' ? 'index.html' : resource.slice(1)
      if (!Object.hasOwn(types, file)) return end(404, '{}')
      return end(200, await readFile(new URL('./docs/' + file, import.meta.url)), types[file])
    }
    if (
      !key ||
      req.method !== 'POST' ||
      req.url !== '/plan' ||
      req.headers.origin !== 'http://' + authority ||
      req.headers['content-type'] !== 'application/json'
    )
      return end(403, '{}')
    if (pending) return end(429, '{}')
    pending = true
    try {
      let body = ''
      for await (const part of req.setEncoding('utf8')) {
        body += part
        if (body.length > 2048) return end(413, '{}')
      }
      end(200, JSON.stringify(await nexusPlan(key, JSON.parse(body), request)))
    } catch {
      end(502, '{}')
    } finally {
      pending = false
    }
  })
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const key = process.env.FIREWORKS_NEXUS_API_KEY
  server(key).listen(4173, host, () =>
    console.log('http://127.0.0.1:4173 • ' + (key ? 'Nexus available' : 'Local sample')),
  )
}
