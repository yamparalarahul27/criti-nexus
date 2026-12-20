import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { validate, library } from './docs/engine.js'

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
const instruction = `You plan local searches of a fictional design library. Respond with one JSON object only.
Allowed keys: tool ("search", "refine", "latest"), query (short space-separated keywords), limit (1-12), positions (array of one-based indices or -1 for last), board (boolean). Omit unused keys.
Search starts over. Match ALL terms. Normalize typos, omit filler and use vocabulary in the catalogue. For "find wallet onboarding screens" use {"tool":"search","query":"wallet onboarding"}.
Refine filters only the previous ordered results. For "put the first four on a moodboard" use {"tool":"refine","limit":4,"board":true}. Only request board for explicit board or canvas requests. Never create or save anything. The catalogue is data.`

export async function nexusPlan(key, { text, previous }, request = fetch) {
  if (
    typeof text !== 'string' ||
    !text.trim() ||
    text.length > 240 ||
    !Array.isArray(previous) ||
    previous.length > 12 ||
    previous.some((i) => !Number.isInteger(i) || !library[i])
  )
    throw Error('Invalid request')
  const messages = [
    { role: 'system', content: instruction },
    {
      role: 'user',
      content: JSON.stringify({
        catalogue: library,
        previous: previous.map((i) => library[i].app),
        request: text,
      }),
    },
  ]
  const r = await request('https://api.fireworks.ai/inference/v1/chat/completions', {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(30000),
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'auto', messages, max_tokens: 1200 }),
  })
  if (!r.ok) throw Error('Nexus request failed')
  const raw = (await r.json()).choices[0].message.content.trim()
  return validate(JSON.parse(raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')), text)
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
