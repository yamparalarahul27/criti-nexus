// Newest first. All screens are fictional. Only the IDs are kept in saved boards.
const entries = [
  [
    'Orbit',
    'Sign up',
    'wallet onboarding dark signup email google three options methods social login',
  ],
  ['Coast', 'Trip planner', 'travel booking light discovery explore beach trips'],
  ['Dew', 'Email login', 'wallet onboarding light email signup login green'],
  ['Rill', 'Daily goal', 'fitness running progress goals dark activity workout'],
  ['Folio', 'Passkey', 'wallet onboarding dark passkey security login purple'],
  ['Echo', 'Player', 'music audio album player orange dark'],
  ['Pillar', 'Set a PIN', 'wallet onboarding light pin code security verification'],
  ['Tide', 'Checkout', 'shopping store payment checkout cart light'],
  ['Keel', 'Recovery', 'wallet onboarding dark backup recovery security'],
  ['Fern', 'New habit', 'fitness habits goals light activity'],
  ['Onda', 'Welcome', 'wallet onboarding light create account signup welcome'],
  ['Lune', 'Sleep timer', 'music sleep timer audio dark'],
]
export const library = entries.map(([app, title, tags], id) => ({ id, app, title, tags }))
const nums = 'zero one two three four five six seven eight nine ten eleven twelve'.split(' ')
const number = (t) => Number(t) || nums.indexOf(t)
const norm = (s) =>
  s
    .toLowerCase()
    .replace(/sign[ -]?up/g, 'signup')
    .replace(/log[ -]?in/g, 'login')
    .replace(/\bonbordng\b/g, 'onboarding')
    .replace(/\bwallets\b/g, 'wallet')
    .replace(/\bpasskeys\b/g, 'passkey')
const direct =
  /^ *(?:show |find )?(?:me )?(?:my |the )?(?:latest|newest|last) (\w+) (?:images|screens|screenshots)[.!? ]*$/i
export function shortcut(text) {
  const match = norm(text).match(direct)
  if (match && number(match[1]) > 0) return { tool: 'latest', limit: number(match[1]) }
}
const intent = /\b(?:mood\s*board|board|canvas)\b/i
const filler = new Set(
  (
    'a add all an and any app apps board build can canvas choices ' +
    'could create design designs different display example examples few find first flow flows ' +
    'for from gave get give had has have i image images in inspiration ' +
    'into it just keep last latest library like looking make me mobile mood ' +
    'moodboard most my new newest of offered on ones only onto or phone ' +
    'pick please preview put recall recent reference references remember result results saved screen ' +
    'screens screenshot screenshots search see select show some take that the them there ' +
    'these this those through to top ui up use ux was way ways ' +
    'were where which with you '
  )
    .trim()
    .split(' '),
)
export function samplePlan(text) {
  const q = norm(text)
  const parts = q.match(/[a-z0-9]+/g) || []
  const first = q.match(/\b(?:first|latest|newest|top)\s+(\w+)/)
  const ordinal = parts.find((w) =>
    ['second', 'third', 'fourth', 'fifth', 'sixth', 'last'].includes(w),
  )
  const terms = parts.filter((t) => !filler.has(t) && t !== ordinal && number(t) < 0)
  if (
    parts.includes('three') &&
    !first &&
    parts.some((t) => ['ways', 'options', 'methods'].includes(t))
  )
    terms.push('three')
  const refine =
    /\b(them|those|these|only|keep|results)\b/.test(q) ||
    (!terms.length && (first || parts.includes('first') || ordinal || intent.test(q)))
  const plan = { tool: refine ? 'refine' : 'search', query: terms.join(' ') }
  if (first && number(first[1]) > 0) plan.limit = number(first[1])
  if (!plan.limit && parts.includes('first')) plan.limit = 1
  if (ordinal)
    plan.positions = [
      ordinal === 'last'
        ? -1
        : ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth'].indexOf(ordinal),
    ]
  if (intent.test(text)) plan.board = true
  if (!refine && !terms.length && !/\ball\b/.test(q))
    throw Error('Try a topic like “travel” or “wallet onboarding”.')
  return plan
}

// Provider output is data. It cannot name files, run arbitrary tools or write a board.
export function validate(plan, text) {
  const fail = () => {
    throw Error('I couldn’t validate the plan. Try a simpler request.')
  }
  if (
    !plan ||
    !['search', 'refine', 'latest'].includes(plan.tool) ||
    Object.keys(plan).some((k) => !['tool', 'query', 'limit', 'positions', 'board'].includes(k))
  )
    fail()
  if (plan.query !== undefined && (typeof plan.query !== 'string' || plan.query.length > 120))
    fail()
  if (
    plan.limit !== undefined &&
    (!Number.isInteger(plan.limit) || plan.limit < 1 || plan.limit > 12)
  )
    fail()
  if (
    plan.positions !== undefined &&
    (!Array.isArray(plan.positions) ||
      !plan.positions.length ||
      plan.positions.length > 12 ||
      !plan.positions.every((n) => Number.isInteger(n) && (n === -1 || (n > 0 && n <= 12))))
  )
    fail()
  if (
    plan.board !== undefined &&
    (typeof plan.board !== 'boolean' || (plan.board && !intent.test(text)))
  )
    fail()
  return plan
}
export function run(plan, text, previous) {
  validate(plan, text)
  if (plan.tool === 'refine' && !previous.length)
    throw Error('Search for screens first so I know which ones you mean.')
  const terms = norm(plan.query || '').match(/[a-z0-9]+/g) || []
  const pool = plan.tool === 'refine' ? previous : library
  let items = pool.filter((r) => {
    const tokens = norm([r.app, r.title, r.tags].join(' ')).split(/\W+/)
    return terms.every((t) => tokens.includes(t))
  })
  if (plan.positions)
    items = [
      ...new Set(
        plan.positions.map((p) => (p === -1 ? items.at(-1) : items[p - 1])).filter(Boolean),
      ),
    ]
  return items.slice(0, plan.limit || 12)
}
