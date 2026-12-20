import { library, samplePlan, shortcut, run, validate } from './engine.js?v=7143d85'
import { screen } from './art.js?v=7143d85'

import { icon } from './icons.js?v=7143d85'
import { name, inspect, reveal, positions, moveCards } from './navigation.js?v=nexus1'
let view = 'library',
  matches = [],
  pending = null,
  hasSearched = false,
  previousView = 'library'
const $ = (selector) => document.querySelector(selector)
const prompt = $('#prompt'),
  answer = $('#answer'),
  grid = $('#grid')
const initial = prompt.value,
  welcome = answer.textContent
const storageKey = 'criti-nexus-board-v1'
let previous = [],
  review = null,
  selected = new Set(),
  saved = [],
  busy = false
try {
  const ids = JSON.parse(localStorage.getItem(storageKey))
  if (Array.isArray(ids)) saved = libraryFromIds(ids)
} catch {
  /* Storage may be disabled. */
}

function libraryFromIds(ids) {
  return [...new Set(ids.filter((i) => Number.isInteger(i) && library[i]))].map((i) => library[i])
}
function button(text, action) {
  const b = document.createElement('button')
  b.textContent = text
  b.onclick = action
  return b
}
function count(n) {
  return n + (n === 1 ? ' screen' : ' screens')
}
function selection() {
  $('#save').disabled = !selected.size
  $('#save').innerHTML =
    icon('check-circle') + (saved.length ? 'Replace saved board' : 'Create board')
  $('#count').textContent = selected.size + ' of ' + review.length + ' selected'
}
function draw(items, heading) {
  const before = positions(grid)
  const target =
    review || heading === 'Saved moodboard'
      ? 'board'
      : heading === 'Sample library'
        ? 'library'
        : 'results'
  const changed = view !== target
  view = target
  $('.tabs').dataset.view = view
  for (const b of document.querySelectorAll('.tabs button')) {
    if (b.id === view) b.setAttribute('aria-current', 'page')
    else b.removeAttribute('aria-current')
  }
  $('#board').classList.toggle('occupied', !!(pending || saved.length))
  if (changed) reveal($('.titleline'))
  reveal(answer)

  $('#title').textContent = heading
  $('#count').textContent = count(items.length)
  $('#actions').hidden = !review
  grid.replaceChildren()
  grid.classList.toggle('short', items.length <= 4)
  $('#workspace').classList.toggle('board', heading === 'Saved moodboard')
  if (review) selection()
  for (const item of items) {
    const cell = document.createElement('article')
    cell.dataset.id = item.id
    const open = button('', () => inspect(items, item))
    open.className = 'shot'
    open.setAttribute('aria-label', 'Inspect ' + name(item))
    open.innerHTML = screen(item.id)
    const label = document.createElement('span')
    label.textContent = name(item)
    cell.append(open, label)
    if (review) {
      const choose = button('', () => {
        if (selected.has(item.id)) selected.delete(item.id)
        else selected.add(item.id)
        choose.setAttribute('aria-pressed', selected.has(item.id))
        selection()
      })
      choose.setAttribute('aria-label', 'Include ' + name(item))
      choose.setAttribute('aria-pressed', selected.has(item.id))
      choose.innerHTML = icon('check')
      choose.className = 'choose'
      cell.append(choose)
    }
    grid.append(cell)
  }
  if (!items.length) {
    const box = document.createElement('div')
    box.className = 'empty'
    const blank = view === 'board'
    box.innerHTML = icon(blank ? 'stack' : 'magnifying-glass', 36)
    const message = document.createElement('p')
    message.textContent = blank
      ? 'Choose screens from a search to build a board.'
      : hasSearched
        ? 'Nothing matched. Try a different description.'
        : 'Search the library to see your matches here.'
    const action =
      blank && matches.length
        ? button('Review matches', () => {
            review = matches.slice()
            pending = review
            selected = new Set(review.map((i) => i.id))
            previousView = 'results'
            go('board')
          })
        : button('Browse library', () => go('library'))
    action.className = 'primary'
    box.append(message, action)
    grid.append(box)
  }
  moveCards(grid, before)
}

function go(target) {
  if (busy) return
  review = target === 'board' ? pending : null
  $('#trace').hidden = true
  if (target === 'library') {
    previous = []
    answer.textContent = welcome
    draw(library, 'Sample library')
  } else if (target === 'results') {
    previous = matches
    answer.textContent = matches.length
      ? 'These are your last matches. Ask a follow-up or make a moodboard.'
      : 'Describe a screen to search the sample library.'
    draw(matches, 'Search results')
  } else {
    previous = review ? matches : saved
    answer.textContent = review
      ? 'Review your selection before saving.'
      : saved.length
        ? 'Open a screen to compare designs. Your board stays in this browser.'
        : 'Find a few references, then ask me to put them on a moodboard.'
    draw(
      review || saved,
      review ? 'Review moodboard' : saved.length ? 'Saved moodboard' : 'Moodboard',
    )
  }
  suggest()
}
for (const tab of document.querySelectorAll('.tabs button'))
  tab.onclick = () => {
    if (tab.id !== view) go(tab.id)
  }

function suggest() {
  const n = previous.length
  const next =
    view === 'board' && !review && saved.length
      ? 'Find wallet onboarding screens'
      : n
        ? 'Put ' + (n > 4 ? 'the first four' : 'these') + ' on a moodboard'
        : initial
  prompt.value = review ? '' : next
  $('#send').innerHTML = n
    ? icon('paper-plane-tilt', 18) + 'Ask Criti'
    : icon('magnifying-glass', 18) + 'Search'
  $('#hint').innerHTML = icon('key-return', 16) + (n ? 'Enter to ask' : 'Enter to search')
  const list = $('#suggestions')
  list.replaceChildren()
  if (review) return
  for (const idea of n
    ? ['Only dark screens', 'Show my latest three images']
    : [
        'Find a wallet with three sign-up options',
        'Show my latest three images',
        'Find music screens',
      ]) {
    const b = button(idea, () => {
      prompt.value = idea
      prompt.focus()
    })
    b.insertAdjacentHTML('afterbegin', icon('arrow-bend-down-right', 18))
    list.append(b)
  }
}
function reset() {
  if (busy) return
  showMode()
  previous = []
  matches = []
  pending = null
  hasSearched = false
  review = null
  answer.textContent = welcome
  $('#trace').hidden = true
  $('#togglePlan').setAttribute('aria-expanded', false)
  $('#plan').inert = true
  draw(library, 'Sample library')
  suggest()
}
$('#reset').onclick = reset
$('#back').onclick = () => {
  pending = null
  go(previousView)
}
$('#save').onclick = () => {
  if (!review || !selected.size || busy) return
  saved = review.filter((item) => selected.has(item.id))
  pending = null
  previous = saved.slice()
  review = null
  try {
    localStorage.setItem(storageKey, JSON.stringify(saved.map((i) => i.id)))
    answer.textContent =
      'Saved ' +
      count(saved.length) +
      ' to this browser. Start over whenever you like. Your board will still be here.'
  } catch {
    answer.textContent = 'Storage is unavailable. This board will last until you reload.'
  }
  draw(saved, 'Saved moodboard')
  suggest()
}
const hosted =
  location.origin === 'https://yamparalarahul27.github.io' &&
  /^\/criti-nexus\/(index\.html)?$/.test(location.pathname)
const endpoint = hosted ? 'https://criti-nexus-api.vercel.app/api/plan' : '/plan'
const live = $('#live')
const mode = $('#mode')
let localMode = 'Local demo'
function showMode() {
  mode.textContent = live.checked ? 'Nexus Auto' : localMode
}
function endLiveDemo() {
  live.checked = false
  $('#liveOption').hidden = true
  localMode = 'Local demo · Live session ended'
  showMode()
}

async function searchPlan(text) {
  const direct = shortcut(text)
  if (direct) {
    mode.textContent = 'Local shortcut'
    return { plan: direct, route: 'Direct shortcut. No model call.' }
  }
  if (!live.checked) {
    showMode()
    return { plan: samplePlan(text), route: 'Local keyword rules. No model call.' }
  }
  answer.textContent = 'Waiting for Nexus Auto…'
  mode.textContent = 'Nexus Auto'
  $('#send').textContent = 'Planning…'
  const start = performance.now()
  let status
  try {
    const r = await fetch(endpoint, {
      method: 'POST',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      redirect: 'error',
      signal: AbortSignal.timeout(35000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, previous: previous.map((i) => i.id) }),
    })
    status = r.status
    if (!r.ok) throw Error('Planning failed')
    const plan = validate(await r.json(), text)
    const model = r.headers.get('X-Criti-Model')
    const elapsed = ((performance.now() - start) / 1000).toFixed(1)
    mode.textContent = 'Nexus Auto · ' + elapsed + ' s'
    return {
      plan,
      route:
        'Planned by Nexus Auto' +
        (model ? ' using ' + model : '') +
        '. Search ran in your browser.',
    }
  } catch {
    if (!hosted)
      throw Error('Nexus couldn’t plan this request. Try again or switch to local search.')
    if (status === 410) endLiveDemo()
    else mode.textContent = status === 429 ? 'Local · Rate limited' : 'Local · Nexus unavailable'
    const reason =
      status === 429
        ? 'Live limit reached. Try again in a minute.'
        : status === 410
          ? 'The live session has ended.'
          : 'Nexus couldn’t plan this request.'
    try {
      return { plan: samplePlan(text), route: reason + ' Used local keywords.' }
    } catch {
      throw Error(reason + ' Try a keyword like “wallet” for local search.')
    }
  }
}
async function ask(text) {
  if (!text || busy) return
  busy = true
  $('#workspace').setAttribute('aria-busy', 'true')
  for (const el of document.querySelectorAll('form, #actions, #suggestions, .tabs, #reset'))
    el.inert = true
  $('#live').disabled = true
  try {
    const { plan, route } = await searchPlan(text)
    const items = run(plan, text, previous)
    $('#trace').hidden = false
    $('#route').textContent = route
    $('pre').textContent = JSON.stringify(plan, null, 2)
    review = plan.board && items.length ? items : null
    pending = review
    if (review) {
      previousView = view === 'board' ? 'results' : view
      selected = new Set(items.map((i) => i.id))
      answer.textContent =
        'Review ' + count(items.length) + ' before saving. Use the check marks to leave any out.'
    } else {
      matches = items
      hasSearched = true
      previous = items
      answer.textContent = items.length
        ? 'I found ' +
          count(items.length) +
          '. Try a follow-up. I’ll keep the order of these results.'
        : 'No matches. Try a shorter description.'
    }
    draw(items, review ? 'Review moodboard' : 'Search results')
    suggest()
  } catch (e) {
    $('#trace').hidden = true
    answer.textContent =
      e instanceof TypeError
        ? 'Connection failed. Check your local server and try again.'
        : e.message
  } finally {
    for (const el of document.querySelectorAll('form, #actions, #suggestions, .tabs, #reset'))
      el.inert = false
    $('#live').disabled = false
    if ($('#send').textContent === 'Planning…') $('#send').textContent = 'Try again'
    $('#workspace').removeAttribute('aria-busy')
    busy = false
  }
}
$('form').onsubmit = (e) => {
  e.preventDefault()
  ask(prompt.value.trim())
}
prompt.onkeydown = (e) => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault()
    $('form').requestSubmit()
  }
}
live.onchange = () => {
  showMode()
  if (!hosted && live.checked)
    answer.textContent =
      'Requests and sample metadata go to Fireworks and can use your plan allowance. Keep personal information out of the prompt.'
}
reset()
if (hosted && Date.now() >= Date.parse('2026-12-22T00:00:00Z')) {
  endLiveDemo()
} else if (hosted) {
  // The prompt is sent only when the visitor submits the form.
  live.checked = true
  $('#liveOption').hidden = false
  showMode()
  fetch(endpoint, {
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(6000),
  })
    .then(async (r) => {
      if (r.status === 410 || (r.ok && !(await r.json()).nexus)) endLiveDemo()
      else if (r.ok && !busy && !hasSearched && live.checked) mode.textContent = 'Nexus Auto · Live'
    })
    .catch(() => {}) // A failed availability check must not block a real request.
} else if (location.hostname === '127.0.0.1') {
  live.checked = false
  fetch('/mode')
    .then((r) => r.json())
    .then((m) => {
      $('#liveOption').hidden = !m.nexus
    })
    .catch(() => {})
}
