import { isIP } from 'node:net'
import { validRequest, planWithModel } from '../planner.js'
import { available, deadline, reserve } from '../quota.js'

const origin = 'https://yamparalarahul27.github.io'
export function createHandler({ key, store, now = Date.now, request = fetch }) {
  return async (req) => {
    const headers = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Expose-Headers': 'X-Criti-Model',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      Vary: 'Origin',
    }
    const reply = (status, data = {}) => Response.json(data, { status, headers })
    if (req.headers.get('origin') !== origin) return reply(403)
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers })
    if (!['GET', 'POST'].includes(req.method)) return reply(405)
    if (!key || now() >= deadline) return reply(410, { nexus: false })

    if (req.method === 'GET') {
      try {
        return reply(200, { nexus: await available(store) })
      } catch {
        return reply(503, { nexus: false })
      }
    }
    const ip = req.headers.get('x-vercel-forwarded-for')
    if (!isIP(ip || '')) return reply(403)
    if (
      req.headers.get('content-type') !== 'application/json' ||
      req.headers.has('content-encoding')
    )
      return reply(415)
    if (Number(req.headers.get('content-length')) > 2048) return reply(413)
    let body
    try {
      const bytes = await req.arrayBuffer()
      if (bytes.byteLength > 2048) return reply(413)
      body = JSON.parse(new TextDecoder().decode(bytes))
      if (!validRequest(body)) return reply(400)
    } catch {
      return reply(400)
    }
    try {
      const status = await reserve(ip, key, now, store)
      if (status !== 200) return reply(status)
    } catch {
      return reply(503)
    }

    // Spend a reservation even if Fireworks fails. Never forward user fields or retry inference.
    if (now() >= deadline) return reply(410)
    try {
      const { plan, model } = await planWithModel(key, body, request)
      if (model) headers['X-Criti-Model'] = model
      return reply(200, plan)
    } catch {
      return reply(502)
    }
  }
}
export default {
  fetch: createHandler({
    key: process.env.VERCEL_ENV === 'production' ? process.env.FIREWORKS_NEXUS_API_KEY : null,
  }),
}
