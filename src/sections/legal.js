// What belongs to whom, and what the site does with a visitor's data
const list = rows => `<dl class="facts">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`

export default () => `
<section class="section legal" aria-labelledby="legal-title">
  <div class="wrap">
    <h1 class="page-title" id="legal-title">Credits and <mark>legal</mark></h1>
    <div class="legal-parts">
      <section aria-labelledby="own"><h2 id="own">Copyright</h2>
        <p>© 2026 Soumadip Patra. All rights reserved for the text and the code of this site, except for the parts listed below. The background, the planets and the project pictures were modelled and rendered in Blender for this site. Please ask before you reuse any of it.</p>
        <p>The projects are not part of this. If a project has a licence, its repository says which one.</p></section>
      <section aria-labelledby="parts"><h2 id="parts">Open-source parts</h2>
        ${list([['Typeface', '<a href="https://github.com/github/mona-sans">Mona Sans</a> by GitHub, SIL Open Font License 1.1'], ['Smooth scrolling', '<a href="https://github.com/darkroomengineering/lenis">Lenis</a> by darkroom.engineering, MIT'], ['GitHub mark', '<a href="https://github.com/primer/octicons">Octicons</a> by GitHub, MIT'], ['Build tool', '<a href="https://vite.dev">Vite</a>, MIT']])}
        <p><a href="/licenses.txt">Full licence texts</a></p></section>
      <section aria-labelledby="marks"><h2 id="marks">Names and logos</h2>
        <p>GitHub, LinkedIn, X, IBM, Amazon Web Services, Kubernetes, Apache Kafka, Java, Node.js, Claude and all other product names and logos belong to their owners. They are named only to say what I used, built or received. None of these companies runs, sponsors or endorses this site.</p>
        <p>The certificate and the badge are shown as they were issued to me.</p></section>
      <section aria-labelledby="data"><h2 id="data">Privacy</h2>
        <p>This site sets no cookies, shows no ads and does not track you. Your choice of black or white and your best score in the game are kept in your own browser and are sent nowhere.</p>
        <p>The site is hosted on Vercel, which handles technical data such as your IP address to deliver the pages. The open source page asks GitHub’s public API for new numbers, so GitHub sees that request.</p>
        <p>If you write or call me, I use what you send me only to answer you.</p></section>
      <section aria-labelledby="wrong"><h2 id="wrong">Something wrong?</h2>
        <p>If you think something here is yours or is not correct, write to <a href="mailto:soum23dip@gmail.com">soum23dip@gmail.com</a>. I will check it and correct or remove it.</p></section>
    </div>
  </div>
</section>`
