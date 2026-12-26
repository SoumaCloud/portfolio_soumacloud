import { readFileSync } from 'node:fs'
import { baid, picture, to, tone, work } from '../work.js'
import { count } from '../oss-data.js'
import { profiles } from './contact.js'

const oss = JSON.parse(readFileSync(new URL('../data/oss.json', import.meta.url))), n = count(oss)
const merged = {}
for (const pr of oss.authored) { const org = pr.repo.split('/')[0]; merged[org] = (merged[org] ?? 0) + 1 }
const NAMES = { kubeflow: 'Kubeflow', 'volcano-sh': 'Volcano', OneBusAway: 'OneBusAway', nodejs: 'Node.js' }
const rows = Object.entries(merged).sort((a, b) => b[1] - a[1])

const avents = work.find(p => p.id === 'avents'), rest = work.filter(p => p !== avents)
// data-pose names where the figure stands while the chapter is on screen (see poses in main.js)
export default () => `
<section class="title" data-pose="hero" aria-label="Welcome">
  <h1 class="greeting">Hi, I am Soumadip</h1>
  <p>Independent backend and DevOps engineer.<br>I work with <mark>Java, Go, Kafka and Kubernetes</mark>.</p>
  <div class="cues"><a class="cue" href="#work">Projects<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M8 2v11M3.500 8.500L8 13l4.500-4.500"/></svg></a>
  <a class="cue cue-play" href="#play">Play a game</a></div>
</section>

<section class="chapter" id="work" data-pose="baid" data-world="baid" data-color="${baid.color}" style="${tone(baid)}" aria-labelledby="h-baid">
  <div class="wrap"><div class="column">
    <h2 id="h-baid"><mark>BAiD</mark> catches AI agents overwriting each other</h2>
    <p class="lede">When several AI agents share one memory, one of them can save an old copy over a change another just made. BAiD <mark>checks each write</mark> and reports or blocks the outdated ones. It is my main project. Two of us build it.</p>
    <a class="screen glass" href="/baid" aria-label="Open the BAiD page"><video src="/work/baid-site.mp4" poster="/work/baid-site.webp" width="1440" height="900" muted loop playsinline preload="none" aria-hidden="true" tabindex="-1" data-hover></video></a>
    <p class="go"><a class="button button-main" href="/baid">Try the demo</a><a href="https://frothlabs.in">Live site</a></p>
  </div></div>
</section>

<section class="chapter" data-pose="avents" data-world="avents" data-color="${avents.color}" style="${tone(avents)}" aria-labelledby="h-avents">
  <div class="wrap"><div class="column">
    <h2 id="h-avents"><mark>Avents</mark> monitors event streams on Kafka</h2>
    <p class="lede">It validates every event, stores it in S3 and scores it for anomalies. It also <mark>forecasts its own load</mark>, so an alert can go out before a limit is reached.</p>
    <a class="screen glass" href="${to(avents)}" aria-label="Open the Avents page">${picture(avents, `loading="lazy" alt="${avents.alt}"`)}</a>
    <p class="go"><a class="button button-main" href="${to(avents)}">How it works</a><a href="https://github.com/${avents.repo}">Code on GitHub</a></p>
  </div></div>
</section>

<section class="chapter chapter-work" data-pose="work" aria-labelledby="h-work">
  <div class="wrap"><div class="column">
    <h2 id="h-work">Other <mark>projects</mark></h2>
    <ul class="bands">${rest.map(p => `<li><a class="band glass" href="${to(p)}" style="${tone(p)}" data-world="${p.id}" data-color="${p.color}">${picture(p, 'loading="lazy" alt=""', true)}<strong>${p.name}</strong><span>${p.line}</span></a></li>`).join('')}</ul>
  </div></div>
</section>

<section class="chapter" data-pose="oss" aria-labelledby="h-oss">
  <div class="wrap"><div class="column">
    <h2 id="h-oss"><mark class="huge">${n.merged}</mark> pull requests merged in open source</h2>
    <p class="lede">Merging them <mark>closed ${n.issues} issues</mark>. I also <mark>reviewed ${n.reviewed} pull requests</mark> by other people.</p>
    <dl class="tally">${rows.map(([org, n]) => `<div style="--n:${n / rows[0][1]}"><dt>${NAMES[org] ?? org}</dt><dd><span class="beam" aria-hidden="true"></span>${n}</dd></div>`).join('')}</dl>
    <p class="go"><a class="button button-main" href="/open-source">See them all</a><a href="https://github.com/SoumaCloud">GitHub</a></p>
  </div></div>
</section>

<section class="chapter" data-pose="skills" aria-labelledby="h-skills">
  <div class="wrap"><div class="column column-right">
    <h2 id="h-skills">What I <mark>work with</mark></h2>
    <ul class="skills">
      <li><strong>Event-driven backends</strong><span>Java, Spring Boot, Go, Kafka, PostgreSQL</span></li>
      <li><strong>Deployment</strong><span>Docker, Kubernetes, Terraform, AWS</span></li>
      <li><strong>Monitoring</strong><span>Prometheus, Grafana, SLO alerts</span></li>
      <li><strong>AI infrastructure</strong><span>Kubeflow, Kthena, Bedrock, GraphRAG</span></li>
    </ul>
    <p class="go"><a class="button button-main" href="/strengths">Details and code</a><a href="/achievements">Achievements</a><a href="/Soumadip-Patra-Resume.pdf" target="_blank">Résumé (PDF)</a></p>
  </div></div>
</section>

<section class="chapter chapter-play" data-pose="play" aria-labelledby="play">
  <div class="wrap"><div class="column">
    <h2 id="play">A small <mark>game</mark></h2>
    <p class="lede">Swipe through the bugs to cut them. You have <mark>three lives</mark>. You lose one if you miss a bug or cut prod. Coffee slows everything down for a few seconds.</p>
    <div class="arena" data-state="idle">
      <canvas tabindex="0" role="application" aria-label="Game board. With a keyboard, press the first letter of a block to cut it."></canvas>
      <dl class="hud"><div><dt>Score</dt><dd data-score>0</dd></div><div><dt>Best</dt><dd data-best>0</dd></div><div><dt>Lives</dt><dd><span class="sr" data-lives>3 of 3</span><span class="lives" aria-hidden="true">${'<i class="on"></i>'.repeat(3)}</span></dd></div></dl>
      <div class="gate"><p role="status"><b data-result></b><br><span data-rank></span></p><button class="glass button" type="button" data-start>Start the game</button></div>
    </div>
  </div></div>
</section>

<section class="chapter chapter-end" data-pose="end" aria-labelledby="h-end">
  <h2 id="h-end">Get in <mark>touch</mark></h2>
  <p>I am looking for a <mark>remote internship</mark> in backend, DevOps or platform engineering.</p>
  ${profiles}
</section>`
