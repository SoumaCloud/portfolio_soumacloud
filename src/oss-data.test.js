import test from 'node:test'
import assert from 'node:assert/strict'
import { QUERIES, count, finished, merge, toPR } from './oss-data.js'
import section, { layout, rows, snapshot } from './sections/oss.js'

const item = (over = {}) => ({
  repository_url: 'https://api.github.com/repos/kubeflow/pipelines', number: 7, title: 'fix: a', state: 'closed',
  created_at: '2026-11-01T10:00:00Z', closed_at: '2026-11-03T10:00:00Z', user: { login: 'SoumaCloud' }, pull_request: { merged_at: null }, ...over
})

test('state comes from merged_at first, so a closed pull request is never shown as merged', () => {
  assert.equal(toPR(item()).state, 'closed')
  assert.equal(toPR(item({ state: 'open', closed_at: null })).state, 'open')
  const merged = toPR(item({ pull_request: { merged_at: '2026-11-02T10:00:00Z' } }))
  assert.deepEqual(merged, {
    repo: 'kubeflow/pipelines', number: 7, title: 'fix: a', url: 'https://github.com/kubeflow/pipelines/pull/7',
    state: 'merged', created: '2026-11-01T10:00:00Z', closed: '2026-11-02T10:00:00Z', author: 'SoumaCloud'
  })
})

test('a fresh copy replaces the old one and is counted once', () => {
  const open = toPR(item({ state: 'open', closed_at: null })), other = toPR(item({ number: 8 }))
  const authored = merge([open, other], [toPR(item({ pull_request: { merged_at: '2026-11-02T10:00:00Z' } }))])
  assert.deepEqual(count({ authored, reviewed: [] }), { all: 2, merged: 1, closed: 1, reviewed: 0 })
})

test('my open pull requests are never shown or counted', () => {
  const open = toPR(item({ number: 9, state: 'open', closed_at: null }))
  assert.deepEqual(finished([open, toPR(item())]).map(pr => pr.number), [7])
  assert.ok(snapshot.authored.every(pr => pr.state !== 'open'))
  assert.doesNotMatch(section().replace(/<a [^>]*>[^<]*<\/a>/g, ''), /still open|\bOpen\b|opened/)
})

test('snapshot holds public upstream work only, and every pull request is in the chart', () => {
  for (const q of Object.values(QUERIES)) assert.match(q, /is:public/)
  for (const pr of [...snapshot.authored, ...snapshot.reviewed]) assert.doesNotMatch(pr.repo, /^(SoumaCloud|froth-labs|soumadipcodeEnthusiast)\//i)
  assert.ok(snapshot.reviewed.every(pr => pr.author !== 'SoumaCloud'))
  for (const width of [350, 1248]) {
    const dots = layout(snapshot, width).lanes.flatMap(l => l.dots)
    assert.equal(dots.length, snapshot.authored.length + snapshot.reviewed.length)
    assert.ok(dots.every(d => d.x >= 0 && d.x <= width))
  }
})

test('titles are escaped', () => {
  assert.ok(!rows([toPR(item({ title: '<img src=x onerror=alert(1)>' }))]).includes('<img'))
  assert.match(section(), /id="open-source"/)
})
