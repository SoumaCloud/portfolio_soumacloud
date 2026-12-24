// Human or agent: the same site with pictures, or as the plain text that /llms.txt serves
const root = document.documentElement

export function setupMode(box, view) {
  const [human, agent] = box.querySelectorAll('button'), pre = view.querySelector('pre'), copy = view.querySelector('button')
  let text = '', back = 0
  async function show(on) {
    if (on === (root.dataset.mode === 'agent')) return
    if (on && !text) {
      const res = await fetch('/llms.txt').catch(() => null)
      if (!res?.ok) return location.assign('/llms.txt')
      text = await res.text()
      // Headings stand out, addresses can be pressed; everything stays exactly as it is in the file
      for (const line of text.split('\n')) {
        const row = document.createElement(line.startsWith('#') ? 'b' : 'span')
        for (const part of line.split(/(https?:\/\/\S+)/)) row.append(/^https?:/.test(part) ? Object.assign(document.createElement('a'), { href: part, textContent: part }) : part)
        pre.append(row, '\n')
      }
    }
    const turn = () => {
      if (on) { back = scrollY; root.dataset.mode = 'agent' } else delete root.dataset.mode
      view.hidden = !on; human.setAttribute('aria-pressed', !on); agent.setAttribute('aria-pressed', on)
      scrollTo({ top: on ? 0 : back, behavior: 'instant' })
    }
    if (document.startViewTransition) document.startViewTransition(turn); else turn()
  }
  human.addEventListener('click', () => show(false))
  agent.addEventListener('click', () => show(true))
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied' } catch { getSelection().selectAllChildren(pre); copy.textContent = 'Selected, press copy' }
    setTimeout(() => { copy.textContent = 'Copy it all' }, 2000)
  })
}
