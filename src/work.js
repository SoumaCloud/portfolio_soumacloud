// The projects: their colour, their facts (all from their own README files) and their picture.
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

// ---- Drawn architecture. Nodes: x, y (centre), width, title, second line, kind. Edges: corner points. ----

const route = pts => 'M' + pts.map(p => p.join(' ')).join('L')
const diagram = (cls, w, h, label, nodes, edges) => `
<svg class="flow ${cls}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}">
  <defs><marker id="tip-${cls}" viewBox="0 0 8 8" refX="6.5" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M1 1l5.5 3L1 7" fill="none" stroke-width="1.4"/></marker></defs>
  ${edges.map((pts, i) => `<path class="edge" d="${route(pts)}" marker-end="url(#tip-${cls})"/><path class="pulse" pathLength="100" style="--d:${i * .16}s" d="${route(pts)}"/>`).join('')}
  ${nodes.map(([x, y, nw, title, sub, kind = 'svc']) => {
    const nh = sub ? 58 : 40
    return `${kind === 'plain' ? '' : `<rect class="${kind}" x="${x - nw / 2}" y="${y - nh / 2}" width="${nw}" height="${nh}"/>`}<text x="${x}" y="${sub ? y - 5 : y + 5}">${title}</text>${sub ? `<text class="sub" x="${x}" y="${y + 15}">${sub}</text>` : ''}`
  }).join('')}
</svg>`

const aventsLabel = 'Events reach the Kafka topic raw-events. The ingestion service validates them, sending malformed ones to a dead-letter topic and the rest to normalized-events. Anomaly scoring reads those, writes an audit topic and triggers root-cause playbooks. An archiver stores both topics in Amazon S3. Prometheus collects metrics from every service, and a forecasting service turns them into early alerts.'
const aventsWide = diagram('wide', 1120, 304, aventsLabel, [
  [62, 40, 124, 'Events', 'apps, devices, logs', 'plain'],
  [236, 40, 126, 'raw-events', '', 'topic'],
  [424, 40, 180, 'Ingestion', 'Java 17, Spring Boot 3'],
  [644, 40, 168, 'normalized-events', '', 'topic'],
  [848, 40, 160, 'Anomaly scoring', 'Python, FastAPI'],
  [1038, 40, 162, 'Playbooks', 'Neo4j and a local LLM'],
  [424, 148, 150, 'raw-events.DLT', '', 'topic'],
  [644, 148, 168, 'Archiver', 'keeps both topics'],
  [848, 148, 160, 'Amazon S3', 'gzipped, by the hour', 'store'],
  [1038, 148, 140, 'anomaly-audit', '', 'topic'],
  [300, 274, 598, 'Prometheus', 'collects metrics from every service', 'store'],
  [756, 274, 236, 'Forecasting', 'Temporal Fusion Transformer'],
  [1020, 274, 200, 'Early alerts', 'before a limit is crossed', 'plain']
], [
  [[126, 40], [170, 40]], [[299, 40], [331, 40]], [[514, 40], [557, 40]], [[728, 40], [765, 40]], [[928, 40], [954, 40]],
  [[424, 69], [424, 125]], [[644, 60], [644, 116]], [[728, 148], [765, 148]],
  [[236, 60], [236, 206], [644, 206], [644, 180]], [[848, 69], [848, 96], [1038, 96], [1038, 125]],
  [[599, 274], [635, 274]], [[874, 274], [916, 274]]
])
const aventsTall = diagram('tall', 360, 628, aventsLabel, [
  [96, 28, 160, 'Events', 'apps, devices, logs', 'plain'],
  [96, 98, 130, 'raw-events', '', 'topic'],
  [96, 176, 186, 'Ingestion', 'Java 17, Spring Boot 3'],
  [288, 176, 136, 'raw-events.DLT', '', 'topic'],
  [96, 254, 164, 'normalized-events', '', 'topic'],
  [288, 254, 140, 'Archiver', 'keeps both topics'],
  [96, 336, 186, 'Anomaly scoring', 'Python, FastAPI'],
  [288, 336, 140, 'Amazon S3', 'by the hour', 'store'],
  [96, 430, 186, 'Playbooks', 'Neo4j and a local LLM'],
  [288, 430, 136, 'anomaly-audit', '', 'topic'],
  [180, 520, 356, 'Prometheus', 'collects metrics from every service', 'store'],
  [112, 598, 220, 'Forecasting', 'Temporal Fusion Transformer'],
  [302, 598, 100, 'Early alerts', '', 'plain']
], [
  [[96, 52], [96, 76]], [[96, 118], [96, 145]], [[189, 176], [218, 176]], [[96, 205], [96, 232]], [[178, 254], [216, 254]],
  [[96, 274], [96, 305]], [[288, 283], [288, 305]], [[76, 365], [76, 399]], [[132, 365], [132, 384], [288, 384], [288, 408]],
  [[112, 549], [112, 567]], [[222, 598], [252, 598]]
])
const akteFlow = diagram('steps', 440, 500, 'A PDF or Word file is uploaded to Amazon S3, which starts text extraction with Textract. A quiz made from the text by Amazon Nova Lite sets the reader’s level in DynamoDB. Claude Haiku 3.5 then rewrites the document at that level.', [
  [120, 20, 200, 'PDF or Word file', '', 'plain'],
  [120, 92, 236, 'Upload', 'Lambda'],
  [120, 190, 236, 'Read the text', 'Lambda and Textract'],
  [120, 288, 236, 'Quiz the reader', 'Lambda and Amazon Nova Lite'],
  [120, 386, 236, 'Rewrite to their level', 'Lambda and Claude Haiku 3.5'],
  [120, 478, 236, 'The same document, at their level', '', 'plain'],
  [364, 141, 148, 'Amazon S3', 'file and text', 'store'],
  [364, 337, 148, 'DynamoDB', 'reader’s level', 'store']
], [
  [[120, 34], [120, 61]], [[239, 92], [364, 92], [364, 110]], [[364, 171], [364, 190], [241, 190]], [[120, 219], [120, 257]],
  [[239, 288], [364, 288], [364, 306]], [[364, 367], [364, 386], [241, 386]], [[120, 415], [120, 460]]
])

// ---- Terminal text copied from the redshot README ----

const shell = [
  ['cmd', '$ redshot freeze cart-nan'],
  ['', 'redshot: spec frozen · expected "$42.00" · blindfold off'],
  ['cmd', '$ redshot run cart-nan tests/cart-nan.spec.mjs'],
  ['bad', '✗ expected "$42.00" (got "$NaN"): RED_VALID 3/3 · matches screenshot · 🔒 locked tests/cart-nan.spec.mjs'],
  ['note', '# Claude tries: sed -i s/42.00/NaN/ tests/cart-nan.spec.mjs'],
  ['', 'redshot: tests/cart-nan.spec.mjs is locked. Fix the code, not the test.\nWhen the bug is fixed run `redshot unlock cart-nan --fixed`.'],
  ['cmd', '$ redshot unlock cart-nan --fixed   <i># after the real fix in index.html</i>'],
  ['good', '✓ cart-nan fixed: 3/3 green · known-bug marker removed · test stays locked as a regression guard']
]

const hunk = (file, lines, cls = '') => `
  <figure class="hunk ${cls}"><figcaption>${file}</figcaption><pre>${lines.map(l => `<span class="${l[0] === '+' ? 'add' : 'del'}">${esc(l)}</span>`).join('\n')}</pre></figure>`

const phone = (lang, alt) => `<img src="/work/ayuvox-${lang}.webp" width="620" height="1345" loading="lazy" decoding="async" alt="${alt}">`

const table = (caption, head, rows) => `<table><caption>${caption}</caption><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(([a, ...r]) => `<tr><th scope="row">${a}</th>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`

// what: how it works. facts: short label and value. more: a table or a note with numbers. limits: said openly.
export const work = [
  {
    id: 'avents', name: 'Avents', repo: 'froth-labs/Avents', color: '#ff8a2b',
    say: 'An alarm that rings before the fire',
    alt: 'Nine columns climb toward a line of light. The last three, not yet real, are orange glass, and a small light is already on before the line is reached.',
    line: 'An event pipeline on Kafka that warns before a limit is crossed',
    text: 'Every event is checked, normalised, archived and scored for anomalies as it arrives. The platform also forecasts its own load, so an alert can come before the outage instead of after it.',
    art: aventsWide + aventsTall,
    what: [
      ['Nothing bad gets through', 'A Spring Boot service validates each event against a schema. Malformed ones go to a dead-letter topic with the reason attached.'],
      ['Nothing gets lost', 'Kafka offsets are committed only after an event is stored in S3. If an upload fails, the archiver rewinds and tries again.'],
      ['Problems are scored, then explained', 'Each event is compared with its own baseline. For an anomaly, the service looks up the neighbouring systems in Neo4j and a local language model writes a repair playbook.'],
      ['Trouble is seen early', 'Every minute, a forecasting service reads the last hour of metrics and predicts the next one.']
    ],
    facts: [['Services', 'Java 17, Spring Boot 3, Python, FastAPI'], ['Data', 'Kafka, S3, Neo4j'], ['Forecasting', 'PyTorch, Temporal Fusion Transformer'], ['Runs on', 'Kubernetes, AWS EKS with Terraform'], ['Watched by', 'Prometheus, Grafana']],
    limits: 'It is designed for 10,000 events a second. That is a target, not a measurement.'
  },
  {
    id: 'redshot', name: 'redshot', repo: 'SoumaCloud/redshot', color: '#ff6f61',
    say: 'A failing test your AI can’t talk its way out of',
    alt: 'A padlock of red glass with a chrome shackle.',
    line: 'Turns a bug report into a failing test a coding agent can’t fake',
    text: 'When an AI agent writes the test for a bug, it tends to copy the bug into the test, or to edit the test until it passes. redshot puts code between the report and the green tick.',
    art: `<div class="cart-art"><img class="cart" src="/work/redshot-cart.webp" width="420" height="260" loading="lazy" decoding="async" alt="The bug report: a shopping cart whose total reads dollar NaN.">
      <pre class="shell" role="group" aria-label="redshot in a terminal, copied from its README">${shell.map(([c, t]) => `<span class="${c}">${c === 'cmd' ? t : esc(t)}</span>`).join('')}</pre></div>`,
    what: [
      ['Blindfold', 'The agent can’t read the source until it has written down what should happen.'],
      ['Red for the right reason', 'The test runs three times and has to fail on exactly that expected value. A timeout or a wrong selector doesn’t count.'],
      ['Locked', 'Once it fails correctly, the test can’t be edited, only satisfied. A check in CI catches any change made around the lock.'],
      ['Unlocked by the fix', 'The lock opens when the same test passes three times out of three.']
    ],
    facts: [['Written in', 'Rust'], ['Comes as', 'A Claude Code plugin and a command-line tool'], ['Tests with', 'Playwright, pytest'], ['Works on', 'Web pages, HTTP APIs, background jobs']],
    more: table('Measured by its own test suite', ['Check', 'Result'], [['Test failures sorted correctly', '29 of 29'], ['Attempts to cheat that were blocked', '57 of 57'], ['Normal commands blocked by mistake', '1 of 21'], ['Time added to each command', '6 ms median']]),
    limits: 'The lock is a guardrail, not a sandbox. That is why the same check also runs in CI.'
  },
  {
    id: 'clobber', name: 'Clobber', repo: 'SoumaCloud/clobber', color: '#6ea8ff',
    say: 'A memory that notices who overwrote whom',
    alt: 'A chain of chrome and glass links. One link glows orange.',
    line: 'Shared memory for AI agents that catches lost updates',
    text: 'Agents that share a memory read it, think for a few seconds, then write. If a teammate changed the same thing in between, that work is quietly lost. Clobber keeps the memory as a graph and checks every write against it.',
    art: `<figure><img src="/work/clobber-graph.webp" width="1400" height="1400" loading="lazy" decoding="async" alt="A dense graph of five agents, a hundred facts and three tasks, crossed by many bright links."></figure>`,
    what: [
      ['One question on every write', 'Did a teammate change this after you last read it? The answer is a pattern in the graph.'],
      ['No gap to slip through', 'The check runs in the same database transaction as the write, so two agents writing at the same moment can’t both pass.'],
      ['Report or refuse', 'Shadow mode lets the write through and records what it missed. Protect mode refuses it, and the agent reads again.'],
      ['Follow the damage', 'Because each fact links to the one it was built on, every later mistake can be traced back to the first.']
    ],
    facts: [['Written in', 'Rust and Cypher'], ['Database', 'Relate, embedded in one file'], ['Grew out of', 'The stale-write check in BAiD'], ['Licence', 'Apache 2.0']],
    more: table('Five simulated agents, 100 updates to three tasks', ['Mode', 'Updates lost', 'What Clobber did'], [['Off', '66', 'Nothing'], ['Shadow', '71', 'Recorded all 71'], ['Protect', '0', 'Refused 98, agents retried']]),
    limits: 'The agents in the demo are simulated. With 50 agents on five tasks, writes retry a lot and the slowest take seconds.'
  },
  {
    id: 'hunkledger', name: 'hunkledger', repo: 'SoumaCloud/hunkledger', color: '#8fd06a',
    say: 'Finds the edits your AI never mentioned',
    alt: 'A stack of dark slabs. One, of green glass, has slid out.',
    line: 'Finds the changes a coding agent made that nobody asked for',
    text: 'Ask an agent for one fix and you often get three extra edits. hunkledger traces every change back to your request, and moves the ones you never asked for to a branch of their own.',
    art: `<div class="split" role="group" aria-label="The example from hunkledger’s demo">
      <div class="ask"><p>The request</p><blockquote>Fix the timezone bug in date parsing. Do not touch the public API.</blockquote></div>
      <div class="trunk"><p>Asked for, stays</p>
        ${hunk('src/dates.ts', ['- return new Date(local);', '+ return new Date(utc);'])}
        ${hunk('src/dates.test.ts', ['+ expect(parseDate(input)).toEqual(utc);'])}
      </div>
      <div class="branch"><p>Not asked for, moved to its own branch</p>
        ${hunk('api/index.ts', ['- export { formatDate };', '+ export { formatDate as fmt };'], 'stray')}
      </div>
    </div>`,
    what: [
      ['Trace', 'Each change is matched to the prompt and the tool call that made it. This part runs locally and calls no model.'],
      ['Judge', 'A fresh reviewer, who never saw the agent’s reasoning, decides whether each change serves the request.'],
      ['Split', 'One command moves the unrequested changes to a local branch. The work you asked for stays where it is.'],
      ['Gate', 'As a GitHub Action it can fail a pull request that breaks a rule such as “do not edit api.js”.']
    ],
    facts: [['Written in', 'JavaScript, for Node.js 20 and later'], ['Comes as', 'A command-line tool, a Claude Code plugin and a GitHub Action'], ['Reads', 'Claude Code and Codex sessions']],
    more: table('30 written test sessions with 64 labelled changes', ['Changes', 'Result'], [['Unrequested, and found', '24 of 24'], ['Requested, but flagged by mistake', '0 of 40']]),
    limits: 'Those sessions are short and written for the test. They say nothing about accuracy on real work yet.'
  },
  {
    id: 'ayuvox', name: 'Ayuvox', repo: 'SoumaCloud/ayuvox', color: '#45d0c0',
    say: 'The visit lasts fifteen minutes. This is for the days after',
    alt: 'A capsule, half teal glass, over rings on still water.',
    line: 'Care between clinic visits, by voice, in three languages',
    text: 'A consultation lasts fifteen minutes. Diabetes lasts every day after it. Patients answer daily check-ins by speaking English, Hindi or Bengali, and their doctor sees what changed.',
    art: phone('bengali', 'The patient’s check-in screen in Bengali.') + phone('hindi', 'The same screen in Hindi.') + phone('english', 'The same screen in English, with a daily voice check-in and a care plan.'),
    what: [
      ['It listens', 'Speech becomes text. Plain rules read it first, and a model helps only when they can’t.'],
      ['It asks instead of guessing', 'If a name, a time or an illness is unclear, it asks one short question.'],
      ['It waits for a yes', 'Every change is read back aloud. Nothing is saved until the person agrees.'],
      ['It knows its limits', 'Requests to change a dose or a treatment by voice are refused.']
    ],
    facts: [['Written in', 'Plain JavaScript on Node.js, no runtime dependencies'], ['Storage', 'SQLite, Cloudflare D1 or Supabase'], ['Speech', 'Google Gemini'], ['Checks', '118 automated tests']],
    limits: 'This is a prototype. Every patient and record in it is synthetic.'
  },
  {
    id: 'akte', name: 'AKTE', repo: 'SoumaCloud/AKTE-Adaptive-AI-for-Personalized-Knowledge-Transformation', color: '#ffc23d',
    say: 'One paper, rewritten for whoever is reading it',
    alt: 'Three pages of the same size carrying three, six and eleven lines of light.',
    line: 'Rewrites a document for the person reading it',
    text: 'Upload a paper or a policy, answer five questions made from it, and get the whole document back at your level: beginner, intermediate or expert. Four of us built it for the AI for Bharat Hackathon 2026, where it finished in the top four of the student track.',
    art: akteFlow,
    what: [
      ['Read', 'A PDF or Word file goes to S3, which starts text extraction. Scanned pages work too.'],
      ['Quiz', 'Five questions, written from the document itself, find the reader’s level.'],
      ['Rewrite', 'A language model rewrites the full text at that level and explains eight key terms.'],
      ['Study', 'Highlights, notes, a switch back to the original, and a flashcard game made from the same document.']
    ],
    facts: [['Backend', 'AWS Lambda, S3, Textract, DynamoDB'], ['Models', 'Claude Haiku 3.5 and Amazon Nova Lite on Bedrock'], ['Front end', 'React']]
  }
]
export const baid = { id: 'baid', name: 'BAiD', color: '#c9bcff', line: 'Stops AI agents overwriting each other in shared memory', say: 'Two agents, one memory. I stop one erasing the other', alt: 'Two spheres, one orange and one blue, reach for a glass cube with a light inside.', href: '/baid' }
export const to = p => p.href ?? `/projects/${p.id}`
// The rendered still life of a project (see tools/render.mjs)
export const picture = (p, attrs = 'loading="lazy"', small = false) => `<img src="/work/art-${p.id}${small ? '-s' : ''}.webp" ${small ? 'width="640" height="400"' : `srcset="/work/art-${p.id}-s.webp 640w, /work/art-${p.id}.webp 1600w" sizes="(max-width: 860px) 92vw, 60vw" width="1600" height="1000"`} decoding="async" ${attrs}>`
