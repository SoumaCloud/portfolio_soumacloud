import { around, home, legal, name, pages } from './pages.js'
import { baid, picture, to, tone, work } from './work.js'
import { box, head } from './boy.js'

const cards = [baid, ...work].map((p, i) => `<li class="card" style="${tone(p)}" data-world="${p.id}" data-color="${p.color}"><a href="${to(p)}">${picture(p, `alt="" ${i ? '' : 'fetchpriority="high"'}`, true)}<span class="card-text"><strong>${p.name}</strong><span>${p.line}</span></span></a></li>`).join('')
const orbs = around.map((s, i) => `<li class="orb" style="--tab:${i}"><a href="${s.href}"${/^http|pdf$/.test(s.href) ? ' target="_blank" rel="noopener"' : ''}><span class="orb-glass">${s.icon}</span><span class="orb-label">${s.label}</span></a></li>`).join('')

const poster = page => `
  <canvas id="boy" aria-hidden="true"></canvas>
  <img class="boy" src="/boy.webp" width="${box[0]}" height="${box[1]}" alt="">${page === home ? `
  <canvas id="film" aria-hidden="true"></canvas>
  <nav class="orbit" aria-label="Projects and links"><ul class="ring-cards">${cards}</ul><ul class="ring-list">${orbs}</ul></nav>` : ''}`

// Link previews need full addresses; Vercel tells the build its domain
export const origin = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : ''

export function shell(page, body) {
  const next = page.poster || page.id || page === legal ? null : pages[pages.indexOf(page) + 1]
  return `<!doctype html>
<html lang="en" class="${page.poster ? 'is-poster' : 'is-page'}${page === home ? ' is-home' : ''}"${page.color ? ` style="${tone(page)}" data-color="${page.color}"` : ''}${page.world ? ` data-world="${page.world}"` : ''}${page.system ? ' data-system' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${page === home ? page.title : `${page.title} | Soumadip Patra`}</title>
<meta name="description" content="${page.about}">
<meta name="theme-color" content="#000000">
${/* Windows asks every site to stand still when its own 'Animation effects' are off, often without the person knowing. The site moves there anyway. */ ''}<script>document.documentElement.classList.add('js'); if (matchMedia('(prefers-reduced-motion: reduce)').matches && !/Windows/.test(navigator.userAgent)) document.documentElement.classList.add('still'); try { if (localStorage.theme === 'light') document.documentElement.dataset.theme = 'light' } catch {}</script>
<meta property="og:title" content="${page.title}">
<meta property="og:description" content="${page.about}">
<meta property="og:type" content="website">
<meta property="og:image" content="${origin}/og-focus.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="alternate" type="text/plain" href="/llms.txt" title="This site for AI agents">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
${page === home ? `<script>
  // The opening plays every time someone opens or reloads the site, and when the way home is pressed on the home page.
  // Not on the way back from another page of the site, not for a link into the page, and never for people who asked for less motion
  const come = performance.getEntriesByType('navigation')[0]?.type
  let again = false; try { again = !!sessionStorage.again; sessionStorage.removeItem('again') } catch {}
  if ((again || come === 'reload' || come !== 'back_forward' && !document.referrer.startsWith(location.origin + '/')) && !document.documentElement.classList.contains('still')) {
    if (location.hash && come === 'reload') history.replaceState(null, '', location.pathname)
    if (!location.hash) document.documentElement.classList.add('opening')
  }
</script>` : ''}
<script type="speculationrules">{"prefetch":[{"where":{"and":[{"href_matches":"/*"},{"not":{"href_matches":"/*.pdf"}}]},"eagerness":"moderate"}]}</script>
${page.poster ? '<link rel="preload" as="fetch" crossorigin href="/boy-map.webp">\n' : ''}<script type="module" src="/src/main.js"></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="dock glass">
  <a class="dock-name" href="/"${page === home ? ' aria-current="page"' : ''} title="Home">${home.icon}Soumadip Patra</a>
  <nav aria-label="Pages"><a class="dock-home" href="/"${page === home ? ' aria-current="page"' : ''}>${home.icon}<span>Home</span></a>${pages.map(p => `<a href="/${p.slug}"${p === page ? ' aria-current="page"' : page.id && p.slug === 'projects' ? ' aria-current="true"' : ''}>${p.icon}<span>${name(p)}</span></a>`).join('')}<a class="dock-play" href="/#play" aria-label="Play a game"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M7 4.500l12 7.500-12 7.500z"/></svg><span>Play</span></a></nav>
</header>
<button class="switch" type="button" aria-pressed="false" aria-label="White theme"><svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true"><path class="drip" d="M0-26H48V15C45 15 45 23 41 23S38 17 35 17 32 33 27 33 23 19 20 19 17 26 13 26 10 16 7 16 3 20 0 20Z"/></svg></button>
<div class="mode glass" role="group" aria-label="Who is reading"><button type="button" aria-pressed="true">Human</button><button type="button" aria-pressed="false">Agent</button></div>
<section id="agent" class="agent" aria-label="This site as plain text" tabindex="-1" hidden>
  <p class="agent-head"><span>This site as plain text, for AI agents.</span> <button type="button" class="button glass">Copy</button> <a href="/llms.txt">Open llms.txt</a></p>
  <pre></pre>
</section>
<div id="stage" style="--head-x:${head[0]};--head-y:${head[1]};--box-w:${box[0]};--box-h:${box[1]}"${page.sun ? ` data-sun="${page.sun}" data-small="${page.system ? '.70,.115,.040' : page.world ? '.78,.130,.074' : '.80,.115,.064'}"` : ''}>
  <canvas id="sky" aria-hidden="true"></canvas>${page.poster ? `<canvas id="near" aria-hidden="true"></canvas>${poster(page)}` : ''}
</div>
<main id="main">${body}</main>
${next ? `<footer class="next"><a class="wrap" href="/${next.slug}"><span>Next</span><strong>${next.title}</strong></a></footer>` : ''}
</body>
</html>`
}
