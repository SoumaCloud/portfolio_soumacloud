export const wins = [
  { name: 'Top 4, AI for Bharat Hackathon 2026', text: 'Student track, AI for learning and developer productivity. My team built AKTE, which turns uploaded PDFs into study material and quizzes with Amazon Bedrock.',
    link: ['See the AKTE code', 'https://github.com/SoumaCloud/AKTE-Adaptive-AI-for-Personalized-Knowledge-Transformation'] },
  { name: 'IBM DevOps, Agile and Design Thinking', text: 'IBM Career Education Program, July 2026.',
    link: ['Check it on IBM’s site', 'https://courses.ibmcep.cognitiveclass.ai/certificates/7d1c6181a70743cc816d57218a48b090'] },
  { name: 'A fix in Node.js itself', text: 'My patch to the built-in test runner was merged into Node.js core.',
    link: ['Read the pull request', 'https://github.com/nodejs/node/pull/68178'] }
]
const words = w => `<figcaption><h3>${w.name}</h3>
          <p>${w.text}</p>
          <p><a href="${w.link[1]}">${w.link[0]}</a></p></figcaption>`

export default () => `
<section id="achievements" class="section achievements" aria-labelledby="achievements-title">
  <div class="wrap">
    <h1 class="page-title" id="achievements-title">Certificates and wins</h1>
    <div class="medals">
      <figure class="medal medal-wide">
        <div class="medal-pane" data-tilt><img src="/proof/ai-for-bharat.webp" width="900" height="900" loading="lazy" alt="Finalist badge: shortlisted for the AI for Bharat Hackathon grand finale, powered by AWS"></div>
        ${words(wins[0])}
      </figure>
      <figure class="medal">
        <div class="medal-pane" data-tilt><img src="/proof/ibm-devops.webp" width="1100" height="693" loading="lazy" alt="IBM certificate: Soumadip Patra completed DevOps, Agile and Design Thinking, July 10, 2026"></div>
        ${words(wins[1])}
      </figure>
      <figure class="medal">
        <div class="medal-pane medal-code" data-tilt><pre><code>test_runner: fix stale mock timer
clear after reset

nodejs/node  #68178
Merged on December 20, 2026</code></pre></div>
        ${words(wins[2])}
      </figure>
    </div>
  </div>
</section>`
