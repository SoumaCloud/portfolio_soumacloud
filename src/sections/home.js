import { readFileSync } from 'node:fs'
import { baid, picture, to, work } from '../work.js'

const oss = JSON.parse(readFileSync(new URL('../data/oss.json', import.meta.url)))
const merged = {}
for (const pr of oss.authored) if (pr.state === 'merged') { const org = pr.repo.split('/')[0]; merged[org] = (merged[org] ?? 0) + 1 }
const NAMES = { kubeflow: 'Kubeflow', 'volcano-sh': 'Volcano', OneBusAway: 'OneBusAway', nodejs: 'Node.js' }
const rows = Object.entries(merged).sort((a, b) => b[1] - a[1]), total = rows.reduce((n, r) => n + r[1], 0)

const avents = work.find(p => p.id === 'avents'), rest = work.filter(p => p !== avents)
// data-pose names where the figure stands while the chapter is on screen (see poses in main.js)
export default () => `
<section class="title" data-pose="hero" aria-label="Welcome">
  <h1 class="greeting">Hi, I am Soumadip</h1>
  <p>Backend and DevOps engineer. I build the machinery behind the screen, and I care how it looks from the inside.</p>
  <div class="cues"><a class="cue" href="#work">See the work<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M8 2v11M3.500 8.500L8 13l4.500-4.500"/></svg></a>
  <a class="cue cue-play" href="#play">Play the mini game</a></div>
</section>

<section class="chapter" id="work" data-pose="baid" data-color="${baid.color}" style="--c:${baid.color}" aria-labelledby="h-baid">
  <div class="wrap"><div class="column">
    <h2 id="h-baid">Two agents, one memory, and somebody’s work goes missing</h2>
    <p class="lede">AI agents that share a memory work from copies, and copies go stale. BAiD stands at the door. It checks every write, then flags the stale one or turns it away. This is my main project.</p>
    <a class="screen glass" href="/baid" aria-label="Open the BAiD page"><video src="/work/baid-site.mp4" poster="/work/baid-site.webp" width="1440" height="900" muted loop playsinline preload="none" aria-hidden="true" tabindex="-1" data-hover></video></a>
    <p class="go"><a class="button button-main" href="/baid">Watch BAiD catch one</a><a href="https://frothlabs.in">frothlabs.in</a></p>
  </div></div>
</section>

<section class="chapter" data-pose="avents" data-color="${avents.color}" style="--c:${avents.color}" aria-labelledby="h-avents">
  <div class="wrap"><div class="column">
    <h2 id="h-avents">I like alarms that ring before the fire</h2>
    <p class="lede">Avents is an event pipeline on Kafka. It checks, archives and scores every event, and it forecasts its own load, so the warning can arrive before the outage does.</p>
    <a class="screen glass" href="${to(avents)}" aria-label="Open the Avents page">${picture(avents, `loading="lazy" alt="${avents.alt}"`)}</a>
    <p class="go"><a class="button button-main" href="${to(avents)}">See how Avents works</a><a href="https://github.com/${avents.repo}">Read the code</a></p>
  </div></div>
</section>

<section class="chapter chapter-work" data-pose="work" aria-labelledby="h-work">
  <div class="wrap"><div class="column">
    <h2 id="h-work">Five more ideas I couldn’t leave alone</h2>
    <ul class="bands">${rest.map(p => `<li><a class="band glass" href="${to(p)}" style="--c:${p.color}" data-color="${p.color}">${picture(p, 'loading="lazy" alt=""', true)}<strong>${p.name}</strong><span>${p.say}</span></a></li>`).join('')}</ul>
  </div></div>
</section>

<section class="chapter" data-pose="oss" aria-labelledby="h-oss">
  <div class="wrap"><div class="column">
    <h2 id="h-oss">${total} of my fixes live in other people’s code</h2>
    <p class="lede">A maintainer read every one of them before it went in.</p>
    <dl class="tally">${rows.map(([org, n]) => `<div><dt>${NAMES[org] ?? org}</dt><dd><span class="squares" aria-hidden="true">${'<i></i>'.repeat(n)}</span>${n}</dd></div>`).join('')}</dl>
    <p class="go"><a class="button button-main" href="/open-source">See the pull requests</a><a href="https://github.com/SoumaCloud">GitHub</a></p>
  </div></div>
</section>

<section class="chapter" data-pose="skills" aria-labelledby="h-skills">
  <div class="wrap"><div class="column column-right">
    <h2 id="h-skills">What you get if you hire me</h2>
    <ul class="skills">
      <li><strong>Backends that run on events</strong><span>Java, Spring Boot, Go, Kafka, PostgreSQL</span></li>
      <li><strong>Getting it to production</strong><span>Docker, Kubernetes, Terraform, AWS</span></li>
      <li><strong>Knowing when it breaks</strong><span>Prometheus, Grafana, SLO alerts</span></li>
      <li><strong>Infrastructure for AI</strong><span>Kubeflow, Kthena, Bedrock, GraphRAG</span></li>
    </ul>
    <p class="go"><a class="button button-main" href="/strengths">See the proof</a><a href="/achievements">Certificates and wins</a><a href="/Soumadip-Patra-Resume.pdf" target="_blank">Résumé (PDF)</a></p>
  </div></div>
</section>

<section class="chapter chapter-play" data-pose="play" aria-labelledby="play">
  <div class="wrap"><div class="column">
    <h2 id="play">Cut the bugs, spare prod</h2>
    <p class="lede">Sweep your cursor, or a finger, through a bug to cut it. You have three lives: a missed bug costs one, and so does cutting prod. Coffee slows time.</p>
    <div class="arena" data-state="idle">
      <canvas tabindex="0" role="application" aria-label="Game board. With a keyboard, press the first letter of a block to cut it."></canvas>
      <dl class="hud"><div><dt>Score</dt><dd data-score>0</dd></div><div><dt>Best</dt><dd data-best>0</dd></div><div><dt>Lives</dt><dd><span class="sr" data-lives>3 of 3</span><span class="lives" aria-hidden="true">${'<i class="on"></i>'.repeat(3)}</span></dd></div></dl>
      <div class="gate"><p role="status"><b data-result></b><br><span data-rank></span></p><button class="glass button" type="button" data-start>Start the game</button></div>
    </div>
  </div></div>
</section>

<section class="chapter chapter-end" data-pose="end" aria-labelledby="h-end">
  <h2 id="h-end">Let’s build something that stays up</h2>
  <p>I am looking for remote backend, DevOps and platform internships. Tell me what keeps breaking.</p>
  <ul class="profiles">
    <li><a class="button button-main" href="mailto:soum23dip@gmail.com">soum23dip@gmail.com</a></li>
    <li><a class="glass button" href="https://github.com/SoumaCloud" rel="me">GitHub</a></li>
    <li><a class="glass button" href="https://www.linkedin.com/in/soumadip-patra-537632323/" rel="me">LinkedIn</a></li>
    <li><a class="glass button" href="https://x.com/SoumCloud" rel="me">@SoumCloud on X</a></li>
    <li><a class="glass button" href="/Soumadip-Patra-Resume.pdf" target="_blank">Résumé (PDF)</a></li>
  </ul>
</section>`
