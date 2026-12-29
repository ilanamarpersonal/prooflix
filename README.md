# Prooflix website

Static marketing site for Prooflix, an early-stage project (not a company) building
a self-hosted data platform made of three products (Ingestion, Medallion Pipelines, Insights & Action)
wrapped by one system layer. It installs on Kubernetes, on-premises or on any major cloud.

## Structure

- `data-ingestion.html`, `medallion-pipelines.html`, `ai-data-platform-mcp.html`, `self-hosted-vs-saas-data-platform.html` – topic pages for search, each with its own title, description, breadcrumb and FAQ data; list new ones in `sitemap.xml`, `sitemap.txt` and `llms.txt`, and link them from `index.html`
- `index.html` – the home page (diagram, film, features by product, installation, studios, export, why, cost, FAQ, contact)
- `privacy.html` – what the site collects and which services process it; update it when a service is added or removed
- `css/styles.css` – styles, white background, navy/orange palette taken from the logo
- `js/main.js` – mobile menu toggle, film chapters, footer year and contact form submission
- `js/consent.js` – cookie banner; loads Google Analytics only after the visitor accepts, and holds the Analytics ID
- `assets/fonts/` – the Inter typeface (Latin and extended Latin) and its licence, served from this site instead of Google Fonts
- `assets/prooflix-logo.svg` – full wordmark logo
- `assets/prooflix-film.mp4` and `assets/prooflix-film-mobile.mp4` (captions and poster are `assets/prooflix-products-film.vtt` and `-poster.jpg`) – the one-minute film
- `assets/prooflix-film-voice.wav` – its sound alone (`afconvert -f WAVE -d LEI16 assets/prooflix-film.mp4 /tmp/film.wav`, then `afconvert -f WAVE -d LEI16@24000 -c 1 -m 0 /tmp/film.wav assets/prooflix-film-voice.wav`; in one step it clips), for phones that refuse video files: there `js/main.js` draws the film live from `film/prooflix-products-film.html`
- `film/` – source of the film: `voice-60/make.mjs` records the narration with the open-source Kokoro voice (bf_emma, speed 0.82, read in overlapping passages so the sentences flow), `render.mjs` renders a master MP4, and `encode.swift` turns it into `assets/prooflix-film.mp4` (1920x1080, 2200000 bit/s) and `assets/prooflix-film-mobile.mp4` (1280x720, 900000 bit/s) with Apple's encoder, so iPhones accept them
- `assets/prooflix-mark.svg` – icon-only mark, also used as `favicon.svg`

No build step. Open `index.html` directly or serve the folder:

```bash
python3 -m http.server 8765
```

Then visit http://localhost:8765.

## SEO

The page ships with a keyword title and description, canonical and Open Graph tags,
JSON-LD structured data (Organization, WebSite, WebPage, SoftwareApplication, VideoObject
with chapter clips and transcript, FAQPage), an FAQ section, a visible film transcript,
`robots.txt`, `sitemap.xml` (with image and video entries), `llms.txt` for AI search,
`site.webmanifest`, PNG icons (`assets/prooflix-icon-*.png`, `assets/apple-touch-icon.png`;
Google needs a raster logo), `404.html` and `assets/og-image.png`. `vercel.json` sends
`X-Robots-Tag: noindex` for `film/` and the Search Console verification file.

Key moments: `/?t=21#film` cues the film at 21 s (`js/main.js`). If the film or its
chapters change, update the VideoObject clips and transcript in `index.html` and the
video entry in `sitemap.xml`.

All absolute URLs point to `https://www.prooflix.com` (the apex and http variants redirect there). If the domain ever changes,
replace that base URL in `index.html`, `robots.txt`, `sitemap.xml`, `sitemap.txt` and `llms.txt`,
then submit the sitemap in Google Search Console.

## Contact form

A successful submission sends a `generate_lead` event to Google Analytics, with no visitor details, if the visitor accepted analytics.

The `#contact` section posts to [Web3Forms](https://web3forms.com) in the background, so
submitting never opens the visitor's mail client. Messages are delivered to
`sales@prooflix.com`.

The access key is already set in the hidden `access_key` input in `index.html`. To rotate it,
create a new key for that address at https://web3forms.com and replace the value.

The access key is designed to be public in the HTML. If it is ever removed, the form shows a
"not configured yet" message instead of sending.
