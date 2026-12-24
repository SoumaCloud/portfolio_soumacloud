// Shared by tools/sync-oss.mjs (Node) and sections/oss.client.js (browser).
// is:public matters: without it a run with GITHUB_TOKEN could list private repositories.
const UPSTREAM = 'is:pr is:public -user:SoumaCloud -org:froth-labs -user:soumadipcodeEnthusiast'
export const QUERIES = {
  authored: `author:SoumaCloud ${UPSTREAM}`,
  reviewed: `reviewed-by:SoumaCloud -author:SoumaCloud ${UPSTREAM}`
}

export function toPR(item) {
  const repo = item.repository_url.split('/').slice(-2).join('/')
  const merged = item.pull_request?.merged_at
  return {
    repo,
    number: item.number,
    title: item.title,
    url: `https://github.com/${repo}/pull/${item.number}`,
    state: merged ? 'merged' : item.state === 'open' ? 'open' : 'closed',
    created: item.created_at,
    closed: merged ?? item.closed_at ?? null,
    author: item.user?.login ?? 'ghost'
  }
}

export function count({ authored, reviewed }) {
  const n = { all: authored.length, merged: 0, closed: 0, reviewed: reviewed.length }
  for (const pr of authored) n[pr.state]++
  return n
}

// The site shows finished work only: my own pull requests appear once they are merged or closed
export const finished = prs => prs.filter(pr => pr.state !== 'open')

// Newer copies of a pull request replace older ones; newest first
export const merge = (old, fresh) => [...new Map([...old, ...fresh].map(pr => [pr.url, pr])).values()]
  .sort((a, b) => b.created.localeCompare(a.created) || b.number - a.number)

export async function search(query, page = 1, headers = {}) {
  const res = await fetch(`https://api.github.com/search/issues?q=${encodeURIComponent(query)}&sort=updated&per_page=100&page=${page}`, { headers })
  if (!res.ok) throw new Error(`GitHub search answered ${res.status}`)
  const body = await res.json()
  if (body.incomplete_results) throw new Error('GitHub search returned partial results')
  return { total: body.total_count, prs: body.items.map(toPR) }
}
