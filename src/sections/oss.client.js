import { QUERIES, count, finished, merge, search } from '../oss-data.js'
import { PREVIEW, chart, heading, latest, layout, note, phrase, places, rows, select, snapshot, stamp } from './oss.js'

const STEP = 6        // px between points on a waterline
const FALL = 420, SINK = 750, RAIN = 1500
const clamp = (x, a, b) => Math.min(Math.max(x, a), b)

export function mount(root) {
  const $ = s => root.querySelector(s)
  const box = $('.oss-chart'), filters = $('.oss-filter'), more = $('.oss-more')
  if (!box) return
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  let data = snapshot, filter = 'all', expanded = false
  let lanes = [], dots = [], svg, hit, active = null, running = 0, rainAt = 0, ripple = 0

  const tip = document.createElement('div')
  tip.className = 'oss-tip glass'; tip.setAttribute('aria-hidden', 'true')
  tip.append(document.createElement('strong'), document.createElement('span'))

  // ---- Chart ----
  function draw() {
    const l = layout(data, Math.round(box.clientWidth))
    const bleed = Math.ceil(box.getBoundingClientRect().left)
    box.innerHTML = chart(l, bleed)
    svg = box.firstElementChild
    svg.insertAdjacentHTML('beforeend', `<a class="hit" tabindex="-1"><circle r="${l.r + 5}"/></a>`)
    hit = svg.lastElementChild
    box.append(tip)
    const groups = [...svg.querySelectorAll('.lane')], n = Math.ceil((l.width + bleed * 2) / STEP) + 1
    lanes = l.lanes.map((lane, i) => ({
      ...lane, width: l.width, bleed, h: new Float32Array(n), v: new Float32Array(n),
      surface: groups[i].querySelector('.surface'), water: groups[i].querySelector('.water')
    }))
    dots = [...svg.querySelectorAll('.dot')].map(el => {
      const [i, j] = el.dataset.dot.split('.'), d = l.lanes[i].dots[j]
      return { ...d, el, lane: lanes[i], cell: Math.round((d.x + bleed) / STEP), delay: d.x / l.width * RAIN + (d.row * 137 % 220), splashed: false }
    })
    show(null)
  }

  const visible = d => filter === 'reviewed' ? d.theirs : !d.theirs && (filter === 'all' || d.pr.state === filter)

  function show(d, fromKeys) {
    if (d === active && d) return
    active = d
    tip.classList.toggle('on', !!d); hit.classList.toggle('on', !!d); hit.classList.toggle('key', !!fromKeys)
    // One tab stop for the whole chart: the current drop, or the newest one
    for (const k of dots) k.el.setAttribute('tabindex', -1)
    const stop = d ?? dots.filter(visible).sort((a, b) => b.pr.created.localeCompare(a.pr.created))[0]
    stop?.el.setAttribute('tabindex', 0)
    if (!d) return
    const y = d.lane.y + d.y
    hit.setAttribute('transform', `translate(${d.x} ${y})`); hit.setAttribute('href', d.pr.url); hit.setAttribute('aria-label', d.pr.title)
    tip.firstChild.textContent = d.pr.title; tip.lastChild.textContent = phrase(d.pr)
    tip.style.left = `${clamp(d.x - tip.offsetWidth / 2, 0, d.lane.width - tip.offsetWidth)}px`
    tip.style.top = `${y - tip.offsetHeight - 18}px`
  }

  function point(e) {
    const r = box.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top
    let near = null, best = e.pointerType === 'touch' ? 34 : 22
    for (const d of dots) if (visible(d)) {
      const gap = Math.hypot(d.x - x, d.lane.y + d.y - y)
      if (gap < best) { best = gap; near = d }
    }
    show(near)
    if (still || e.type !== 'pointermove') return
    for (const lane of lanes) {
      const force = Math.exp(-(((y - lane.y) / 46) ** 2)) * clamp(Math.hypot(e.movementX, e.movementY) * .05, 0, 1.1)
      if (force > .03) push(lane, (x + lane.bleed) / STEP, force * (e.movementY < 0 ? -1 : 1))
    }
  }

  box.addEventListener('pointermove', point)
  // On touch the first tap only shows a drop, the second one opens it
  let firstTap = false
  box.addEventListener('pointerdown', e => { const before = active; point(e); firstTap = e.pointerType === 'touch' && active !== before })
  box.addEventListener('click', e => { if (firstTap) e.preventDefault() })
  document.addEventListener('pointerdown', e => { if (!box.contains(e.target)) show(null) })
  box.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch' && !box.contains(document.activeElement)) show(null) })
  box.addEventListener('focusin', e => { const d = dots.find(k => k.el === e.target); if (d) show(d, true) })
  box.addEventListener('focusout', () => show(null))
  box.addEventListener('keydown', e => {
    if (e.key === 'Escape') return show(null)
    if (!active || !/^Arrow/.test(e.key)) return
    e.preventDefault()
    const seen = dots.filter(visible), dir = /Right|Down/.test(e.key) ? 1 : -1
    let next
    if (/Left|Right/.test(e.key)) {
      const row = seen.filter(d => d.lane === active.lane).sort((a, b) => a.x - b.x || a.y - b.y)
      next = row[row.indexOf(active) + dir]
    } else {
      const order = lanes.filter(l => seen.some(d => d.lane === l)), lane = order[order.indexOf(active.lane) + dir]
      next = seen.filter(d => d.lane === lane).sort((a, b) => Math.abs(a.x - active.x) - Math.abs(b.x - active.x))[0]
    }
    next?.el.focus()
  })

  // ---- Water: one spring per point on each line, pushed by falling drops and by the pointer ----
  function push(lane, at, force) {
    const c = Math.round(at)
    for (let i = -3; i <= 3; i++) if (lane.v[c + i] !== undefined) lane.v[c + i] += force * Math.exp(-i * i / 4)
    ripple = 1
    running ||= requestAnimationFrame(frame)
  }

  function frame(now) {
    ripple = 0
    for (const { h, v, bleed, below, surface, water } of lanes) {
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < h.length; i++) v[i] = (v[i] + .22 * ((h[i - 1] ?? h[i]) + (h[i + 1] ?? h[i]) - 2 * h[i]) - .012 * h[i]) * .975
        for (let i = 0; i < h.length; i++) { h[i] = clamp(h[i] + v[i], -9, 9); ripple = Math.max(ripple, Math.abs(h[i]), Math.abs(v[i])) }
      }
      let line = `M${-bleed} ${h[0].toFixed(2)}`
      for (let i = 1; i < h.length; i++) line += `L${i * STEP - bleed} ${h[i].toFixed(2)}`
      surface.setAttribute('d', line); water.setAttribute('d', `${line}V${below}H${-bleed}Z`)
    }
    let raining = false
    for (const d of dots) {
      let y = d.y, stretch = 1, alpha = ''
      const t = rainAt ? now - rainAt - d.delay : Infinity
      if (t < FALL + SINK) {
        raining = true
        const land = d.y < 0 ? d.y : 0, f = clamp(t / FALL, 0, 1), s = clamp((t - FALL) / SINK, 0, 1)
        y = t < FALL ? land - 90 * (1 - f * f) : land + (d.y - land) * (1 - (1 - s) ** 3)
        stretch = t < FALL ? 1 + f * .55 : 1
        alpha = clamp(t / 140, 0, 1)
        if (t >= FALL && !d.splashed) { d.splashed = true; if (!d.theirs) push(d.lane, d.cell, .55) }
      }
      y += d.lane.h[d.cell] * Math.exp(-d.row * .35)
      d.el.style.opacity = alpha
      if (d === active) hit.setAttribute('transform', `translate(${d.x} ${(d.lane.y + y).toFixed(2)})`)
      d.el.setAttribute('transform', `translate(${d.x} ${y.toFixed(2)})${stretch > 1 ? ` scale(${(1 / stretch).toFixed(2)} ${stretch.toFixed(2)})` : ''}`)
    }
    running = raining || ripple > .02 ? requestAnimationFrame(frame) : 0
  }

  // ---- Filter and list ----
  function list() {
    const prs = latest(select(data, filter))
    $('.oss-list h3').textContent = heading(filter)
    $('.oss-list ul').innerHTML = rows(expanded ? prs : prs.slice(0, PREVIEW))
    more.hidden = prs.length <= PREVIEW
    more.textContent = expanded ? 'Show fewer' : `Show all ${prs.length}`
  }

  filters.disabled = false
  filters.addEventListener('change', e => {
    filter = box.dataset.filter = e.target.value
    $('.oss-note').textContent = note(filter)
    expanded = false
    show(null); list()
  })
  more.addEventListener('click', () => {
    expanded = !expanded
    list()
    if (!expanded) more.scrollIntoView({ block: 'center' })
  })

  // ---- Live numbers ----
  function update(fresh) {
    data = { ...fresh, authored: finished(fresh.authored) }
    for (const [k, n] of Object.entries(count(data))) for (const el of root.querySelectorAll(`.oss [data-n=${k}]`)) el.textContent = n
    $('.oss-places').textContent = places(data)
    $('.oss-stamp span').textContent = stamp(data.updated)
    draw(); list()
  }

  async function refresh() {
    const saved = sessionStorage.getItem('oss')
    if (saved) return update(JSON.parse(saved))
    // shortcut: reads the 100 most recently changed of each; older changes wait for the next snapshot, so run tools/sync-oss.mjs now and then
    const [mine, reviewed] = await Promise.all([search(QUERIES.authored), search(QUERIES.reviewed)])
    const fresh = { updated: new Date().toISOString(), authored: merge(data.authored, mine.prs), reviewed: merge(data.reviewed, reviewed.prs) }
    update(fresh)
    sessionStorage.setItem('oss', JSON.stringify(fresh))
  }

  box.classList.add('oss-live')
  draw(); list()
  let width = box.clientWidth
  new ResizeObserver(() => { if (box.clientWidth !== width) { width = box.clientWidth; draw() } }).observe(box)

  new IntersectionObserver((es, io) => {
    if (!es.some(e => e.isIntersecting)) return
    io.disconnect()
    refresh().catch(() => {}) // offline or rate limited: the snapshot stays
  }, { rootMargin: '900px' }).observe(box)

  // Rain once. Drops are hidden only between the chart's first pixel and the moment it is properly in view.
  if (!still) new IntersectionObserver((es, io) => {
    const e = es.at(-1)
    if (e.intersectionRatio >= .2) {
      io.disconnect()
      box.classList.remove('waiting')
      rainAt = performance.now()
      running ||= requestAnimationFrame(frame)
    } else box.classList.toggle('waiting', e.isIntersecting)
  }, { threshold: [0, .2] }).observe(box)
}
