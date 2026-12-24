import { work } from './work.js'

// Every page of the site: its address, its place in the menu, where its sun hangs, and which section fills it.
const icon = d => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`

// sun: [x, y] of the viewport and radius in units of its height
export const pages = [
  { slug: 'baid', label: 'BAiD', section: 'baid', color: '#c9bcff', sun: [.80, .34, .17], title: 'BAiD, memory safety for AI agents', about: 'BAiD catches AI agents overwriting each other in shared memory. Soumadip Patra builds it at Froth Labs.',
    icon: icon('<path d="M12 3l7.500 3v5.500c0 4.600-3.100 8-7.500 9.500-4.400-1.500-7.500-4.900-7.500-9.500V6z"/><path d="M8.800 12l2.300 2.300 4.200-4.600"/>') },
  { slug: 'projects', label: 'Projects', section: 'projects', sun: [.70, .30, .13], title: 'Projects', about: 'Developer tools, event pipelines and prototypes by Soumadip Patra, with code and demos.',
    icon: icon('<path d="M12 3.500l8.500 4.500-8.500 4.500L3.500 8z"/><path d="M3.500 12l8.500 4.500 8.500-4.500M3.500 16l8.500 4.500 8.500-4.500"/>') },
  { slug: 'open-source', label: 'Open source', short: 'Code', section: 'oss', sun: [.86, .26, .15], title: 'Open source, tracked live', about: 'Merged pull requests and reviews by Soumadip Patra in Kubeflow, Volcano Kthena, OneBusAway and Node.js.',
    icon: icon('<circle cx="6.500" cy="5.500" r="2.300"/><circle cx="6.500" cy="18.500" r="2.300"/><circle cx="17.500" cy="13" r="2.300"/><path d="M6.500 7.800v8.400M6.500 8c.5 3.600 4 5 8.700 5"/>') },
  { slug: 'strengths', label: 'Strengths', short: 'Skills', section: 'strengths', sun: [.80, .19, .10], title: 'Strengths and résumé', about: 'What Soumadip Patra is good at: event-driven backends, delivery on Kubernetes, observability and AI infrastructure.',
    icon: icon('<path d="M3 12h4l2.500-7 5 14 2.500-7h4"/>') },
  { slug: 'achievements', label: 'Achievements', short: 'Awards', section: 'achievements', sun: [.86, .19, .11], title: 'Certificates and wins', about: 'Top 4 at AI for Bharat Hackathon 2026, an IBM DevOps certificate, and a fix merged into Node.js.',
    icon: icon('<circle cx="12" cy="9" r="5.500"/><path d="M8.500 13.500L7 21l5-2.600L17 21l-1.500-7.500"/>') },
  { slug: 'contact', label: 'Contact', section: 'contact', poster: true, title: 'Write to me', about: 'Email, GitHub, LinkedIn and résumé of Soumadip Patra, backend and DevOps engineer.',
    icon: icon('<path d="M20.500 3.500L3.500 10l6.500 3.500 3.500 6.500z"/><path d="M10 13.500l4-4"/>') }
]
// One page for each project, lit in its colour
export const details = work.map(p => ({ slug: `projects/${p.id}`, id: p.id, section: 'project', sun: [.80, .30, .15], color: p.color, title: p.name, about: `${p.line}. A project by Soumadip Patra.` }))
export const home = { slug: 'index', section: 'home', poster: true, icon: icon('<path d="M4 11l8-7 8 7v9h-5.500v-5.500h-5V20H4z"/>'), title: 'Soumadip Patra, backend and DevOps engineer', about: 'Soumadip Patra builds event-driven backends, runs them on Kubernetes, and sends fixes upstream to Kubeflow, Volcano Kthena, OneBusAway and Node.js. Builds BAiD at Froth Labs.' }

export const name = s => s.short ? `<span class="long">${s.label}</span><span class="short" aria-hidden="true">${s.short}</span>` : s.label

// The glass tabs on the inner ring, close around him
const page = slug => { const p = pages.find(p => p.slug === slug); return { label: p.label, href: `/${slug}`, icon: p.icon } }
export const around = [
  page('open-source'),
  { label: 'GitHub', href: 'https://github.com/SoumaCloud', icon: '<svg viewBox="0 0 16 16" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M8 0C3.580 0 0 3.580 0 8c0 3.540 2.290 6.530 5.470 7.590.4.070.55-.17.55-.38 0-.19-.010-.82-.010-1.490-2.010.37-2.530-.49-2.690-.94-.09-.23-.48-.94-.82-1.130-.28-.15-.68-.52-.010-.53.63-.010 1.080.58 1.230.82.72 1.210 1.870.87 2.330.66.070-.52.28-.87.51-1.070-1.780-.2-3.640-.89-3.640-3.950 0-.87.31-1.590.82-2.150-.080-.2-.36-1.020.080-2.120 0 0 .67-.21 2.200.82.64-.18 1.320-.27 2-.27s1.360.09 2 .27c1.530-1.040 2.200-.82 2.200-.82.44 1.100.16 1.920.080 2.120.51.56.82 1.270.82 2.150 0 3.070-1.870 3.750-3.650 3.950.29.25.54.73.54 1.480 0 1.070-.010 1.930-.010 2.200 0 .21.15.46.55.38A8.010 8.010 0 0016 8c0-4.420-3.580-8-8-8z"/></svg>' },
  page('strengths'),
  { label: 'Résumé', href: '/Soumadip-Patra-Resume.pdf', icon: icon('<path d="M6 3.500h8l4 4V20.500H6z"/><path d="M14 3.500v4h4M9 12h6M9 15.500h6"/>') },
  { label: 'Play', href: '/#play', icon: icon('<path d="M7 4.500l12 7.500-12 7.500z"/>') },
  page('achievements'),
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/soumadip-patra-537632323/', icon: '<i class="orb-letter" aria-hidden="true">in</i>' },
  page('contact')
]
