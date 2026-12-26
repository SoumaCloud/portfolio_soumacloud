import './tokens.css'
import './base.css'
import './glass.css'
import './site.css'
import Lenis from 'lenis'
import { createSky } from './sky.js'
import { createDust } from './dust.js'
import { box, createBoy, head } from './boy.js'
import { setupGlass } from './glass.js'
import { createIce, createOpening, pen } from './ice.js'
import { createRing } from './ring.js'
import { createOrbit, towards } from './planet.js'
import { follow } from './cursor.js'
import { setupTheme } from './theme.js'
import { setupMode } from './mode.js'

const root = document.documentElement, stage = document.querySelector('#stage'), $ = s => document.querySelector(s)
const still = document.documentElement.classList.contains('still')
const clamp = (x, a = 0, b = 1) => Math.min(Math.max(x, a), b)
const ease = (x, a = 0, b = 1) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }

setupTheme($('.switch'))
setupMode($('.mode'), $('#agent'))
if (!still) follow()
import.meta.glob('./sections/*.css', { eager: true })
for (const m of Object.values(import.meta.glob('./sections/*.client.js', { eager: true }))) m.mount(document)

for (const el of document.querySelectorAll('[data-seen]')) new IntersectionObserver(([e], io) => { if (e.isIntersecting) { el.classList.add('seen'); io.disconnect() } }, { threshold: .5 }).observe(el)

// Sentences become words, so each can arrive on its own (site.css)
if (!still) for (const p of document.querySelectorAll('.chapter:not(.chapter-end) :is(h2, .lede)')) {
  p.classList.add('words')
  for (const run of [p, ...p.children].flatMap(el => [...el.childNodes]).filter(n => n.nodeType === 3))
    run.replaceWith(...run.data.split(/(\s+)/).filter(Boolean).map(w => w.trim() ? Object.assign(document.createElement('i'), { textContent: w }) : ' '))
  p.querySelectorAll('i').forEach((el, i, all) => el.style.setProperty('--i', (i / all.length).toFixed(3)))
}

// The menu: down folds it, up opens it
let edge = 0, tight = false
addEventListener('scroll', () => {
  const y = scrollY
  edge = tight ? Math.max(edge, y) : Math.min(edge, y)
  if (Math.abs(y - edge) > 48 || y < 90) { tight = y > edge && y >= 90; edge = y; root.classList.toggle('tight', tight) }
}, { passive: true })

const poster = root.classList.contains('is-poster'), home = root.classList.contains('is-home')
const lenis = still || (poster && !home) ? null : new Lenis({ anchors: true, duration: 1.1, respectReducedMotion: false })
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), ORANGE = rgb('#f58a36')

// Where the figure stands in each chapter. x, y: his head on screen. k: size. sun: from his head, in drawing units, with r its radius.
// show: how much of the dust. dim: how much of him. hz: height of the water.
const poses = {
  hero:   { x: .50, y: .355, k: 1, sx: -34, sy: -6, r: 200, show: 1, dim: 1, hz: .70 },
  avents: { x: .79, y: .42, k: 1.08, sx: 96, sy: -92, r: 168, show: 0, dim: 1, hz: .93 },
  baid:   { x: .79, y: .42, k: 1.06, sx: -168, sy: 54, r: 132, show: 0, dim: 1, hz: .93 },
  work:   { x: .80, y: .42, k: 1.12, sx: -70, sy: -120, r: 150, show: 0, dim: 1, hz: .93 },
  oss:    { x: .77, y: .42, k: 1.02, sx: 120, sy: -70, r: 140, show: 0, dim: 1, hz: .93 },
  skills: { x: .23, y: .42, k: 1.08, sx: 150, sy: 40, r: 132, show: 0, dim: 1, hz: .93 },
  play:   { x: .80, y: .42, k: 1.04, sx: -30, sy: 10, r: 190, show: 0, dim: 1, hz: .93 },
  end:    { x: .50, y: .33, k: .92, sx: 0, sy: -4, r: 226, show: 1, dim: 1, hz: .66 }
}
const WORLD = [...document.querySelectorAll('.tile[data-world]')].map(el => [el.dataset.world, rgb(el.dataset.color)])
const narrow = { x: .5, y: .30, k: 1 }, behind = { x: .60, y: .27, k: .96, dim: .38, show: 0, glow: .26 }   // on a phone he stays behind the text

for (const v of document.querySelectorAll('[data-hover]')) {
  const box = v.closest('a')
  if (still) continue
  for (const on of ['pointerenter', 'focus']) box.addEventListener(on, () => v.play().catch(() => {}))
  for (const off of ['pointerleave', 'blur']) box.addEventListener(off, () => v.pause())
}

// A project picture comes alive while someone looks at it: in a pane when it is in view, in the list when its row is lit.
// The loop starts and ends on the picture, so it can take the picture's place without a jump.
if (!still && !navigator.connection?.saveData) for (const img of document.querySelectorAll('main img[src*="/work/art-"]')) {
  let film
  const play = () => {
    if (!film) {
      film = Object.assign(document.createElement('video'), { className: 'film', muted: true, loop: true, playsInline: true, src: img.src.replace(/(-s)?\.webp/, '.mp4') })
      film.setAttribute('role', 'img'); film.setAttribute('aria-label', img.alt); film.toggleAttribute('aria-hidden', !img.alt)
      film.addEventListener('playing', () => { img.replaceWith(film) }, { once: true })
    }
    film.play().catch(() => {})                       // a browser that saves power keeps the picture
  }
  const box = img.closest('.band'); let seen = false
  if (box && innerWidth < 860) continue                // five loops are too much for a phone's data
  const look = () => { if (seen && !root.classList.contains('opening') && (!box || box.matches('.lit, :hover, :focus-within'))) play(); else film?.pause() }
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; look() }, { threshold: box ? 0 : .35 }).observe(box ?? img.parentElement)
  if (!box) continue
  new MutationObserver(look).observe(box, { attributeFilter: ['class'] })
  for (const on of ['pointerenter', 'pointerleave', 'focusin', 'focusout']) box.addEventListener(on, look)
}

const SETTLE = 3.7      // seconds into the opening: the name leaves the middle of the screen for its place
async function start() {
  const small = innerWidth < 860, $sky = $('#sky'), $near = $('#near'), system = root.dataset.system !== undefined
  const ring = $('.ring-cards') && createRing($('.ring-cards'), still)
  // The opening needs its pictures first. If they are slow, the page starts without it.
  const pictures = [...document.querySelectorAll('.card img')].map(i => i.src).flatMap((src, i) => i % 3 === 2 ? [src, ['/work/baid-site.webp', '/work/clobber-graph.webp', '/boy.webp'][i / 3 | 0]] : [src])
  const reel = root.classList.contains('opening') ? Promise.race([createOpening($('#film'), $('.greeting'), pictures), new Promise(done => setTimeout(done, 7000))]).catch(e => console.warn('No opening film.', e)) : null
  // Everything is prepared side by side in the background. What is behind him shares the canvas of the sky; without him there is only that one.
  const [sky, dust, boy, ice, back, front, film] = await Promise.all([createSky($sky, poster, still, () => { if (still && root.classList.contains('live')) frame(0) }), createDust($sky, $near ?? $sky, small ? 5200 : 17000), poster ? createBoy($('#boy')) : null, $('.greeting') && createIce($('.greeting')), ring || system ? createOrbit($sky, !!ring) : null, ring ? createOrbit($near, true) : null, reel])
  if (!film) root.classList.remove('opening')
  const orbs = [...document.querySelectorAll('.orb')].map((el, i, all) => ({ el, at: i / all.length * Math.PI * 2, over: false, lit: 0 })), held = () => orbs.some(o => o.over)
  for (const orb of orbs) for (const [on, off] of [['pointerenter', 'pointerleave'], ['focusin', 'focusout']]) { orb.el.addEventListener(on, () => { orb.over = true }); orb.el.addEventListener(off, () => { orb.over = false }) }
  const s = { w: 0, h: 0, t: still ? 12 : 0, rise: 1, glow: 1, spin: still ? .3 : 0, roll: -.14, write: 9, leave: 1, show: 1, day: 0, tear: 0, moon: [0, 9], wave: [0, 0], flare: 0, hit: -99, dark: 0, gem: 0, warp: 0, far: 0, fire: 0, figure: [0, 0, 1], pen: [0, 1], r1: [1, 1], r2: [1, 1], light: [.6, .5, .6], body: null, tint: root.dataset.color ? rgb(root.dataset.color) : [...ORANGE] }
  let opening = root.classList.contains('opening'), began = 0, last = 0, nextTear = 9, tearAt = -9, horizon = 0, nameTop = 0, room = 9999, sun, unit = 1, scrolled = scrollY, chapter = 0, phase = 0, lit = null, from = null, beat = 0
  try { from = JSON.parse(sessionStorage.sun ?? 'null') } catch {}
  const chapters = [...document.querySelectorAll('[data-pose]')].map(el => ({ el, top: 0, pose: null })), bands = [...document.querySelectorAll('.band')]
  if (poster && !chapters.length) chapters.push({ top: 0, pose: null })

  // Every computer paints the scene as finely as it can keep up with. When frames come late, it takes one step down: first fewer grains and simpler glass,
  // then larger pixels, at last a new picture only every second frame. The text and the scrolling keep their full speed all the time.
  const STEPS = [[1, 1], [.80, .6], [.64, .4], [.64, .3]]
  let pace = 0, late = 0, counted = 0, idle = 1.5
  try { pace = Math.min(+sessionStorage.pace || 0, 3) } catch {}
  const fine = () => Math.max(.6, Math.min(devicePixelRatio, 1.5) * STEPS[pace][0])
  const settle = () => { root.classList.toggle('lite', pace > 0); dust.share = STEPS[pace][1] }
  function keepUp(gap) {
    if (gap > .25 || (idle -= gap) > 0) return                  // back from another tab, or still loading
    counted += gap; if (gap > .0205) late += gap
    if (counted < 1.2) return
    if (late / counted > .4 && pace < 3) { pace++; idle = .6; try { sessionStorage.pace = pace } catch {} settle(); layout() }
    counted = late = 0
  }

  const measure = c => { c.top = c.el ? c.el.offsetTop : 0; c.mid = c.top + (c.el ? c.el.offsetHeight : s.h) / 2 }
  function layout() {
    s.w = innerWidth; s.h = stage.offsetHeight
    if (poster) {
      unit = $('.boy').offsetWidth / box[0]
      chapters.forEach((c, i) => {
        const name = c.el?.dataset.pose ?? 'hero', edge = name === 'hero' || name === 'end'
        measure(c)
        c.pose = small ? { ...poses[name], glow: 1, ...(edge ? narrow : behind), ...(home ? {} : { show: .3 }) } : { ...poses[name], glow: 1 }
      })
      boy.resize(fine())
    } else {
      const [x, y, r] = (small ? stage.dataset.small : stage.dataset.sun).split(',').map(Number)
      sun = [x * s.w, y * s.h, r * Math.min(s.h, s.w * 1.1)]
      horizon = s.h * 3   // no water behind reading text
    }
    sky.resize(s.w, s.h, fine()); dust.resize(s.w, s.h, fine()); if (opening) film?.resize(s.w, s.h, fine()); ice?.resize(); ring?.resize()      // the opening before the ice: it needs the finer map of the name
    nameTop = 0; room = 9999
    if (small && home) { const el = $('.greeting'); let y = -16; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; room = y - $('.card').offsetHeight / 2 }      // the project in front stays clear of the name
    if (ice) { nameTop = $('.greeting').offsetHeight * .3; for (let e = $('.greeting'); e; e = e.offsetParent) nameTop += e.offsetTop }
    if (opening) write()
  }

  // He is never quite still: while a chapter passes he rises past the sun and comes nearer
  function drift(c) {
    const d = still ? 0 : clamp((scrollY + s.h * .5 - c.mid) / s.h, -1, 1), q = c.pose
    return { ...q, x: q.x + (q.x < .4 ? 1 : q.x > .6 ? -1 : 0) * .018 * d, y: q.y - .085 * d, k: q.k * (1 + .07 * d), sx: q.sx - 34 * d, sy: q.sy + 58 * d }
  }

  // Each chapter hands over to the next while its top edge crosses the lower part of the screen
  function stand() {
    let p = drift(chapters[0]), now = 0, cross = 0
    for (let i = 1; i < chapters.length; i++) {
      const t = ease((scrollY + s.h * .98 - chapters[i].top) / (s.h * .78)), q = drift(chapters[i])
      if (t > .5) now = i
      if (t < 1) cross = Math.max(cross, t)
      if (t > 0) p = Object.fromEntries(Object.keys(p).map(k => [k, p[k] + (q[k] - p[k]) * t]))
    }
    chapter = now; phase = chapters[now].el ? clamp((scrollY + s.h * .5 - chapters[now].mid) / s.h, -1, 1) : 0
    eclipse(cross)
    return p
  }

  // The moon sinks across the sun from one chapter to the next, slowest where it covers it
  function eclipse(t) {
    const x = t * 2 - 1
    if (still || !t) { s.moon = [0, 9]; s.dark = s.gem = 0 } else cover(2.35 * Math.sign(x) * Math.abs(x) ** 1.7)
  }
  // d: how far the moon is from the middle of the sun, in radii
  function cover(d) {
    d ||= .001
    s.moon = [d * .34, d * .94]; s.dark = clamp(1 - Math.abs(d) / .5) ** 1.5; s.gem = Math.exp(-(((Math.abs(d) - .085) / .05) ** 2))
  }

  // The project nearest the middle of the screen fills with its colour, and so does the light
  function light() {
    const mid = s.h * .5; let best = null, gap = s.h * .34
    if (bands.length && bands[0].getBoundingClientRect().top < s.h && bands.at(-1).getBoundingClientRect().bottom > 0)
      for (const b of bands) { const r = b.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - mid); if (d < gap) { gap = d; best = b } }
    best = bands.find(b => b.matches(':hover, :focus-visible')) ?? best
    if (best !== lit) { lit?.classList.remove('lit'); best?.classList.add('lit'); lit = best }
    const red = root.dataset.ooze !== undefined, own = red ? '#e5504a' : lit?.dataset.color ?? chapters[chapter].el?.dataset.color ?? root.dataset.color, to = own ? rgb(own) : ORANGE, by = still ? 1 : .22
    s.tint = s.tint.map((v, i) => v + (to[i] - v) * by); s.fire += ((red ? 1 : 0) - s.fire) * by
    s.body = lit?.dataset.world ?? chapters[chapter].el?.dataset.world ?? null
  }

  // Sample the written name so the dust can leave from the letters themselves
  function write() {
    const el = $('.greeting')
    el.style.setProperty('--dy', '0px')
    const r = el.getBoundingClientRect(), dy = s.h * .47 - r.top - r.height / 2
    el.style.setProperty('--dy', `${dy}px`)
    const c = Object.assign(document.createElement('canvas'), { width: Math.ceil(r.width), height: Math.ceil(r.height) }), g = c.getContext('2d', { willReadFrequently: true })
    pen(g, el, r.width / 2, r.height / 2)
    const d = g.getImageData(0, 0, c.width, c.height).data, ink = [], out = new Float32Array(dust.count * 2)
    for (let i = 3; i < d.length; i += 4) if (d[i] > 90) ink.push((i - 3) / 4)
    for (let i = 0; i < dust.count; i++) { const p = ink[Math.random() * ink.length | 0]; out[i * 2] = r.left + p % c.width; out[i * 2 + 1] = r.top + dy + Math.floor(p / c.width) }
    s.pen = [r.left, r.width]; dust.setText(out)
  }

  function finish() {
    if (!opening) return
    opening = false
    root.classList.add('revealed'); root.classList.remove('opening', 'settling')
    s.write = 9; s.leave = 1; s.show = 1; s.rise = 1; $('#film')?.remove()
  }

  const $boy = $('#boy'), rem = parseFloat(getComputedStyle(root).fontSize)
  function frame(now) {
    if (!still) requestAnimationFrame(frame)
    if (opening && scrollY) scrollTo({ top: 0, behavior: 'instant' })      // after a reload the browser wants to go back down
    lenis?.raf(now)
    if (!still && last && pace === 3 && beat++ & 1) return
    began ||= now
    const age = (now - began) / 1000, gap = (now - last) / 1000, dt = Math.min(gap, .05); last = now
    // On inner pages the sky is the top of the page: it scrolls away with it
    const gone = poster ? 0 : scrollY
    stage.style.visibility = gone > s.h ? 'hidden' : ''
    if (gone > s.h || root.dataset.mode === 'agent') return
    if (!still) { s.t += dt; if (gap < 9) keepUp(pace === 3 ? 0 : gap) }
    s.day = root.dataset.theme === 'light' ? 1 : 0

    if (opening) {
      s.leave = clamp((age - 3.85) / 2.2); s.show = ease(age, 4.15, 5.75)
      s.rise = ease(age, 2.95, 4.05)
      if (age > SETTLE) root.classList.add('settling')
      if (age > 5.05) root.classList.add('revealed')
      if (age > 6.35) finish()
    }
    // Scrolling turns the universe
    const moved = scrollY - scrolled; scrolled = scrollY
    if (!still && !held()) s.spin += dt * (home ? .14 : .05) + moved * .0011
    s.far = scrollY; s.warp += ((still ? 0 : clamp(Math.abs(moved) / 90)) - s.warp) * .12
    let pose, u = unit, lean = [0, 0]
    if (poster) {
      pose = stand(); u = unit * pose.k; light()
      const x = pose.x * s.w, y = pose.y * s.h
      sun = [x + pose.sx * u, y + pose.sy * u, pose.r * u]; horizon = pose.hz * s.h
      const wide = small ? .425 : .42
      s.r2 = [Math.min(s.w * wide, s.h * .80) * pose.k, s.h * (small ? .20 : .185) * pose.k]; s.r1 = [s.r2[0] * (small ? .70 : .41), s.r2[1] * .68]
      s.cx = x; s.cy = Math.min(y + (small ? 58 : 84) * u, room - s.r2[1]); lean = [x, y]; s.figure = [x - head[0] * u, y - head[1] * u, u]             // the rings circle his chest, so nothing crosses his face
    } else { s.show = root.dataset.world === 'baid' ? 0 : 1; s.r1 = [sun[2] * 1.75, sun[2] * .42]; s.r2 = [sun[2] * (system ? 3.1 : 2.7), sun[2] * (system ? .98 : .72)]; s.body = root.dataset.world ?? null; phase = scrollY / s.h }
    // A planet stands in the light of a sun that is out of the picture. While its chapter passes, the light goes round it, as the phases of a moon do.
    // It comes from the side he leaves free.
    const turn = .60 + phase * .55, side = poster ? clamp(pose.sx / 50, -1, 1) : 1, long = Math.hypot(Math.cos(turn) * side * .88, .475, Math.sin(turn) * .88); s.light = [Math.cos(turn) * side * .88, .475, Math.sin(turn) * .88].map(v => v / long)

    // The sun travels from where the last page left it
    const go = from && !still ? ease(age, 0, 1.5) : 1, mix = (a, b) => a + (b - a) * go
    s.sx = from ? mix(from[0] * s.w, sun[0]) : sun[0]
    s.sy = (from ? mix(from[1] * s.h, sun[1]) : sun[1]) + (opening ? (1 - ease(age, 3.15, 5.35)) * s.h * .34 : 0) - gone
    s.sr = from ? mix(from[2] * s.h, sun[2]) : sun[2]
    if (opening) cover(2.35 * ease(age, 4.25, 6.25) ** 1.7)
    // Pressed, the sun takes one breath, flares, and lets a wave of light go
    const hit = s.t - s.hit, fresh = Math.min(hit / .14, 1)
    s.wave = hit < 6 ? [1 + 8 * (1 - Math.exp(-hit * .62)), Math.exp(-hit * .85) * fresh] : [0, 0]
    s.flare = hit < 6 ? Math.exp(-hit * 1.15) * fresh : 0
    if (hit < 6) s.sr *= 1 + .045 * Math.exp(-hit * 2.1) * Math.sin(hit * 5.6)
    s.horizon = horizon - gone
    if (!poster) { s.cx = s.sx; s.cy = s.sy; s.horizon = 1e5 }
    if (poster && !opening) { s.show = pose.show; s.glow = pose.glow }

    if (s.t > nextTear) { tearAt = s.t; nextTear = s.t + 14 + Math.random() * 10 }
    const tear = s.t - tearAt
    s.tear = still ? 0 : tear < .5 ? Math.sin(tear / .5 * Math.PI) * .4 : 0

    if (opening) film.render(s, { page: 25 * (1 - (1 - clamp(age / 3.3)) ** 1.6), near: 1 - ease(age, .1, 2.5), full: 1 - ease(age, 2.2, 3.2), reel: 1 - ease(age, 2.85, SETTLE), bars: 1 - ease(age, 3.95, 5.45) })
    if (opening && age < 2.8) return                             // the film still covers everything

    // The options belong to the first screen and drift off with it
    const near = home ? 1 - ease(scrollY / s.h, .12, .5) : 1, seen = opening ? ease(age, 5.05, 6.1) : near, facing = poster && (s.show > .01 || near > 0)
    sky.render(s); dust.render(s, 0)
    if ($near) $near.style.display = facing ? '' : 'none'
    if (facing || !poster) dust.render(s, 1)
    root.classList.toggle('adrift', near === 0)
    const c = Math.cos(s.roll), n = Math.sin(s.roll), place = (a, [rx, ry]) => { const x = Math.cos(a) * rx, y = Math.sin(a) * ry; return [s.cx + x * c - y * n, s.cy + x * n + y * c, Math.sin(a)] }
    if (home && near) {
      // The glass tabs keep to the inner ring, clear of the planets below. Each faces outwards, as if it were fixed to the ring.
      if (!small) orbs.forEach((orb, i) => {
        const a = orb.at + .3 + s.spin, [x, y0, depth] = place(a, s.r1), y = y0 - s.r2[1] * .36, k = .88 + depth * .14
        orb.lit += ((orb.over ? 1 : 0) - orb.lit) * Math.min(dt * 10, 1)
        orb.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${k.toFixed(3)})`; orb.el.style.zIndex = depth > 0 ? 5 : 1
        if (!opening) orb.el.style.opacity = near < 1 ? near.toFixed(3) : ''
        if (seen) (depth > 0 ? front : back).tab({ at: i, x, y, half: 2.4 * rem * k * (1 + .16 * orb.lit), side: (Math.cos(a) + 1) / 2, lit: .90 + .35 * orb.lit, fade: seen }, s)
      })
      // On a wide screen a project comes forward beside him, on a phone in front of him
      const planets = ring.render(dt, small ? Math.PI / 2 : .70, a => place(a, s.r2), small ? .34 : .36, opening ? 1 : near)
      if (seen) for (const p of planets.sort((a, b) => a.w - b.w)) {
        const { id, x, y, r, depth, w, edge, tint } = p, on = depth > 0 ? front : back, away = towards(x - s.cx, y - s.cy, depth), key = [-.60, .46, .65]
        if (w > .02) {                                          // the pane it stands in, and the line that is drawn round it
          const [X, Y, W, H] = p.card, f = Math.min(w * 1.4, 1) ** 2 * seen, g = 9, t = 2, all = 2 * (W + H + 4 * g); let left = ease(edge) * all
          on.box(X, Y, W, H, [.012, .011, .016], .93 * f, s)
          for (const [bx, by, bw, bh] of [[X - g, Y - g, W + 2 * g, 0], [X + W + g - t, Y - g, 0, H + 2 * g], [X + W + g, Y + H + g - t, -(W + 2 * g), 0], [X - g, Y + H + g, 0, -(H + 2 * g)]]) {
            const long = Math.abs(bw + bh), l = clamp(left, 0, long); left -= long
            if (l > 0) on.box(bw < 0 ? bx - l : bx, bh < 0 ? by - l : by, bw ? l : t, bh ? l : t, tint, Math.min(edge * 4, 1) * seen, s)
          }
        }
        on.planet({ id, x, y, r, light: away.map((v, i) => v + (key[i] - v) * w), turn: s.t * .22 + p.i, tint, fade: seen }, s)
      }
    }
    // On the page of all projects the seven of them circle the sun
    if (system) WORLD.forEach(([id, tint], i) => { const a = i / WORLD.length * 6.283 + s.spin * 1.6, [x, y, depth] = place(a, s.r2); back.planet({ id, x, y, r: sun[2] * [.17, .22, .13, .15, .12, .17, .19][i] * (.86 + depth * .14), light: towards(x - s.cx, y - s.cy, depth), turn: s.t * .3 + i, tint }, s) })

    if (boy) {
      s.foot = nameTop ? (nameTop + scrollY * 1.5 - lean[1]) / u : 9999      // on white his coat fades out where the name begins
      $boy.style.transform = `translate3d(${(lean[0] - (head[0] + 60) * unit).toFixed(1)}px,${(lean[1] - (head[1] + 60) * unit).toFixed(1)}px,0) scale(${pose.k.toFixed(4)})`
      $boy.style.opacity = (pose.dim * (s.day && pose.dim < 1 ? .32 : 1)).toFixed(3)
    }
    // He and the name take turns: the light on them changes slowly
    beat += pace === 3 ? 0 : 1
    if (boy && (still || beat & 1 || opening)) boy.render(s, [(s.sx - lean[0]) / u, (s.sy - lean[1]) / u, s.sr / u], 1 - s.dark * .8 + s.gem * .5 + s.flare * .6)
    if (ice && scrollY < s.h && (still || !(beat & 1) || opening) && !(opening && age < SETTLE)) ice.render(s)      // until then the opening draws the name
  }

  const onSun = e => !still && !opening && !e.target.closest?.('a, button, label, input, .arena, .demo') && Math.hypot(e.clientX - s.sx, e.clientY - s.sy) < s.sr * 1.25 && stage.style.visibility !== 'hidden'
  addEventListener('click', e => { if (onSun(e)) s.hit = s.t })
  addEventListener('pointermove', e => root.classList.toggle('on-sun', onSun(e)), { passive: true })
  addEventListener('pointerdown', () => { if (opening) finish() }, { passive: true })
  addEventListener('keydown', finish)
  addEventListener('wheel', finish, { passive: true })
  // Pressing the name, or Home, on the home page plays the opening again
  if (home) for (const el of document.querySelectorAll('.dock-name, .dock-home')) el.addEventListener('click', () => { try { sessionStorage.again = 1 } catch {} })
  addEventListener('pagehide', () => { sessionStorage.sun = JSON.stringify([sun[0] / s.w, sun[1] / s.h, sun[2] / s.h]) })
  root.classList.add('live')
  if (ice) root.classList.add('iced')
  settle(); layout()
  setupGlass($('.dock'), $('.mode'))   // after 'live': the rings have no size before it
  let width = innerWidth
  // Text and pictures that arrive late move the chapters
  if (home) new ResizeObserver(() => chapters.forEach(measure)).observe($('main'))
  addEventListener('resize', () => { if (innerWidth !== width || !small) { width = innerWidth; layout(); if (still) frame(0) } })
  addEventListener('themechange', () => { if (still) frame(0) })
  if (still) { frame(0); addEventListener('scroll', () => frame(0), { passive: true }) } else requestAnimationFrame(frame)
}

// Without a graphics chip, or when the browser takes it away, the page shows its still poster
const plain = e => { console.warn('No WebGL scene, showing the plain poster.', e); root.classList.remove('opening', 'settling', 'revealed', 'live', 'iced', 'adrift'); root.classList.add('flat') }
for (const c of document.querySelectorAll('#stage > canvas')) c.addEventListener('webglcontextlost', plain)
// The name is measured in its own typeface, so the font comes first
document.fonts.load('800 80px "Mona Sans Variable"', 'Soumadip').then(start).catch(plain)
