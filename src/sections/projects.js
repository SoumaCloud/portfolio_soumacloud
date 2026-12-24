import { baid, picture, to, work } from '../work.js'

export default () => `
<section class="projects" aria-labelledby="projects-title">
  <div class="wrap">
    <h1 class="page-title" id="projects-title">Seven projects, all public</h1>
    <p class="lede">Open one to see how it works inside. Even the pictures are code: small scenes, traced light by light.</p>
    <ul class="tiles">
      ${[baid, ...work].map(p => `<li class="tile ${p.id}" style="--c:${p.color}"><a class="glass" href="${to(p)}">
        <div class="tile-art" aria-hidden="true">${picture(p, `loading="${p === baid ? 'eager' : 'lazy'}" alt=""`)}</div>
        <div class="tile-text"><h2>${p.name}</h2><p>${p.say}</p></div>
      </a></li>`).join('')}
    </ul>
  </div>
</section>`
