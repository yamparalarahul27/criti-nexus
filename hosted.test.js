import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BlobPreconditionFailedError } from '@vercel/blob'
import { createHandler } from './api/plan.js'
import { deadline } from './quota.js'

const origin = 'https://yamparalarahul27.github.io'
const input = { text: 'Suggest interfaces for a jogger', previous: [] }
const post = (body = input, headers = {}, method = 'POST') =>
  new Request('https://example.com/api/plan', {
    method,
    headers: {
      origin,
      'content-type': 'application/json',
      'x-vercel-forwarded-for': '192.0.2.1',
      ...headers,
    },
    body: method === 'POST' ? JSON.stringify(body) : undefined,
  })
function fixture(total = 0) {
  let state = { total, recent: [] },
    calls = 0,
    time = deadline - 3600000
  const store = {
    async get(path, options) {
      assert.equal(path, 'quota.json')
      assert.deepEqual(options, { access: 'private', useCache: false })
      return { blob: { etag: String(state.total) }, stream: Response.json(state).body }
    },
    async put(path, value, options) {
      assert.equal(path, 'quota.json')
      assert.equal(options.access, 'private')
      if (options.ifMatch !== String(state.total)) throw new BlobPreconditionFailedError()
      state = JSON.parse(value)
    },
  }
  const f = {
    store,
    now: () => time,
    key: 'mock-key',
    advance: (ms) => (time += ms),
    state: () => state,
    calls: () => calls,
    request: async (url, options) => {
      calls++
      assert.equal(url, 'https://api.fireworks.ai/inference/v1/chat/completions')
      assert.equal(options.headers.Authorization, 'Bearer mock-key')
      const body = JSON.parse(options.body)
      assert.equal(body.model, 'auto')
      assert.equal(body.max_tokens, 1200)
      return Response.json({
        model: 'accounts/fireworks/models/test-model',
        choices: [{ message: { content: '{"tool":"search","query":"running"}' } }],
      })
    },
  }
  return f
}
test('only a validated plan and a safe model name reach Pages', async () => {
  const f = fixture()
  const handle = createHandler(f)
  const r = await handle(post())
  assert.equal(r.status, 200)
  assert.deepEqual(await r.json(), { tool: 'search', query: 'running' })
  assert.equal(r.headers.get('access-control-allow-origin'), origin)
  assert.equal(r.headers.get('x-criti-model'), 'test-model')
  assert.equal(f.calls(), 1)
  assert.doesNotMatch(JSON.stringify(f.state()), /mock-key|192\.0\.2\.1|jogger/)
})
test('preflight, availability, invalid and cross-origin requests spend nothing', async () => {
  const f = fixture(),
    handle = createHandler(f)
  assert.equal((await handle(post(input, {}, 'OPTIONS'))).status, 204)
  assert.deepEqual(await (await handle(post(input, {}, 'GET'))).json(), { nexus: true })
  assert.equal((await handle(post(input, { origin: 'https://example.org' }))).status, 403)
  assert.equal((await handle(post(input, { 'x-vercel-forwarded-for': '' }))).status, 403)
  assert.equal((await handle(post(input, { 'content-type': 'text/plain' }))).status, 415)
  assert.equal((await handle(post('x'.repeat(2100)))).status, 413)
  for (const bad of [
    null,
    {},
    { ...input, text: ' ' },
    { ...input, model: 'other' },
    { ...input, previous: [1, 1] },
    { ...input, previous: [12] },
    { ...input, text: 'x'.repeat(241) },
  ])
    assert.equal((await handle(post(bad))).status, 400)
  assert.equal(f.state().total, 0)
  assert.equal(f.calls(), 0)
})
test('concurrent requests on different instances share the final reservation', async () => {
  const f = fixture(99)
  const responses = await Promise.all(
    Array.from({ length: 12 }, (_, i) =>
      createHandler(f)(post(input, { 'x-vercel-forwarded-for': '192.0.2.' + (i + 1) })),
    ),
  )
  assert.equal(responses.filter((r) => r.status === 200).length, 1)
  assert.equal(responses.filter((r) => r.status === 410).length, 11)
  assert.equal(f.calls(), 1)
  assert.equal(f.state().total, 100)
  assert.deepEqual(await (await createHandler(f)(post(input, {}, 'GET'))).json(), { nexus: false })
})
test('six calls per rolling minute per IP, independent of client forwarding headers', async () => {
  const f = fixture(),
    handle = createHandler(f)
  for (let i = 0; i < 6; i++) assert.equal((await handle(post())).status, 200)
  f.advance(59999)
  assert.equal((await handle(post(input, { 'x-forwarded-for': '192.0.2.3' }))).status, 429)
  assert.equal((await handle(post(input, { 'x-vercel-forwarded-for': '192.0.2.3' }))).status, 200)
  f.advance(1)
  assert.equal((await handle(post())).status, 200)
  assert.equal(f.state().recent.length, 2)
})
test('disabled, expired or damaged storage fails closed even if the deadline passes during a write', async () => {
  const f = fixture()
  assert.equal((await createHandler({ ...f, key: null })(post())).status, 410)
  assert.equal((await createHandler({ ...f, now: () => deadline })(post())).status, 410)
  for (const result of [
    null,
    {},
    { blob: { etag: 'v1' }, stream: Response.json({ total: -1, recent: [] }).body },
  ])
    assert.equal(
      (await createHandler({ ...f, store: { get: async () => result } })(post())).status,
      503,
    )
  f.store.put = async () => f.advance(3600000)
  assert.equal((await createHandler(f)(post())).status, 410)
  assert.equal(f.calls(), 0)
})
test('failed inference and model text outside the catalogue use a reservation and never leak', async () => {
  const f = fixture()
  for (const request of [
    async () => new Response('private provider error', { status: 403 }),
    async () =>
      Response.json({
        choices: [{ message: { content: '{"tool":"search","query":"arbitrary provider text"}' } }],
      }),
    async () => {
      throw Error('secret')
    },
  ]) {
    const r = await createHandler({ ...f, request })(post())
    assert.equal(r.status, 502)
    assert.deepEqual(await r.json(), {})
  }
  assert.equal(f.state().total, 3)
})
