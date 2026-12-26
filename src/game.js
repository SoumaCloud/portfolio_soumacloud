// The rules of the game, without any drawing. The board is 1 high and `wide` wide. Blocks are thrown up and fall back.
export const LIVES = 3, SIZE = .15, GRAVITY = 1.15
export const BUGS = ['404', '502', 'null', 'NaN', 'OOM', 'race', 'leak', 'lag', 'typo', 'stale', 'loop']
export const RANKS = [[0, 'new here'], [15, 'on call'], [40, 'the incident lead'], [80, 'the one they page at 3 am']]
export const rank = score => { const i = RANKS.findLastIndex(r => score >= r[0]), next = RANKS[i + 1]; return { name: RANKS[i][1], next: next?.[1], left: next ? next[0] - score : 0 } }
export const create = wide => ({ wide, t: 0, next: .3, lives: LIVES, score: 0, chain: 0, since: 0, slow: 0, over: false, items: [] })

function toss(g, first, random) {
  const luck = random(), kind = first ? 'bug' : g.t > 7 && luck < .3 ? 'prod' : g.t > 14 && luck > .9 && g.slow <= 0 ? 'coffee' : 'bug'
  const x = g.wide * (.12 + .76 * random())
  g.items.push({ kind, label: kind === 'bug' ? BUGS[Math.floor(random() * BUGS.length)] : kind, x, y: 1 + SIZE, r: random() - .5, vx: (g.wide / 2 - x) * (.1 + .3 * random()), vy: -Math.sqrt(2 * GRAVITY * (.66 + .3 * random())), spin: (random() - .5) * 2.4 })
}

// One step of dt seconds. Returns what happened: missed bugs, and a chain of cuts that just ended.
export function tick(g, dt, random = Math.random) {
  const events = []
  if (g.over) return events
  g.t += dt; g.slow -= dt; g.since += dt
  if (g.chain && g.since > .4) { if (g.chain > 2) { g.score += g.chain; events.push({ kind: 'chain', n: g.chain }) } g.chain = 0 }
  const d = dt * Math.min(1.45, 1 + g.t / 110) * (g.slow > 0 ? .45 : 1)
  if ((g.next -= d) <= 0) {
    const n = 1 + Math.floor(random() * Math.min(4.6, 1.8 + g.t / 9))
    for (let i = 0; i < n; i++) toss(g, !i, random)
    g.next = Math.max(.75, 1.4 - g.t * .012)
  }
  g.items = g.items.filter(b => {
    b.vy += GRAVITY * d; b.x += b.vx * d; b.y += b.vy * d; b.r += b.spin * d
    if (b.vy < 0 || b.y < 1 + SIZE) return true
    if (b.kind === 'bug') { g.lives = Math.max(0, g.lives - 1); events.push({ kind: 'miss', x: b.x }) }
    return false
  })
  g.over = g.lives <= 0
  return events
}

export function cut(g, block) {
  g.items = g.items.filter(b => b !== block)
  if (block.kind === 'bug') { g.score++; g.chain++; g.since = 0 }
  if (block.kind === 'prod') { g.lives--; g.chain = 0; g.over = g.lives <= 0 }
  if (block.kind === 'coffee') g.slow = 4
}

// Does the stroke from a to b pass through the block?
export function crosses(a, b, block, reach = SIZE * .62) {
  const dx = b.x - a.x, dy = b.y - a.y, k = Math.max(0, Math.min(1, ((block.x - a.x) * dx + (block.y - a.y) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(a.x + dx * k - block.x, a.y + dy * k - block.y) < reach
}
