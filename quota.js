import { createHmac } from 'node:crypto'
import { setTimeout as sleep } from 'node:timers/promises'
import { get, put, BlobPreconditionFailedError } from '@vercel/blob'

const path = 'quota.json'
const cap = 100
const perMinute = 6
export const deadline = Date.parse('2026-12-22T00:00:00Z')

// Seed once before deployment. A missing or damaged counter must never reset the budget.
async function read(store) {
  const result = await store.get(path, { access: 'private', useCache: false })
  if (!result?.blob.etag || !result.stream) throw Error('Quota unavailable')
  const { total, recent } = await new Response(result.stream).json()
  if (
    !Number.isInteger(total) ||
    total < 0 ||
    !Array.isArray(recent) ||
    recent.length > total ||
    !recent.every(
      (row) =>
        Array.isArray(row) &&
        row.length === 2 &&
        typeof row[0] === 'string' &&
        Number.isSafeInteger(row[1]),
    )
  )
    throw Error('Invalid quota')
  return { total, recent, etag: result.blob.etag }
}

const blob = { get, put }
export async function available(store = blob) {
  return (await read(store)).total < cap
}

export async function reserve(ip, key, now = Date.now, store = blob) {
  const tag = createHmac('sha256', key)
    .update('criti-ip:' + ip)
    .digest('hex')
    .slice(0, 32)
  for (let attempt = 0; attempt < 5; attempt++) {
    const state = await read(store)
    const time = now()
    if (time >= deadline || state.total >= cap) return 410
    const recent = state.recent.filter(([, at]) => at > time - 60000)
    if (recent.filter(([id]) => id === tag).length >= perMinute) return 429
    recent.push([tag, time])
    try {
      // The ETag makes this one atomic reservation, even across cold starts and deployments.
      await store.put(path, JSON.stringify({ total: state.total + 1, recent }), {
        access: 'private',
        addRandomSuffix: false,
        allowOverwrite: true,
        ifMatch: state.etag,
        ttlDays: 3,
      })
      return 200
    } catch (error) {
      if (!(error instanceof BlobPreconditionFailedError)) throw error
      await sleep(15 + Math.random() * 60)
    }
  }
  return 503
}
