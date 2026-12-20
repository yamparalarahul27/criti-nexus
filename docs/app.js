import { library, samplePlan, shortcut, run } from './engine.js'
import { screen } from './art.js'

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
function name(item) {
  return item.app + ' · ' + item.title
}
function count(n) {
  return n + (n === 1 ? ' screen' : ' screens')
}
function inspect(item) {
  const fig = $('#preview figure')
  fig.innerHTML = screen(item.id)
  const caption = document.createElement('figcaption')
  caption.textContent = name(item)
  fig.append(caption)
  $('#preview').showModal()
}
function selection() {
  $('#save').disabled = !selected.size
  $('#save').textContent = saved.length ? 'Replace saved board' : 'Create board'
  $('#count').textContent = selected.size + ' of ' + review.length + ' selected'
}
function draw(items, heading) {
  $('#title').textContent = heading
  $('#count').textContent = count(items.length)
  $('#actions').hidden = !review
  grid.replaceChildren()
  grid.classList.toggle('short', items.length <= 4)
  $('#workspace').classList.toggle('board', heading === 'Saved moodboard')
  if (review) selection()
  for (const item of items) {
    const cell = document.createElement('article')
    const open = button('', () => inspect(item))
    open.className = 'shot'
    open.setAttribute('aria-label', 'Inspect ' + name(item))
    open.innerHTML = screen(item.id)
    const label = document.createElement('span')
    label.textContent = name(item)
    cell.append(open, label)
    if (review) {
      const choose = button('✓', () => {
        if (selected.has(item.id)) selected.delete(item.id)
        else selected.add(item.id)
        choose.setAttribute('aria-pressed', selected.has(item.id))
        selection()
      })
      choose.setAttribute('aria-label', 'Include ' + name(item))
      choose.setAttribute('aria-pressed', selected.has(item.id))
      choose.className = 'choose'
      cell.append(choose)
    }
    grid.append(cell)
  }
  if (!items.length) grid.textContent = 'No screens matched. Try “wallet”, “music” or “fitness”.'
  $('#stored').replaceChildren()
  if (saved.length)
    $('#stored').append(
      button('Saved moodboard · ' + count(saved.length), () => {
        if (busy) return
        review = null
        previous = saved.slice()
        $('#trace').hidden = true
        answer.textContent = 'Here’s your last board. Open any screen for a closer look.'
        draw(saved, 'Saved moodboard')
        suggest()
      }),
    )
}

function suggest() {
  const n = previous.length
  const next = n ? 'Put ' + (n > 4 ? 'the first four' : 'these') + ' on a moodboard' : initial
  prompt.value = review ? '' : next
  $('#send').textContent = n ? 'Ask Criti' : 'Search'
  $('#hint').textContent = review ? 'Or try another search' : n ? 'Enter to ask' : 'Enter to search'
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
    list.append(
      button(idea, () => {
        prompt.value = idea
        prompt.focus()
      }),
    )
  }
}
function reset() {
  if (busy) return
  previous = []
  review = null
  answer.textContent = welcome
  $('#trace').hidden = true
  draw(library, 'Sample library')
  suggest()
}
$('#reset').onclick = reset
$('#back').onclick = () => {
  review = null
  answer.textContent =
    'Your results are still here. You can narrow them down or start a new search.'
  draw(previous, 'Search results')
  suggest()
}
$('#save').onclick = () => {
  if (!review || !selected.size || busy) return
  saved = review.filter((item) => selected.has(item.id))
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
$('#explain').onclick = () => $('#info').showModal()
document.querySelectorAll('dialog').forEach((d) => {
  d.querySelector('.close').onclick = () => d.close()
  d.onclick = (e) => {
    if (e.target === d) d.close()
  }
})

async function ask(text) {
  if (!text || busy) return
  busy = true
  for (const el of document.querySelectorAll('form, #actions, #suggestions, #stored'))
    el.inert = true
  $('#live').disabled = true
  const local = shortcut(text)
  const useNexus = $('#live').checked && !local
  try {
    let plan = local
    if (useNexus) {
      answer.textContent = 'Waiting for Nexus Auto…'
      const r = await fetch('/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, previous: previous.map((i) => i.id) }),
      })
      if (!r.ok)
        throw Error(
          'Nexus couldn’t return a valid plan. Check the connection or turn off Nexus Auto to use local search.',
        )
      plan = await r.json()
    } else if (!plan) plan = samplePlan(text)
    const items = run(plan, text, previous)
    $('#trace').hidden = false
    $('#route').textContent = useNexus
      ? 'Nexus Auto planned this request. Search ran locally.'
      : local
        ? 'Direct shortcut. No model call.'
        : 'Local keyword rules. No model call.'
    $('pre').textContent = JSON.stringify(plan, null, 2)
    review = plan.board && items.length ? items : null
    if (review) {
      selected = new Set(items.map((i) => i.id))
      answer.textContent =
        'Review ' + count(items.length) + ' before saving. Use the check marks to leave any out.'
    } else {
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
    for (const el of document.querySelectorAll('form, #actions, #suggestions, #stored'))
      el.inert = false
    $('#live').disabled = false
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
$('#live').onchange = () => {
  reset()
  $('#mode').textContent = $('#live').checked
    ? 'Nexus Auto · Sample library'
    : 'Local demo · Sample library'
  if ($('#live').checked)
    answer.textContent =
      'Requests and sample metadata go to Fireworks and can use your plan allowance. Keep personal information out of the prompt.'
}
reset()
if (location.hostname === '127.0.0.1')
  fetch('/mode')
    .then((r) => r.json())
    .then((m) => {
      $('#liveOption').hidden = !m.nexus
    })
    .catch(() => {})
