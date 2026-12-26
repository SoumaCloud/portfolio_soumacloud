import { baid, picture, to, work, tone } from '../work.js'

export default () => `
<section class="projects" aria-labelledby="projects-title">
  <div class="wrap">
    <h1 class="page-title" id="projects-title">Projects</h1>
    <p class="lede"><mark>Seven projects</mark>, all public. Each page explains how the project works and links to the code.</p>
    <ul class="tiles">
      ${[baid, ...work].map(p => `<li class="tile ${p.id}" style="${tone(p)}" data-world="${p.id}" data-color="${p.color}"><a class="glass" href="${to(p)}">
        <div class="tile-art" aria-hidden="true">${picture(p, `loading="${p === baid ? 'eager' : 'lazy'}" alt=""`)}</div>
        <div class="tile-text"><h2>${p.name}</h2><p>${p.line}</p></div>
      </a></li>`).join('')}
    </ul>
  </div>
</section>`
