const still = document.documentElement.classList.contains('still')
const wait = ms => new Promise(r => setTimeout(r, ms))

const stale = `<b>"stale_writes"</b>: [
    { "entity": "customer:acme",
      "seen": 1, "latest": 2,
      "by": "agent-b" } ]`

// Each step may send a packet, then changes what is on screen. a, b and record are [version, plan, seats]; seats and plan show the edit.
const read = { say: 'Both agents read the same record.', send: [['record', 'a', 'Read'], ['record', 'b', 'Read']], a: [1, 'Basic', 10], b: [1, 'Basic', 10] }
const upgrade = { say: 'Agent B moves the plan to Pro.', send: [['b', 'record', 'Plan: Pro']], b: [2, 'Pro', 10], record: [2, 'Pro', 10] }
const old = { say: 'Agent A adds seats and saves its whole old copy.', send: [['a', 'record', 'Basic, 25 seats', 'stale']], a: [3, 'Basic', 25], record: [3, 'Basic', 25], sinks: 'Pro' }
export const stories = {
  off: [read, upgrade, { ...old, end: 'Agent B’s change is lost, and there is no error.', reply: '200 OK\n{ "version": 3 }' }],
  report: [read, upgrade, { ...old, end: 'The write is saved, and the reply shows what it overwrote.', reply: `200 OK\n{ "version": 3,\n  ${stale} }` }],
  protect: [read, upgrade,
    { ...old, send: [['a', 'record', 'Basic, 25 seats', 'refused']], a: null, record: null, sinks: null, reply: `409 Conflict\n{ "error": {\n  "code": "stale_write",\n  ${stale} } }` },
    { say: 'Refused. Agent A reads the record again.', send: [['record', 'a', 'Read']], a: [2, 'Pro', 10] },
    { say: 'Then it writes again, from the current version.', send: [['a', 'record', 'Pro, 25 seats']], a: [3, 'Pro', 25], record: [3, 'Pro', 25], end: 'The stale write is refused, and both changes are kept.' }]
}

function setupDemo(demo) {
  const $ = s => demo.querySelector(s)
  const scene = $('.scene'), packet = $('.packet'), who = { a: $('[data-who=a]'), b: $('[data-who=b]'), record: $('.record') }
  const now = {}
  let run = 0

  function show(id, state) {
    now[id] = state
    const el = who[id], [v, plan, seats] = state ?? ['', '–', '–']
    el.querySelector('[data-plan]').textContent = plan
    el.querySelector('[data-seats]').textContent = seats
    if (id === 'record') $('[data-version]').textContent = `Version ${v}`
    for (const k of ['a', 'b']) {
      const behind = k === 'a' && now.a && now.a[0] < now.record[0]
      who[k].classList.toggle('empty', !now[k]); who[k].classList.toggle('stale', !!behind)
      who[k].querySelector('[data-note]').textContent = !now[k] ? 'Nothing read yet' : behind ? `Stale, version ${now[k][0]}` : `Has version ${now[k][0]}`
    }
  }

  async function travel([from, to, text, kind = '']) {
    const chip = packet.cloneNode()
    chip.hidden = false; chip.textContent = text; chip.className = `packet ${kind && 'stale'}`
    scene.append(chip)
    const s = scene.getBoundingClientRect(), mid = el => { const r = el.getBoundingClientRect(); return [r.x - s.x + r.width / 2, r.y - s.y + r.height / 2] }
    const place = id => id === 'record' ? who.record : who[id].querySelector('.copy')
    const [x0, y0] = mid(place(from)), [x1, y1] = mid(place(to)), dx = x1 - x0, dy = y1 - y0
    const at = (t, scale = 1) => `translate(${x0 + dx * t}px, ${y0 + dy * t}px) translate(-50%, -50%) scale(${scale})`
    // Where the packet's edge meets the guard around the record
    const g = $('.guard').getBoundingClientRect()
    const hit = 1 - Math.min((g.width + chip.offsetWidth) / 2 / Math.abs(dx || 1e-6), (g.height + chip.offsetHeight) / 2 / Math.abs(dy || 1e-6))
    const frames = kind === 'refused'
      ? [{ transform: at(0, .6), opacity: 0 }, { transform: at(0), opacity: 1, offset: .15 }, { transform: at(hit), opacity: 1, offset: .55, easing: 'ease-out' }, { transform: at(hit * .45), opacity: 1, offset: .82 }, { transform: at(hit * .4, .9), opacity: 0 }]
      : [{ transform: at(0, .6), opacity: 0 }, { transform: at(0), opacity: 1, offset: .2 }, { transform: at(.94), opacity: 1, offset: .88 }, { transform: at(1, .8), opacity: 0 }]
    if (kind === 'refused') setTimeout(() => $('.guard').animate([{ boxShadow: '0 0 0 3px #f58a36, 0 0 60px #f58a3688' }, {}], { duration: 900, easing: 'ease-out' }), 820)
    await chip.animate(frames, { duration: kind === 'refused' ? 1500 : 1050, easing: 'ease-in-out', fill: 'both' }).finished
    chip.remove()
  }

  // The overwritten value drops out of the record and sinks
  function sink(text) {
    const dd = who.record.querySelector('[data-plan]'), s = scene.getBoundingClientRect(), r = dd.getBoundingClientRect()
    const el = Object.assign(document.createElement('span'), { className: 'sunk', textContent: text })
    el.style.cssText = `right:${s.right - r.left + 14}px;top:${r.top - s.top}px`
    scene.append(el)
    el.animate([{ opacity: 1 }, { opacity: 0, transform: 'translate(-1.5rem, 12rem) rotate(-14deg)', filter: 'blur(5px)' }], { duration: 2000, easing: 'cubic-bezier(.45, .05, .8, .6)', fill: 'both' }).finished.then(() => el.remove())
  }

  async function play(mode, moving = !still) {
    const mine = ++run
    demo.dataset.mode = mode
    $('[data-guard]').textContent = { off: 'BAiD is off', report: 'BAiD reports', protect: 'BAiD protects' }[mode]
    scene.querySelectorAll('.packet:not([hidden]), .sunk').forEach(e => e.remove())
    show('record', [1, 'Basic', 10]); show('a', null); show('b', null)
    $('.reply pre').textContent = 'Nothing yet'
    for (const step of stories[mode]) {
      $('.say').textContent = step.say
      if (moving) {
        await wait(350); if (mine !== run) return
        await Promise.all(step.send.map(travel)); if (mine !== run) return
      }
      for (const id of ['record', 'a', 'b']) if (step[id]) show(id, step[id])
      if (moving && step.sinks) sink(step.sinks)
      if (step.reply) $('.reply pre').innerHTML = step.reply
      if (step.end) $('.say').textContent = step.end
      if (moving) { await wait(550); if (mine !== run) return }
    }
  }

  demo.addEventListener('change', e => play(e.target.value))
  $('.replay').addEventListener('click', () => play($('.modes :checked').value))
  if (still) $('.replay').hidden = true
  else once(scene, .6, () => run || play($('.modes :checked').value))
}

function once(el, threshold, fn) {
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); fn() } }, { threshold })
  io.observe(el)
}

function setupVideo(site) {
  const video = site.querySelector('video'), button = site.querySelector('.pause')
  let wanted = !still
  const label = () => { button.textContent = video.paused ? 'Play the recording' : 'Pause the recording' }
  button.hidden = false
  button.addEventListener('click', () => { wanted = video.paused; wanted ? video.play() : video.pause() })
  video.addEventListener('play', label); video.addEventListener('pause', label)
  new IntersectionObserver(([e]) => { e.isIntersecting && wanted ? video.play().catch(() => {}) : video.pause() }, { threshold: .35 }).observe(video)
}

export function mount(root) {
  const demo = root.querySelector('.demo')
  if (!demo) return
  setupDemo(demo)
  setupVideo(root.querySelector('.site'))
}
