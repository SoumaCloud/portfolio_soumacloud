import test from 'node:test'
import assert from 'node:assert/strict'
import { QUERIES, count, finished, merge, toPR } from './oss-data.js'
import section, { layout, phrase, rows, snapshot } from './sections/oss.js'

const item = (over = {}) => ({
  repository_url: 'https://api.github.com/repos/kubeflow/pipelines', number: 7, title: 'fix: a', state: 'closed', body: null,
  created_at: '2026-11-01T10:00:00Z', closed_at: '2026-11-03T10:00:00Z', user: { login: 'SoumaCloud' }, pull_request: { merged_at: null }, ...over
})
const done = (over = {}) => toPR(item({ pull_request: { merged_at: '2026-11-02T10:00:00Z' }, ...over }))

test('state comes from merged_at first, so a closed pull request is never shown as merged', () => {
  assert.equal(toPR(item()).state, 'closed')
  assert.equal(toPR(item({ state: 'open', closed_at: null })).state, 'open')
  assert.deepEqual(done(), {
    repo: 'kubeflow/pipelines', number: 7, title: 'fix: a', url: 'https://github.com/kubeflow/pipelines/pull/7',
    state: 'merged', created: '2026-11-01T10:00:00Z', closed: '2026-11-02T10:00:00Z', author: 'SoumaCloud', issues: []
  })
})

test('the closed issues are read as GitHub reads them, each one once', () => {
  const issues = body => done({ body }).issues
  assert.deepEqual(issues('Fixes #12 and fixes #12.\r\nCloses: kubeflow/trainer#9\nresolves https://github.com/kubeflow/pipelines/issues/3'), ['kubeflow/pipelines#12', 'kubeflow/trainer#9', 'kubeflow/pipelines#3'])
  assert.deepEqual(issues('Related to #12. See #4, a prefix #5, and this fixes the bug in #6'), [])
  const authored = [done({ body: 'Fixes #1' }), done({ number: 8, body: 'Closes #1\nCloses #2' }), toPR(item({ number: 9, body: 'Fixes #3' }))]
  assert.deepEqual(count({ authored, reviewed: [] }), { merged: 2, issues: 2, reviewed: 0 })
  assert.equal(phrase(authored[1]).replaceAll('\u00a0', ' '), 'Merged into kubeflow/pipelines on 2 Nov 2026, closed #1 and #2')
})

test('a fresh copy replaces the old one and is counted once', () => {
  const authored = merge([done(), done({ number: 8 })], [done({ body: 'Fixes #1' })])
  assert.deepEqual(count({ authored, reviewed: [] }), { merged: 2, issues: 1, reviewed: 0 })
})

test('of my own pull requests only the merged ones are shown', () => {
  assert.deepEqual(finished([toPR(item({ number: 9, state: 'open', closed_at: null })), toPR(item()), done({ number: 5 })]).map(pr => pr.number), [5])
  assert.match(QUERIES.authored, /is:merged/)
  assert.ok(snapshot.authored.every(pr => pr.state === 'merged'))
  assert.doesNotMatch(section().replace(/<a [^>]*>[^<]*<\/a>/g, ''), /still open|opened|without merging|\bClosed\b/)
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
  assert.ok(!rows([done({ title: '<img src=x onerror=alert(1)>' })]).includes('<img'))
  assert.match(section(), /id="open-source"/)
})
