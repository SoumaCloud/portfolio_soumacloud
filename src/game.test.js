import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create, crosses, cut, LIVES, rank, tick } from './game.js'

const run = (g, seconds, each = () => {}) => { for (let i = 0; i < seconds * 60 && !g.over; i++) { tick(g, 1 / 60); each(g) } }

test('nobody at the keyboard: three bugs fall and it ends', () => {
  const g = create(2); run(g, 60)
  assert.equal(g.over, true); assert.equal(g.lives, 0); assert.ok(g.t < 20, `took ${g.t} s`)
})
test('two bugs landing together on the last life leave 0, not -1', () => {
  const g = create(2); g.lives = 1; g.next = 9
  for (const x of [.5, 1]) g.items.push({ kind: 'bug', x, y: 1.2, vx: 0, vy: 1, r: 0, spin: 0 })
  tick(g, 1 / 60); assert.equal(g.lives, 0); assert.equal(g.over, true)
})
test('cutting every bug and sparing prod never loses', () => {
  const g = create(2); run(g, 90, g => g.items.filter(b => b.kind === 'bug' && b.y < .6).forEach(b => cut(g, b)))
  assert.equal(g.over, false); assert.equal(g.lives, LIVES); assert.ok(g.score > 80)
})
test('three or more in one go pay twice, prod costs a life, coffee slows time', () => {
  const g = create(2), block = kind => { const b = { kind, x: 1, y: .5, vx: 0, vy: 0, r: 0, spin: 0 }; g.items.push(b); return b }
  for (let i = 0; i < 3; i++) cut(g, block('bug'))
  assert.equal(g.score, 3); g.next = 9
  const events = Array.from({ length: 30 }, () => tick(g, 1 / 60)).flat()
  assert.deepEqual(events, [{ kind: 'chain', n: 3 }]); assert.equal(g.score, 6)
  cut(g, block('prod')); assert.equal(g.lives, LIVES - 1)
  cut(g, block('coffee')); assert.ok(g.slow > 3)
})
test('a stroke cuts what it passes through, even when it is faster than one frame', () => {
  const block = { x: 1, y: .5 }
  assert.equal(crosses({ x: 0, y: .5 }, { x: 2, y: .5 }, block), true)
  assert.equal(crosses({ x: 0, y: .1 }, { x: 2, y: .1 }, block), false)
  assert.equal(crosses({ x: 1.5, y: .5 }, { x: 2, y: .5 }, block), false)
})
test('the rank always says what is next', () => {
  assert.deepEqual(rank(0), { name: 'new here', next: 'on call', left: 15 }); assert.equal(rank(39).left, 1); assert.equal(rank(500).left, 0)
})
