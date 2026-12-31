# Portfolio

This is the code for my portfolio, [pratikdev.me](https://pratikdev.me). The thirteen letters of my name stand for my last thirteen weeks on GitHub, and a letter gets bolder the more I pushed that week.

It's plain HTML, CSS and JavaScript, so there's no build step. The site runs on Cloudflare Workers and has a small visit counter that uses D1. To run it on your own machine:

```
npm install
npm run migrate:local
npm run dev
```

`npm test` runs the tests for the visit counter and the video streaming. If you want to open `/stats` locally, put `STATS_PASSWORD="something"` in a file called `.dev.vars` first.

Everything the browser loads is in `public/`:

- `index.html`: all the pages
- `css/site.css`: the design
- `404.html`: the page for addresses that don't exist
- `js/content.js`: the trailers, real scans, diagrams, skills, write-ups and a saved copy of my GitHub numbers
- `js/name.js`: the name, the strip under it, the year graph and "Weigh your own GitHub name"
- `js/diagram.js`: the architecture diagrams
- `js/site.js`: page switching, the menu and the smaller controls
- `js/scroll.js`: smooth scrolling for a mouse wheel or touchpad
- `js/puppy.js`: the dot of the i, and the puppy that brings it back
- `js/queue.js`: the messages that follow the pointer on Syncro's page
- `js/pointer.js`: the mouse pointers, drawn to match the typeface

And the rest:

- `src/worker.js`: counts visits and shows them on a private page. It only stores totals per page and day, so there's nothing in there about who visited
- `src/stats.js`: the HTML for that private page
- `src/film.js`: sends the videos in parts, so you can skip ahead and Safari can play them
- `migrations/`: the database table
- `wrangler.jsonc`: the Cloudflare settings

The typeface is [Montagu Slab](https://github.com/floriankarsten/montagu-slab) (SIL Open Font License, in `public/fonts/OFL.txt`) and the icons are from [Simple Icons](https://simpleicons.org) (CC0). The live GitHub numbers come from [github-contributions-api](https://github.com/grubersjoe/github-contributions-api).

© 2026 Pratik Mahajan. All rights reserved.
