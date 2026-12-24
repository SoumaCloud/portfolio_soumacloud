import snapshot from '../data/oss.json' with { type: 'json' }
import { QUERIES, count } from '../oss-data.js'

export { snapshot }
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
const day = iso => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).replaceAll(' ', '\u00a0')

export const PREVIEW = 8
const NAMES = { 'volcano-sh': 'Volcano', kubeflow: 'Kubeflow', OneBusAway: 'OneBusAway', nodejs: 'Node.js' }

export const PICKS = [
  ['nodejs/node', 68178, 'Node.js test runner', 'Clearing a mock timer left over from an earlier test no longer deletes a timer that belongs to the current one.'],
  ['kubeflow/pipelines', 15567, 'Kubeflow Pipelines', 'The API server now lets a single run or schedule turn caching on or off, without touching the uploaded pipeline.'],
  ['volcano-sh/kthena', 2184, 'Volcano kthena', 'A coordinated rollout no longer reports that it is finished, or cleans up old revisions, while a temporary extra instance is still running.'],
  ['OneBusAway/watchdog', 282, 'OneBusAway watchdog', 'When collecting metrics fails, Prometheus now sees the error instead of a cached error page marked 200 OK.']
]

const FILTERS = {
  all: ['All', 'Merged and closed, latest first'],
  merged: ['Merged', 'Merged, latest first'],
  closed: ['Closed', 'Closed without merging, latest first'],
  reviewed: ['Reviewed', 'Written by others, reviewed by me']
}

// The date line under a title and in the tooltip
export function phrase(pr) {
  const by = pr.author === 'SoumaCloud' ? '' : `, written by ${pr.author}`
  if (pr.state === 'open') return `Reviewed in ${pr.repo}${by}`
  return `${pr.state === 'merged' ? 'Merged into' : 'Closed in'} ${pr.repo} on ${day(pr.closed)}${by}`
}

export const select = (data, filter) => filter === 'reviewed' ? data.reviewed : data.authored.filter(pr => filter === 'all' || pr.state === filter)

// Where the merged ones went, most first
const owner = pr => pr.repo.split('/')[0]
export function places(data) {
  const merged = Object.entries(Object.groupBy(data.authored.filter(pr => pr.state === 'merged'), owner)).sort((a, b) => b[1].length - a[1].length)
  return new Intl.ListFormat('en-GB').format(merged.map(([org]) => NAMES[org] ?? org))
}

// ---- Tide chart ----

// Drops go to the free spot nearest to their day; a crowded day spills sideways before it piles up too deep
function pile(prs, x, pitch, maxCol, sideways) {
  const depth = new Map()
  return prs.map(pr => {
    const home = Math.round(x(pr.created) / pitch)
    let col = home, best = Infinity
    for (let c = Math.max(0, home - 4); c <= Math.min(maxCol, home + 4); c++) {
      const cost = (depth.get(c) ?? 0) + Math.abs(c - home) * sideways
      if (cost < best || (cost === best && Math.abs(c - home) < Math.abs(col - home))) { best = cost; col = c }
    }
    const row = depth.get(col) ?? 0
    depth.set(col, row + 1)
    return { pr, col, row }
  })
}

export function layout(data, width) {
  const wide = width >= 700, r = wide ? 6 : 4, pitch = r * 2 + 2, pad = r + 3
  const all = [...data.authored, ...data.reviewed]
  const start = Math.min(...all.map(pr => Date.parse(pr.created))), end = Date.parse(data.updated)
  const span = width - pad * 2, x = iso => (Date.parse(iso) - start) / (end - start) * span
  const maxCol = Math.floor(span / pitch)

  // A project gets its own lane once something of mine is merged there
  const own = new Set(data.authored.filter(pr => pr.state === 'merged').map(owner))
  const lanes = Object.entries(Object.groupBy(all, pr => own.has(owner(pr)) ? owner(pr) : ''))
    .map(([key, prs]) => ({ key, mine: prs.filter(pr => pr.author === 'SoumaCloud'), theirs: prs.filter(pr => pr.author !== 'SoumaCloud') }))
    .sort((a, b) => !a.key - !b.key || b.mine.length - a.mine.length)

  let y = 0
  for (const lane of lanes) {
    const place = (prs, dir, theirs) => pile(prs, x, pitch, maxCol, wide ? 2 : 3)
      .map(d => ({ ...d, theirs, x: pad + d.col * pitch, y: dir * (r + 3 + d.row * pitch) }))
    const under = prs => [...prs.filter(pr => pr.state === 'open'), ...prs.filter(pr => pr.state === 'closed')]
    lane.dots = [lane.mine, lane.theirs].flatMap((prs, i) => [
      ...place(prs.filter(pr => pr.state === 'merged'), -1, i === 1),
      ...place(under(prs), 1, i === 1)
    ])
    lane.above = Math.max(wide ? 46 : 62, ...lane.dots.map(d => -d.y + r + 4))
    lane.below = Math.max(pitch * 2, ...lane.dots.map(d => d.y + r + 6))
    lane.y = y + lane.above
    y = lane.y + lane.below + (wide ? 16 : 14)
  }

  const months = [], d = new Date(start), monthWidth = 30.4 * 864e5 / (end - start) * span
  const every = Math.ceil(52 / monthWidth)
  d.setUTCHours(0, 0, 0, 0); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + 1)
  for (; d < end; d.setUTCMonth(d.getUTCMonth() + every)) {
    const at = pad + x(d.toISOString()), year = !months.length || d.getUTCMonth() < every
    if (at < width - 30) months.push({ x: at, label: d.toLocaleDateString('en-GB', { month: 'short', year: year ? 'numeric' : undefined, timeZone: 'UTC' }) })
  }
  return { width, height: y + 24, floor: y, r, wide, lanes, months }
}

const mark = (state, r, theirs) => {
  const s = state === 'merged' ? r : r - 1
  return theirs
    ? `<rect x="${-s * .82}" y="${-s * .82}" width="${s * 1.64}" height="${s * 1.64}" rx="1" transform="rotate(45)"/>`
    : `<circle r="${s}"/>`
}

// The water runs past both sides of the plot, out to the edges of the page
export function chart(l, bleed = 1200) {
  const merged = prs => prs.filter(pr => pr.state === 'merged').length
  const lane = ({ key, mine, theirs, dots, above, y, below }, i) => `
    <g class="lane" transform="translate(0 ${y})">
      <path class="water" d="M${-bleed} 0H${l.width + bleed}V${below}H${-bleed}Z"/><path class="surface" d="M${-bleed} 0H${l.width + bleed}"/>
      <text y="${l.wide ? -24 : -34}"><tspan class="name">${esc(key ? NAMES[key] ?? key : 'Other projects')}</tspan>
        ${[['mine', merged(mine) ? `${merged(mine)} merged` : `${mine.length} closed`], ['theirs', `${theirs.length} reviewed`]]
          .map(([who, text]) => `<tspan class="${who}" ${l.wide ? 'dx="10"' : 'x="0" dy="17"'}>${text}</tspan>`).join('')}</text>
      ${dots.map((d, j) => `<a class="dot ${d.pr.state} ${d.theirs ? 'theirs' : 'mine'}" data-dot="${i}.${j}" href="${esc(d.pr.url)}" tabindex="-1" aria-label="${esc(`${d.pr.title}. ${phrase(d.pr)}`)}" transform="translate(${d.x} ${d.y})">${mark(d.pr.state, l.r, d.theirs)}</a>`).join('')}
    </g>`
  return `<svg viewBox="0 0 ${l.width} ${l.height}" role="group" aria-label="Pull requests over time, one row per project. The list below has the same pull requests.">
    <defs><linearGradient id="oss-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9b8ff" stop-opacity=".13"/><stop offset="1" stop-color="#c9b8ff" stop-opacity="0"/></linearGradient>
    <radialGradient id="oss-ink" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#ffe7a8"/><stop offset=".55" stop-color="#f2b93b"/></radialGradient></defs>
    ${l.months.map(m => `<path class="month" d="M${m.x} 0V${l.floor}"/><text class="tick" x="${m.x}" y="${l.floor + 18}">${m.label}</text>`).join('')}
    ${l.lanes.map(lane).join('')}
  </svg>`
}

// ---- List ----

const key = (state, theirs) => `<svg class="key ${state}" viewBox="-8 -8 16 16" width="16" height="16" aria-hidden="true">${mark(state, 6, theirs)}</svg>`

export const latest = prs => [...prs].sort((a, b) => (b.closed ?? b.created).localeCompare(a.closed ?? a.created))

export const rows = prs => prs.map(pr => `
  <li>${key(pr.state, pr.author !== 'SoumaCloud')}<div><a href="${esc(pr.url)}">${esc(pr.title)}</a><p>${esc(phrase(pr))}</p></div></li>`).join('')

export const heading = filter => FILTERS[filter][1]
export const note = filter => filter === 'reviewed'
  ? 'Each diamond is a pull request someone else wrote and I reviewed, placed by the date they opened it.'
  : 'Each drop is one finished pull request, placed by the date I started it. Busy days spread sideways. Merged ones float. Grey ones, under the water, were closed without merging.'
export const stamp = updated => `Counted from GitHub’s public search on ${day(updated)} at ${updated.slice(11, 16)} UTC.`

export default () => {
  const n = count(snapshot), num = k => `<span data-n="${k}">${n[k]}</span>`
  const picks = PICKS.map(([repo, number, ...text]) => [snapshot.authored.find(pr => pr.repo === repo && pr.number === number), ...text]).filter(([pr]) => pr)
  return `
<section id="open-source" class="section oss" aria-labelledby="oss-title">
  <div class="wrap">
    <h1 class="page-title" id="oss-title">${num('merged')} pull requests merged into projects I don’t own</h1>
    <p class="lede">They went into <span class="oss-places">${esc(places(snapshot))}</span>. Another ${num('closed')} were closed without merging, and I have reviewed ${num('reviewed')} from other people.</p>

    <fieldset class="oss-filter" disabled>
      <legend class="sr">Which pull requests to show</legend>
      ${Object.entries(FILTERS).map(([k, [label]], i) => `<label><input type="radio" name="oss-filter" value="${k}"${i ? '' : ' checked'}>${k === 'all' ? '' : key(k === 'reviewed' ? 'open' : k, k === 'reviewed')}<span>${label}</span> ${num(k)}</label>`).join('')}
    </fieldset>
    <p class="oss-note">${note('all')}</p>
    <div class="oss-chart" data-filter="all">${chart(layout(snapshot, 1248))}</div>

    <div class="oss-split">
      <div class="oss-picks">
        <h3>Four fixes to start with</h3>
        <ol>${picks.map(([pr, name, text]) => `
          <li><a href="${esc(pr.url)}">${name}</a><p>${text}</p><p class="when">${esc(phrase(pr))}</p></li>`).join('')}
        </ol>
      </div>
      <div class="oss-list">
        <h3 aria-live="polite">${heading('all')}</h3>
        <ul>${rows(latest(snapshot.authored).slice(0, PREVIEW))}</ul>
        <button type="button" class="oss-more" hidden></button>
        <p class="oss-stamp"><span>${stamp(snapshot.updated)}</span> <a href="https://github.com/search?type=pullrequests&amp;q=${encodeURIComponent(`${QUERIES.authored} is:closed`)}">Run the same search on GitHub</a></p>
      </div>
    </div>
  </div>
</section>`
}
