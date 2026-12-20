import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { library, validate, run, shortcut, samplePlan } from './docs/engine.js'
import { nexusPlan, server } from './server.js'
import { screen } from './docs/art.js'
const ask = (text, previous = []) => run(shortcut(text) || samplePlan(text), text, previous)
const wallet = 'Find wallet onboarding screens in my library.'
const board = 'Put the first four on a moodboard.'
test('six matching screens retain order for review', () => {
  const results = ask(wallet)
  assert.equal(results.length, 6)
  assert.deepEqual(ask(board, results), results.slice(0, 4))
  assert.equal(samplePlan(board).board, true)
  assert.equal(samplePlan(wallet).board, undefined)
  assert.equal(ask('only dark screens', results).length, 3)
  assert.deepEqual(ask('the second one', results), [results[1]])
  assert.equal(results.length, 6)
  assert.throws(() => ask(board, []))
})
test('search examples, typo and no results', () => {
  assert.deepEqual(ask('Find a wallet with three sign-up options'), [library[0]])
  assert.equal(ask('onbordng').length, 6)
  assert.equal(ask('Find music screens').length, 2)
  assert.equal(ask('dinosaur').length, 0)
  assert.equal(library.filter((item) => screen(item.id).startsWith('<svg')).length, 12)
})
test('direct shortcut is local', () => {
  assert.deepEqual(shortcut('Show my latest three images'), { tool: 'latest', limit: 3 })
  assert.deepEqual(ask('show my latest 3 images'), library.slice(0, 3))
  assert.equal(shortcut('Find the latest wallet onboarding screens'), undefined)
})
test('plan validation rejects writes, unknown fields and unrequested previews', () => {
  for (const plan of [
    { tool: 'save' },
    { tool: 'search', board: true },
    { tool: 'search', file: 'a' },
    { tool: 'search', limit: 200 },
    { tool: 'refine', positions: [0] },
    null,
  ])
    assert.throws(() => validate(plan, wallet))
})
test('Nexus protocol uses ordered context and returns validated data only', async () => {
  const previous = ask(wallet).map((x) => x.id)
  const send = async (url, opts) => {
    assert.equal(new URL(url).host, 'api.fireworks.ai')
    const body = JSON.parse(opts.body)
    assert.equal(body.model, 'auto')
    assert.deepEqual(
      JSON.parse(body.messages.at(-1).content).previous,
      ask(wallet).map((x) => x.app),
    )
    return Response.json({
      choices: [{ message: { content: '{"tool":"refine","limit":4,"board":true}' } }],
    })
  }
  assert.deepEqual(await nexusPlan('test', { text: board, previous }, send), {
    tool: 'refine',
    limit: 4,
    board: true,
  })
  await assert.rejects(nexusPlan('test', { text: wallet, previous }, send))
})
test('loopback rejects cross-site POST and never serves private files', async (t) => {
  let calls = 0
  const s = server('sample', async () => {
    calls++
    return Response.json({
      choices: [{ message: { content: '{"tool":"search","query":"wallet"}' } }],
    })
  })
  s.listen(0, '127.0.0.1')
  await once(s, 'listening')
  t.after(() => s.close())
  const base = 'http://127.0.0.1:' + s.address().port
  for (const file of ['/server.js', '/.env', '/.git/config'])
    assert.equal((await fetch(base + file)).status, 404)
  const post = (origin) =>
    fetch(base + '/plan', {
      method: 'POST',
      headers: { origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: wallet, previous: [] }),
    })
  assert.equal((await post('https://example.org')).status, 403)
  assert.equal(calls, 0)
  assert.deepEqual(await (await post(base)).json(), { tool: 'search', query: 'wallet' })
  assert.equal(calls, 1)
})
test('the local server exposes the complete demo and guide with or without a key', async (t) => {
  const s = server()
  s.listen(0, '127.0.0.1')
  await once(s, 'listening')
  t.after(() => s.close())
  const base = 'http://127.0.0.1:' + s.address().port
  assert.deepEqual(await (await fetch(base + '/mode')).json(), { nexus: false })
  const { readdir } = await import('node:fs/promises')
  for (const file of await readdir(new URL('./docs/', import.meta.url))) {
    if (file.startsWith('.')) continue
    if (file === 'watch') {
      // The standalone GitHub Pages player is outside the local adapter's allowlist.
      for (const name of ['index.html', 'criti.mp4'])
        assert.equal((await fetch(base + '/watch/' + name)).status, 404)
      continue
    }
    const response = await fetch(base + '/' + file + '?v=test')
    assert.ok(response.ok, file)
    if (file === 'flows.json')
      assert.ok((await response.json()).every((f) => f.steps.length && f.name && f.note))
  }
})
