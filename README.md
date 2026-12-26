# Soumadip Patra, portfolio

My site: backend and DevOps work, projects, and open source tracked from GitHub.
Plain HTML, CSS and JavaScript with WebGL2 shaders, built by Vite. No framework.

    npm install
    npm run dev      # work on it
    npm test         # game rules and open source data
    npm run build    # into dist/
    npm run sync     # refresh the open source numbers (set GITHUB_TOKEN if GitHub asks you to slow down)

| Where | What |
| --- | --- |
| `src/pages.js`, `src/work.js` | the pages and the projects |
| `src/sections/` | the content of each page |
| `src/main.js` | the scene from frame to frame, and the guard that lowers its detail on a slow computer |
| `src/sky.js`, `src/planet.js`, `src/dust.js`, `src/boy.js`, `src/ice.js`, `src/ring.js` | sun and sea, planets and glass tabs, dust, figure, ice, ring |
| `src/cursor.js`, `src/game.js` | the bugs that pop up under the cursor, and the rules of the game |
| `resume/` | the résumé in LaTeX |
| `tools/` | scripts that make the pictures and the data |

The figure on the first screen is cut out in `tools/art/figure.webp`.
`tools/figure.mjs` turns it into the map that the page lights live.

The pictures are my own models, rendered in Blender 5.3. `tools/still.py` makes the project pictures and their loops,
`tools/stage.py` the sea, the clouds, the sun, the planets and the glass tabs (`tools/shapes.mjs` gives it their icons),
and `tools/stage.sh` packs them into `public/stage`. `tools/grade.py` gives every project its own colour of light.
Blender is only needed to make them again.

Copyright and licences: `LICENSE`, `public/licenses.txt`, and the page `/legal`.
