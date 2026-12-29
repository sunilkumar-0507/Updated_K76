# K76 Business Solutions website

React 19 and React Router, with a Blender-rendered hero lit live in WebGL, prerendered to static HTML for search engines.

| Command | What it does |
| --- | --- |
| `npm install` | Install once |
| `npm run dev` | Development server |
| `npm run build` | Build the site into `dist/` |
| `npm run preview` | Serve `dist/` at http://localhost:4176 with the live URL rules |
| `npm run pack -- <folder>` | Compress new Blender layers into `public/creature` |

**The hero creature** is an original K76 character, sculpted in `scripts/blender/serpent.py`. To render it again with Blender 4.5: set `FINAL=1`, run `blender -b --factory-startup -P scripts/blender/serpent.py -- <folder> 1700 110 0.026`, then run the pack command.

**Editing content:** text, services, roles and contact details are in `src/data/site.js`; articles in `src/data/posts.js`; page titles and descriptions in `src/data/seo.js`.

**Deploying to Hostinger:** back up `public_html`, then upload everything inside `dist/`, including the hidden `.htaccess` file, which handles clean URLs, redirects from removed pages and the 404 page. Resubmit https://k76.in/sitemap.xml in Google Search Console afterwards.
