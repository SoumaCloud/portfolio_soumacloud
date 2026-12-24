// Refraction for glass shapes. Chromium applies SVG filters to what is behind an element; other browsers keep the blur.
const NS = 'http://www.w3.org/2000/svg'

function lensMap(w, h, radius, depth) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h })
  const g = c.getContext('2d'), img = g.createImageData(w, h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    // Signed distance to the pane's edge; its gradient is the direction light bends
    const px = x + .5 - w / 2, py = y + .5 - h / 2
    const qx = Math.abs(px) - (w / 2 - radius), qy = Math.abs(py) - (h / 2 - radius)
    const ox = Math.max(qx, 0), oy = Math.max(qy, 0), len = Math.hypot(ox, oy)
    const d = len + Math.min(Math.max(qx, qy), 0) - radius
    const nx = len ? ox / len * Math.sign(px) : (qx > qy ? Math.sign(px) : 0)
    const ny = len ? oy / len * Math.sign(py) : (qx > qy ? 0 : Math.sign(py))
    const t = Math.min(Math.max(1 + d / depth, 0), 1), bend = t * t * t
    img.data.set([128 - nx * bend * 127, 128 - ny * bend * 127, 128, 255], (y * w + x) * 4)
  }
  g.putImageData(img, 0, 0)
  return c.toDataURL()
}

export function setupGlass(dock) {
  if (!navigator.userAgentData?.brands?.some(b => b.brand === 'Chromium')) return
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('class', 'sr'); svg.setAttribute('aria-hidden', 'true')
  document.body.append(svg)
  let drawn = '', wait
  const draw = () => {
    const size = `${dock.offsetWidth} ${dock.offsetHeight}`
    if (!dock.offsetWidth || size === drawn || document.documentElement.classList.contains('tight')) return
    drawn = size
    const orb = document.querySelector('.orb-glass')
    svg.innerHTML = [...(orb?.offsetWidth ? [['lens-orb', orb.offsetWidth, orb.offsetHeight, 20, 46]] : []), ['lens-dock', dock.offsetWidth, dock.offsetHeight, 16, 40]]
      .map(([id, w, h, depth, scale]) => `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
        <feImage href="${lensMap(w, h, 0, depth)}" x="0" y="0" width="${w}" height="${h}" result="map"/>
        <feDisplacementMap in="SourceGraphic" in2="map" scale="${scale}" xChannelSelector="R" yChannelSelector="G"/></filter>`).join('')
  }
  draw()
  new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(draw, 400) }).observe(dock)
  document.documentElement.classList.add('lens')
}
