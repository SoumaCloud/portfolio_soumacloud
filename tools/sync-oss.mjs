// Refreshes src/data/oss.json from GitHub's public search: node tools/sync-oss.mjs
import { writeFile } from 'node:fs/promises'
import { QUERIES, search, merge, count, finished } from '../src/oss-data.js'

const headers = process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}

async function all(query) {
  let { total, prs } = await search(query, 1, headers)
  for (let page = 2; page <= Math.ceil(total / 100); page++) prs = merge(prs, (await search(query, page, headers)).prs)
  if (prs.length !== total) throw new Error(`Expected ${total} pull requests, got ${prs.length}. Snapshot not changed, run it again.`)
  return merge(prs, [])
}

const data = { updated: new Date().toISOString(), authored: finished(await all(QUERIES.authored)), reviewed: await all(QUERIES.reviewed) }
await writeFile(new URL('../src/data/oss.json', import.meta.url), JSON.stringify(data, null, 1) + '\n')
console.log(count(data))
