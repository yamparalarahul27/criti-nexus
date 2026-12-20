import { icon } from './icons.js?v=7143d85'
import { screen } from './art.js?v=7143d85'

const $ = (selector) => document.querySelector(selector)
const motion = matchMedia('(prefers-reduced-motion: no-preference)')
const token = (key) => getComputedStyle(document.documentElement).getPropertyValue(key).trim()
export const name = (item) => item.app + ' · ' + item.title

export function reveal(node, dir = 0) {
  if (!motion.matches) return
  node.getAnimations().forEach((a) => a.cancel())
  node.animate(
    [
      {
        opacity: 0,
        filter: 'blur(2px)',
        transform: dir ? `translateX(${dir * 8}px)` : 'translateY(8px)',
      },
      { opacity: 1, filter: 'blur(0)', transform: 'none' },
    ],
    { duration: 210, easing: token('--ease-out') },
  )
}

// Match the same screens before and after layout so follow-ups preserve spatial context.
export function positions(grid) {
  if (!motion.matches) return new Map()
  return new Map(
    [...grid.querySelectorAll('article')].map((el) => [el.dataset.id, el.getBoundingClientRect()]),
  )
}
export function moveCards(grid, before) {
  if (!motion.matches || !before.size) return
  const easing = token('--ease-smooth')
  const next = [...grid.querySelectorAll('article')].map((el) => [el, el.getBoundingClientRect()])
  for (const [el, box] of next) {
    const from = before.get(el.dataset.id)
    if (!from || Math.abs(from.y - box.y) > innerHeight || !box.width) {
      el.animate(
        [
          { opacity: 0, transform: 'translateY(8px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 180, easing },
      )
      continue
    }
    const start = `translate(${from.x - box.x}px,${from.y - box.y}px) scale(${from.width / box.width})`
    el.animate([{ transform: start }, { transform: 'none' }], { duration: 270, easing })
  }
}
document.querySelectorAll('[data-icon]').forEach((el) => {
  el.innerHTML = icon(el.dataset.icon)
})
const preview = $('#preview')
let items = [],
  index = 0
export function inspect(set, item) {
  items = set
  index = items.indexOf(item)
  showScreen(0)
  preview.showModal()
}
function showScreen(dir) {
  index = (index + dir + items.length) % items.length
  const item = items[index]
  const fig = $('#preview figure')
  fig.innerHTML = screen(item.id)
  const caption = document.createElement('figcaption')
  caption.textContent = name(item)
  fig.append(caption)
  $('#position').textContent = `${index + 1} of ${items.length}`
  $('.pager').hidden = items.length < 2
  if (dir) reveal(fig, dir)
}
$('#prev').onclick = () => showScreen(-1)
$('#next').onclick = () => showScreen(1)
preview.onkeydown = (e) => {
  if (items.length < 2) return
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault()
    showScreen(e.key === 'ArrowLeft' ? -1 : 1)
  }
}
$('#togglePlan').onclick = (e) => {
  const expanded = e.currentTarget.getAttribute('aria-expanded') === 'true'
  e.currentTarget.setAttribute('aria-expanded', !expanded)
  $('#plan').inert = expanded
}
function flowDiagram(data) {
  const buttons = data.map(({ name }) => {
    const b = document.createElement('button')
    b.textContent = name
    return b
  })
  function show(i) {
    buttons.forEach((b, n) => b.setAttribute('aria-pressed', i === n))
    const row = document.createElement('div')
    data[i].steps.forEach((piece, n) => {
      if (n) row.insertAdjacentHTML('beforeend', icon('flow-arrow', 18))
      const label = document.createElement('strong')
      label.textContent = piece
      row.append(label)
    })
    const note = document.createElement('p')
    note.textContent = data[i].note
    $('#flow').replaceChildren(row, note)
    reveal($('#flow'))
  }
  buttons.forEach((btn, i) => (btn.onclick = () => show(i)))
  $('#steps').replaceChildren(...buttons)
  show(0)
}
$('#explain').onclick = async () => {
  $('#info').showModal()
  if ($('#steps').childElementCount) return
  try {
    flowDiagram(await (await fetch('./flows.json?v=7143d85')).json())
  } catch {
    $('#flow').textContent = 'The workflow guide could not load. Open GitHub for the full steps.'
  }
}
document.querySelectorAll('dialog').forEach((d) => {
  const close = async () => {
    if (d.classList.contains('closing')) return
    d.classList.add('closing')
    await Promise.allSettled(d.getAnimations().map((a) => a.finished))
    d.close()
    d.classList.remove('closing')
  }
  d.querySelector('.close').onclick = close
  d.oncancel = (e) => {
    e.preventDefault()
    close()
  }
  d.onclick = (e) => {
    if (e.target === d) {
      const b = d.getBoundingClientRect()
      if (e.x < b.left || e.x > b.right || e.y < b.top || e.y > b.bottom) close()
    }
  }
})
