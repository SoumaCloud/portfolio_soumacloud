// Every way to reach me, on this page and at the end of the home page
export const profiles = `<ul class="profiles">
    <li><a class="button button-main" href="mailto:soum23dip@gmail.com">soum23dip@gmail.com</a></li>
    <li><a class="glass button" href="https://github.com/SoumaCloud" rel="me">GitHub</a></li>
    <li><a class="glass button" href="https://www.linkedin.com/in/soumadip-patra-537632323/" rel="me">LinkedIn</a></li>
    <li><a class="glass button" href="https://x.com/SoumaCloud9" rel="me">@SoumaCloud9 on X</a></li>
    <li><a class="glass button" href="/Soumadip-Patra-Resume.pdf" target="_blank">Résumé (PDF)</a></li>
  </ul>
  <p class="fine">© 2026 Soumadip Patra <a href="/legal">Credits and legal</a></p>`

export default () => `
<section class="title" aria-labelledby="contact-title">
  <h1 class="greeting" id="contact-title">Get in touch</h1>
  <p>I am looking for a <mark>remote internship</mark> in backend, DevOps or platform engineering.</p>
  ${profiles}
</section>`
