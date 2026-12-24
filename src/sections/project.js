import { baid, picture, to, work } from '../work.js'

export default page => {
  const p = work.find(w => w.id === page.id), next = work[work.indexOf(p) + 1] ?? baid
  return `
<article class="project ${p.id}">
  <header class="wrap project-head">
    <a class="back" href="/projects">All projects</a>
    <h1 class="page-title">${p.name}</h1>
    <p class="project-line">${p.say}</p>
    <p class="lede">${p.line}. ${p.text}</p>
    <a class="button button-main" href="https://github.com/${p.repo}">Read the code</a>
  </header>
  <div class="wrap"><div class="art glass">${picture(p, `fetchpriority="high" alt="${p.alt}"`)}</div></div>
  <div class="wrap"><div class="show glass ${p.id}-show">${p.art}</div></div>
  <div class="wrap project-body">
    <section aria-labelledby="how"><h2 id="how">How it works</h2>
      <ol class="what">${p.what.map(([h, t]) => `<li><h3>${h}</h3><p>${t}</p></li>`).join('')}</ol>
    </section>
    <aside aria-label="Facts"><dl class="facts">${p.facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></aside>
    ${p.more ? `<div class="numbers">${p.more}</div>` : ''}
    ${p.limits ? `<p class="limits">${p.limits}</p>` : ''}
  </div>
</article>
<footer class="next" style="--c:${next.color}"><a class="wrap" href="${to(next)}"><span>Next project</span><strong>${next.name}</strong><span>${next.line}</span></a></footer>`
}
