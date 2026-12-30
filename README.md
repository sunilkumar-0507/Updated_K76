# K76 Business Solutions website

React 19 and React Router, with a Blender-rendered hero animation, prerendered to static HTML for search engines.

| Command | What it does |
| --- | --- |
| `npm install` | Install once |
| `npm run dev` | Development server |
| `npm run build` | Build the site into `dist/` |
| `npm run preview` | Serve `dist/` at http://localhost:4176 with the live URL rules |
| `npm run pack -- <folder>` | Encode rendered hero frames into `public/hero` and rebuild `public/og.jpg` |

**The hero animation** is the K76 logo cut into blades that ripple apart and lock back together, an 8 second seamless loop. It is built from `src/logo-path.js` by `scripts/blender/monolith.py`. To render it again: `pip install bpy shapely`, run `python scripts/blender/monolith.py <folder>` (about 40 minutes on 4 CPU cores, and it resumes if stopped), then run the pack command. Visitors who prefer reduced motion or save data see the still logo.

**The ink splash** (`src/gl/ink.js`) plays on the home page once per browser session; a click or key press skips it, and it never plays for visitors who prefer reduced motion. To see it again, open the site in a new tab.

**Editing content:** text, services, roles and contact details are in `src/data/site.js`; articles in `src/data/posts.js`; page titles and descriptions in `src/data/seo.js`.

**Deploying to Hostinger:** back up `public_html`, then upload everything inside `dist/`, including the hidden `.htaccess` file, which handles clean URLs, redirects from removed pages and the 404 page. Resubmit https://k76.in/sitemap.xml in Google Search Console afterwards.
