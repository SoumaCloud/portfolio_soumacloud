# Soumadip Patra, portfolio

My site: backend and DevOps work, projects, and open source tracked from GitHub.
Plain HTML, CSS and JavaScript with WebGL2 shaders, built by Vite. No framework.

    npm install
    npm run dev      # work on it
    npm test         # game rules and open source data
    npm run build    # into dist/
    npm run sync     # refresh the open source numbers (needs the gh command)

| Where | What |
| --- | --- |
| `src/pages.js`, `src/work.js` | the pages and the projects |
| `src/sections/` | the content of each page |
| `src/sky.js`, `src/dust.js`, `src/boy.js`, `src/ice.js` | the scene: sun, ring, figure, ice |
| `src/game.js` | the rules of the mini game |
| `resume/` | the résumé in LaTeX |
| `tools/` | scripts that make the pictures and the data |

The figure on the first screen is a public domain (CC0) drawing from [Public Domain Q](https://publicdomainq.net/young-man-0007697/).
`tools/figure.mjs` cuts it out, tips the head back and adds the shoulders.
