# Portfolio

My portfolio. The thirteen letters of my name are thirteen weeks on GitHub: the more I pushed that week, the heavier the letter.

The site is plain HTML, CSS and JavaScript, with nothing to build. It runs on Cloudflare Workers, with a small visit counter in D1.

```
npm install
npm run migrate:local
npm run dev
```

`npm test` checks the counter and the films. To open `/stats` on your own machine, put `STATS_PASSWORD="something"` in a file called `.dev.vars`.

In `public/`:

- `index.html`: every page
- `css/site.css`: the design
- `404.html`: shown for addresses that don't exist
- `js/content.js`: trailers, real scans, diagrams, skills, write-ups and a saved copy of my GitHub numbers
- `js/name.js`: the name, the strip under it, the year graph and "Weigh your own GitHub name"
- `js/diagram.js`: the architecture diagrams
- `js/site.js`: pages, menu and small controls
- `js/scroll.js`: soft scrolling for the mouse wheel and the touchpad
- `js/puppy.js`: the dot of the i, and the puppy that brings it back
- `js/queue.js`: the messages that follow the pointer on Syncro's page
- `js/pointer.js`: the mouse pointers, drawn like the typeface

The rest:

- `src/worker.js`: counts visits, and shows them on a private page. It stores totals per page and day, and nothing about the visitor
- `src/stats.js`: how that page looks
- `src/film.js`: sends films in parts, so you can skip forward and Safari can play them
- `migrations/`: the database table
- `wrangler.jsonc`: the Cloudflare settings

The typeface is [Montagu Slab](https://github.com/floriankarsten/montagu-slab) (SIL Open Font License, in `public/fonts/OFL.txt`). Icons are from [Simple Icons](https://simpleicons.org) (CC0). Live GitHub numbers come from [github-contributions-api](https://github.com/grubersjoe/github-contributions-api).

© 2026 Pratik Mahajan. All rights reserved.
