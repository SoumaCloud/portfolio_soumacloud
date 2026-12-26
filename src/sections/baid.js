// ---- The BAiD demo starts in its finished "off" state, so it reads without JavaScript ----

const copy = (plan, seats) => `<dl><div><dt>Plan</dt><dd data-plan>${plan}</dd></div><div><dt>Seats</dt><dd data-seats>${seats}</dd></div></dl>`
const agent = (id, name, note, plan, seats) => `
  <div class="agent" data-who="${id}"><p class="who">${name}</p><div class="copy">${copy(plan, seats)}</div><p class="note" data-note>${note}</p></div>`

export default () => `
<section class="baid section" id="baid" aria-labelledby="baid-title">
  <div class="wrap">
    <h1 class="page-title" id="baid-title"><mark>BAiD</mark> catches AI agents overwriting each other</h1>
    <p class="lede">AI agents that share a memory each work from their own copy. If one of them saves an old copy, it can erase what another agent just wrote. BAiD is an open-source Rust layer between the agents and the memory. It <mark>checks every write</mark>, and reports or refuses the outdated ones.</p>

    <div class="demo sheet glass" data-mode="off">
      <div class="demo-bar">
        <fieldset class="modes"><legend class="sr">What BAiD does with a stale write</legend>
          ${[['off', 'Off'], ['report', 'Report'], ['protect', 'Protect']].map(([v, t], i) => `<label><input type="radio" name="baid-mode" value="${v}"${i ? '' : ' checked'}><span>${t}</span></label>`).join('')}
        </fieldset>
        <button class="replay button glass" type="button">Replay</button>
      </div>
      <div class="scene" role="img" aria-label="Two agents and the record they share">
        ${agent('a', 'Agent A', 'Has version 3', 'Basic', '25')}
        <div class="record"><div class="guard"><span data-guard>BAiD is off</span></div>
          <p class="who">Customer record <span data-version>Version 3</span></p>${copy('Basic', '25')}</div>
        ${agent('b', 'Agent B', 'Has version 2', 'Pro', '10')}
        <span class="packet" hidden></span>
      </div>
      <div class="demo-end">
        <div class="told">
          <p class="say" role="status">Agent B’s change is lost, and there is no error.</p>
          <details><summary>The demo as text</summary>
            <p>Two agents read the same customer record. Agent B moves the plan to Pro. Agent A then adds seats, but writes its whole old copy back, with the plan still on Basic.</p>
            <ul>
              <li>Off: the old copy wins. The plan is Basic again and nothing reports it.</li>
              <li>Report: the write still lands, and the answer names the record, the version Agent A had seen and who changed it since.</li>
              <li>Protect: the write is refused. Agent A reads again and writes on top, so both changes are kept.</li>
            </ul>
          </details>
        </div>
        <div class="reply"><p>What Agent A’s old copy gets back</p><pre>200 OK
{ "version": 3 }</pre></div>
      </div>
    </div>
    <p class="aside">This demo is a simulation. The replies follow the format of BAiD’s real API.</p>

    <figure class="site">
      <a class="screen sheet glass" href="https://frothlabs.in" aria-label="Open the live BAiD site">
        <video src="/work/baid-site.mp4" poster="/work/baid-site.webp" width="1440" height="900" muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"></video>
      </a>
      <figcaption>A recording of the live site, December 2026. <button class="pause button glass" type="button" hidden>Play the recording</button></figcaption>
    </figure>
    <div class="baid-end">
      <img src="/work/baid-mark.svg" width="112" height="112" loading="lazy" alt="">
      <p>Two of us build BAiD. It is pre-alpha. The source is public under Apache 2.0, and a first version of the Python SDK is on PyPI.</p>
      <p class="links"><a class="button glass" href="https://frothlabs.in">Visit the live site</a><a href="https://github.com/froth-labs/BAiD">Source on GitHub</a></p>
    </div>
  </div>
</section>`
