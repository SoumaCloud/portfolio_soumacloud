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
import { setupTheme } from './theme.js'
import { setupMode } from './mode.js'
import { follow } from './cursor.js'

const root = document.documentElement, stage = document.querySelector('#stage'), $ = s => document.querySelector(s)
const still = matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp = (x, a = 0, b = 1) => Math.min(Math.max(x, a), b)
const ease = (x, a = 0, b = 1) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }

setupTheme($('.switch'))
setupMode($('.mode'), $('#agent'))
follow()
import.meta.glob('./sections/*.css', { eager: true })
for (const m of Object.values(import.meta.glob('./sections/*.client.js', { eager: true }))) m.mount(document)

for (const el of document.querySelectorAll('[data-seen]')) new IntersectionObserver(([e], io) => { if (e.isIntersecting) { el.classList.add('seen'); io.disconnect() } }, { threshold: .5 }).observe(el)

// Sentences become words, so each can arrive on its own (site.css)
if (!still) for (const p of document.querySelectorAll('.chapter:not(.chapter-end) .lede')) {
  const words = p.textContent.trim().split(/\s+/); p.classList.add('words')
  p.replaceChildren(...words.flatMap((w, i) => { const el = document.createElement('i'); el.textContent = w; el.style.setProperty('--i', (i / words.length).toFixed(3)); return [el, ' '] }))
}

// The menu: down folds it, up opens it
let edge = 0, tight = false
addEventListener('scroll', () => {
  const y = scrollY
  edge = tight ? Math.max(edge, y) : Math.min(edge, y)
  if (Math.abs(y - edge) > 48 || y < 90) { tight = y > edge && y >= 90; edge = y; root.classList.toggle('tight', tight) }
}, { passive: true })

const poster = root.classList.contains('is-poster'), home = root.classList.contains('is-home')
const lenis = still || (poster && !home) ? null : new Lenis({ anchors: true, lerp: .09 })
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), GOLD = rgb('#ffb12e')

// Where the figure stands in each chapter. x, y: his head on screen. k: size. sun: from his head, in drawing units, with r its radius.
// show: how much of the dust. dim: how much of him. hz: height of the mist.
const poses = {
  hero:   { x: .50, y: .355, k: 1, sx: -34, sy: -6, r: 200, show: 1, dim: 1, hz: .84 },
  avents: { x: .79, y: .42, k: 1.08, sx: 96, sy: -92, r: 168, show: 0, dim: 1, hz: 1.1 },
  baid:   { x: .79, y: .42, k: 1.06, sx: -168, sy: 54, r: 132, show: 0, dim: 1, hz: 1.1 },
  work:   { x: .80, y: .42, k: 1.12, sx: -70, sy: -120, r: 150, show: 0, dim: 1, hz: 1.1 },
  oss:    { x: .77, y: .42, k: 1.02, sx: 120, sy: -70, r: 140, show: 0, dim: 1, hz: 1.1 },
  skills: { x: .23, y: .42, k: 1.08, sx: 150, sy: 40, r: 132, show: 0, dim: 1, hz: 1.1 },
  play:   { x: .80, y: .42, k: 1.04, sx: -30, sy: 10, r: 190, show: 0, dim: 1, hz: 1.1 },
  end:    { x: .50, y: .33, k: .92, sx: 0, sy: -4, r: 226, show: 1, dim: 1, hz: .80 }
}
const narrow = { x: .5, y: .30, k: 1 }, behind = { x: .60, y: .27, k: .96, dim: .38, show: 0, glow: .26 }   // on a phone he stays behind the text

for (const v of document.querySelectorAll('[data-hover]')) {
  const box = v.closest('a')
  if (still) continue
  for (const on of ['pointerenter', 'focus']) box.addEventListener(on, () => v.play().catch(() => {}))
  for (const off of ['pointerleave', 'blur']) box.addEventListener(off, () => v.pause())
}

async function start() {
  const small = innerWidth < 860
  const ring = $('.ring-cards') && createRing($('.ring-cards'), still)
  // The opening needs its pictures first. If they are slow, the page starts without it.
  const pictures = [...document.querySelectorAll('.card img')].map(i => i.src).flatMap((src, i) => i % 3 === 2 ? [src, ['/work/baid-site.webp', '/work/clobber-graph.webp', '/boy.webp'][i / 3 | 0]] : [src])
  const reel = root.classList.contains('opening') ? Promise.race([createOpening($('#frost'), $('.greeting'), pictures), new Promise(done => setTimeout(done, 3000))]).catch(e => console.warn('No opening film.', e)) : null
  // Everything is prepared side by side in the background
  const [sky, dust, boy, ice, film] = await Promise.all([createSky($('#sky')), createDust($('#far'), $('#near'), small ? 2600 : 6000), poster ? createBoy($('#boy')) : null, $('.greeting') && createIce($('.greeting')), reel])
  if (!film) root.classList.remove('opening')
  const orbs = [...document.querySelectorAll('.orb')].map((el, i, all) => ({ el, at: i / all.length * Math.PI * 2 })); let held = false
  for (const { el } of orbs) for (const [on, off] of [['pointerenter', 'pointerleave'], ['focusin', 'focusout']]) { el.addEventListener(on, () => { held = true }); el.addEventListener(off, () => { held = false }) }
  const s = { w: 0, h: 0, t: still ? 12 : 0, rise: 1, glow: 1, mx: -999, my: -999, spin: still ? .3 : 0, roll: -.14, write: 9, leave: 1, show: 1, day: 0, tear: 0, pen: [0, 1], r1: [1, 1], r2: [1, 1], tint: root.dataset.color ? rgb(root.dataset.color) : [...GOLD] }
  let opening = root.classList.contains('opening'), began = 0, last = 0, nextTear = 9, tearAt = -9, horizon = 0, nameTop = 0, room = 9999, sun, unit = 1, scrolled = scrollY, chapter = 0, lit = null, from = null
  try { from = JSON.parse(sessionStorage.sun ?? 'null') } catch {}
  const chapters = [...document.querySelectorAll('[data-pose]')].map(el => ({ el, top: 0, pose: null })), bands = [...document.querySelectorAll('.band')]
  if (poster && !chapters.length) chapters.push({ top: 0, pose: null })

  function layout() {
    s.w = innerWidth; s.h = stage.offsetHeight
    if (poster) {
      unit = $('.boy').offsetWidth / box[0]
      chapters.forEach((c, i) => {
        const name = c.el?.dataset.pose ?? 'hero', edge = name === 'hero' || name === 'end'
        c.top = c.el ? c.el.offsetTop : 0
        c.pose = small ? { ...poses[name], glow: 1, ...(edge ? narrow : behind) } : { ...poses[name], glow: 1 }
      })
      boy.resize()
    } else {
      const [x, y, r] = small ? [.76, .135, .078] : stage.dataset.sun.split(',').map(Number)
      sun = [x * s.w, y * s.h, r * Math.min(s.h, s.w * 1.1)]
      horizon = s.h * 3   // no mist behind reading text
    }
    sky.resize(s.w, s.h); dust.resize(s.w, s.h); ice?.resize()
    nameTop = 0; room = 9999
    if (small && home) { const el = $('.greeting'); let y = -16; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; room = y - $('.card').offsetHeight / 2 }      // the project in front stays clear of the name
    if (ice) { nameTop = $('.greeting').offsetHeight * .3; for (let e = $('.greeting'); e; e = e.offsetParent) nameTop += e.offsetTop }
    if (opening) { write(); film?.resize(s.w, s.h) }
  }

  // Each chapter hands over to the next while its top edge crosses the lower part of the screen
  function stand() {
    let p = chapters[0].pose, now = 0
    for (let i = 1; i < chapters.length; i++) {
      const t = ease((scrollY + s.h * .92 - chapters[i].top) / (s.h * .62)), q = chapters[i].pose
      if (t > .5) now = i
      if (t > 0) p = Object.fromEntries(Object.keys(p).map(k => [k, p[k] + (q[k] - p[k]) * t]))
    }
    chapter = now
    return p
  }

  // The project nearest the middle of the screen fills with its colour, and so does the light
  function light() {
    const mid = s.h * .5; let best = null, gap = s.h * .34
    if (bands.length && bands[0].getBoundingClientRect().top < s.h && bands.at(-1).getBoundingClientRect().bottom > 0)
      for (const b of bands) { const r = b.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - mid); if (d < gap) { gap = d; best = b } }
    best = bands.find(b => b.matches(':hover, :focus-visible')) ?? best
    if (best !== lit) { lit?.classList.remove('lit'); best?.classList.add('lit'); lit = best }
    const own = root.dataset.ooze ? '#ff5a24' : lit?.dataset.color ?? chapters[chapter].el?.dataset.color ?? root.dataset.color, to = own ? rgb(own) : GOLD
    s.tint = s.tint.map((v, i) => v + (to[i] - v) * (still ? 1 : .07))
  }

  // Sample the written name so the dust can leave from the letters themselves
  function write() {
    const el = $('.greeting'), css = getComputedStyle(el)
    el.style.setProperty('--dy', '0px')
    const r = el.getBoundingClientRect(), dy = s.h * .47 - r.top - r.height / 2
    el.style.setProperty('--dy', `${dy}px`)
    const c = Object.assign(document.createElement('canvas'), { width: Math.ceil(r.width), height: Math.ceil(r.height) }), g = c.getContext('2d', { willReadFrequently: true })
    pen(g, css)
    g.fillText(el.textContent, r.width / 2, r.height / 2)
    const d = g.getImageData(0, 0, c.width, c.height).data, ink = [], out = new Float32Array(dust.count * 2)
    for (let i = 3; i < d.length; i += 4) if (d[i] > 90) ink.push((i - 3) / 4)
    for (let i = 0; i < dust.count; i++) { const p = ink[Math.random() * ink.length | 0]; out[i * 2] = r.left + p % c.width; out[i * 2 + 1] = r.top + dy + Math.floor(p / c.width) }
    s.pen = [r.left, r.width]; dust.setText(out)
  }

  function finish() {
    if (!opening) return
    opening = false
    root.classList.add('revealed'); root.classList.remove('opening', 'settling')
    s.write = 9; s.leave = 1; s.show = 1; s.rise = 1; $('#frost')?.remove()
  }

  const $boy = $('#boy')
  function frame(now) {
    if (!still) requestAnimationFrame(frame)
    if (opening && scrollY) scrollTo({ top: 0, behavior: 'instant' })      // after a reload the browser wants to go back down
    lenis?.raf(now)
    began ||= now
    const age = (now - began) / 1000, dt = Math.min((now - last) / 1000, .05); last = now
    // On inner pages the sky is the top of the page: it scrolls away with it
    const gone = poster ? 0 : scrollY
    stage.style.visibility = gone > s.h ? 'hidden' : ''
    if (gone > s.h || root.dataset.mode === 'agent') return
    if (!still) s.t += dt
    s.day = root.dataset.theme === 'light' ? 1 : 0

    if (opening) {
      s.write = ease(age, 1.75, 3.0) * 1.25
      s.leave = clamp((age - 3.3) / 2.2); s.show = ease(age, 3.6, 5.2)
      s.rise = Math.sqrt(ease(age, 3.2, 5.4))
      if (age > 3.2) root.classList.add('settling')
      if (age > 4.5) root.classList.add('revealed')
      if (age > 5.8) finish()
    }
    // Scrolling turns the universe
    const moved = scrollY - scrolled; scrolled = scrollY
    if (!still && !held) s.spin += dt * (home ? .14 : .05) + moved * .0011
    let pose, u = unit, lean = [0, 0]
    if (poster) {
      pose = stand(); u = unit * pose.k; light()
      const x = pose.x * s.w, y = pose.y * s.h
      sun = [x + pose.sx * u, y + pose.sy * u, pose.r * u]; horizon = pose.hz * s.h
      const wide = small ? .425 : .42
      s.r2 = [Math.min(s.w * wide, s.h * .80) * pose.k, s.h * (small ? .20 : .185) * pose.k]; s.r1 = [s.r2[0] * (small ? .70 : .41), s.r2[1] * .68]
      s.cx = x; s.cy = Math.min(y + (small ? 58 : 84) * u, room - s.r2[1]); lean = [x, y]             // the rings circle his chest, so nothing crosses his face
    } else { s.r1 = [sun[2] * 1.75, sun[2] * .42]; s.r2 = [sun[2] * 2.7, sun[2] * .72] }

    // The sun travels from where the last page left it
    const go = from && !still ? ease(age, 0, 1.5) : 1, mix = (a, b) => a + (b - a) * go
    s.sx = from ? mix(from[0] * s.w, sun[0]) : sun[0]
    s.sy = (from ? mix(from[1] * s.h, sun[1]) : sun[1]) + (opening ? (1 - ease(age, 3.1, 5.3)) * s.h * .34 : 0) - gone
    s.sr = from ? mix(from[2] * s.h, sun[2]) : sun[2]
    s.horizon = horizon - gone
    if (!poster) { s.cx = s.sx; s.cy = s.sy }
    if (poster && !opening) { s.show = pose.show; s.glow = pose.glow }

    if (s.t > nextTear) { tearAt = s.t; nextTear = s.t + 14 + Math.random() * 10 }
    const tear = s.t - tearAt
    s.tear = still ? 0 : tear < .5 ? Math.sin(tear / .5 * Math.PI) * .4 : 0

    sky.render(s); dust.render(s)
    if (boy) {
      s.foot = nameTop ? (nameTop + scrollY * 1.5 - lean[1]) / u : 9999      // on white his coat fades out where the name begins
      $boy.style.transform = `translate3d(${(lean[0] - (head[0] + 60) * unit).toFixed(1)}px,${(lean[1] - (head[1] + 60) * unit).toFixed(1)}px,0) scale(${pose.k.toFixed(4)})`
      $boy.style.opacity = (pose.dim * (s.day && pose.dim < 1 ? .32 : 1)).toFixed(3)
      boy.render(s, [(s.sx - lean[0]) / u, (s.sy - lean[1]) / u, s.sr / u])
    }
    if (ice && scrollY < s.h) ice.render(s)
    if (opening) {
      const settle = ease(age, .1, 2.15)
      film.render(s, { page: 25 * (1 - (1 - clamp(age / 2.9)) ** 1.6), zoom: Math.exp(4.5 * (1 - settle) ** 1.25), reel: 1 - ease(age, 2.3, 3.1), bars: 1 - ease(age, 3.4, 4.9), grow: ease(age, 1.5, 3.2), melt: ease(age, 3.3, 5.3) })
    }
    // The options belong to the first screen and drift off with it
    const near = home ? 1 - ease(scrollY / s.h, .12, .5) : 1
    root.classList.toggle('adrift', near === 0)
    if (near) {
      const c = Math.cos(s.roll), n = Math.sin(s.roll)
      const place = (a, [rx, ry]) => { const x = Math.cos(a) * rx, y = Math.sin(a) * ry; return [s.cx + x * c - y * n, s.cy + x * n + y * c, Math.sin(a)] }
      // The glass tabs keep to the inner ring, clear of the pictures below
      if (!small) for (const { el, at } of orbs) {
        const [x, y, depth] = place(at + .3 + s.spin, s.r1)
        el.style.transform = `translate3d(${x.toFixed(1)}px,${(y - s.r2[1] * .36).toFixed(1)}px,0) scale(${(.88 + depth * .14).toFixed(3)})`
        el.style.zIndex = depth > 0 ? 5 : 1
        if (!opening) el.style.opacity = near < 1 ? near.toFixed(3) : ''
      }
      // On a wide screen a project comes forward beside him, on a phone in front of him
      ring?.render(dt, small ? Math.PI / 2 : .70, a => place(a, s.r2), small ? .34 : .36, opening ? 1 : near)
    }
  }

  addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { s.mx = e.clientX; s.my = e.clientY } }, { passive: true })
  document.addEventListener('pointerleave', () => { s.mx = s.my = -999 })
  addEventListener('pointerdown', () => { if (opening) finish() }, { passive: true })
  addEventListener('keydown', finish)
  addEventListener('wheel', finish, { passive: true })
  // Pressing the name, or Home, on the home page plays the opening again
  if (home) for (const el of document.querySelectorAll('.dock-name, .dock-home')) el.addEventListener('click', () => { try { sessionStorage.again = 1 } catch {} })
  addEventListener('pagehide', () => { sessionStorage.sun = JSON.stringify([sun[0] / s.w, sun[1] / s.h, sun[2] / s.h]) })
  root.classList.add('live')
  if (ice) root.classList.add('iced')
  layout()
  setupGlass($('.dock'))   // after 'live': the rings have no size before it
  let width = innerWidth
  // Text and pictures that arrive late move the chapters
  if (home) new ResizeObserver(() => chapters.forEach(c => { c.top = c.el.offsetTop })).observe($('main'))
  addEventListener('resize', () => { if (innerWidth !== width || !small) { width = innerWidth; layout(); if (still) frame(0) } })
  addEventListener('themechange', () => { if (still) frame(0) })
  if (still) { frame(0); addEventListener('scroll', () => frame(0), { passive: true }) } else requestAnimationFrame(frame)
}

// The name is measured in its own typeface, so the font comes first
document.fonts.load('800 80px "Mona Sans Variable"', 'Soumadip').then(start).catch(e => {
  console.warn('No WebGL scene, showing the plain poster.', e)
  root.classList.remove('opening', 'live', 'iced'); root.classList.add('flat')
})
