// The whole site as Markdown, for AI agents and anyone who prefers plain text. Served at /llms.txt and shown in Agent mode.
import { baid, to, work } from './work.js'
import { strengths } from './sections/strengths.js'
import { wins } from './sections/achievements.js'
import { PICKS, places, snapshot } from './sections/oss.js'
import { count } from './oss-data.js'

const plain = html => html.replace(/<[^>]+>/g, '').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)).replaceAll('&amp;', '&')
const list = rows => rows.map(r => `- ${r}`).join('\n')

export function markdown(origin = '') {
  const n = count(snapshot), url = href => href.startsWith('/') ? origin + href : href
  return `# Soumadip Patra

Independent backend and DevOps engineer.
Looking for a remote internship in backend, DevOps or platform engineering.

- Email: soum23dip@gmail.com
- GitHub: https://github.com/SoumaCloud
- LinkedIn: https://www.linkedin.com/in/soumadip-patra-537632323/
- X: https://x.com/SoumaCloud9
- Résumé (PDF): ${url('/Soumadip-Patra-Resume.pdf')}
- Credits, licences and privacy: ${url('/legal')}

## Main project: BAiD

${baid.line}. An open-source Rust layer between AI agents and the memory they share. It checks every write, and reports or refuses the outdated ones. Pre-alpha, Apache 2.0.

- Site: https://frothlabs.in
- Source: https://github.com/froth-labs/BAiD
- Interactive demo: ${url(to(baid))}

## Projects

${work.map(p => `### ${p.name}

${p.line}. ${plain(p.text)}

${list([...p.what.map(([a, b]) => `${plain(a)}: ${plain(b)}`), ...p.facts.map(([a, b]) => `${plain(a)}: ${plain(b)}`), ...(p.limits ? [`Limit: ${plain(p.limits)}`] : []), `Source: https://github.com/${p.repo}`, `Page: ${url(to(p))}`])}`).join('\n\n')}

## Open source

${n.merged} pull requests merged into ${places(snapshot)}. Merging them closed ${n.issues} issues. ${n.reviewed} pull requests by other people reviewed. Counted from GitHub on ${snapshot.updated.slice(0, 10)}.

${list(PICKS.map(([repo, number, , text]) => `${text} https://github.com/${repo}/pull/${number}`))}

## Strengths

${list(strengths.map(s => `${s.name}: ${s.text} Tools: ${s.tools}. Proof: ${s.proof[1]}`))}

## Achievements

${list(wins.map(w => `${w.name}. ${w.text} ${w.link[1]}`))}
`
}
