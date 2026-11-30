# Quraanly (Starter)

Simple Quran web starter using **HTML + CSS + JS** with a light theme.

## Structure

- `index.html` - public home page
- `quran-reader.html` - Quran reader app
- `about-quraanly.html`, `tafsir.html`, `memorization-program.html`, `courses.html`, `blog.html`, `donations.html`, `contact-us.html` - content pages
- `styles.css` - light theme styling and cards
- `app.js` - surah loading and paginated reading logic
- `config/quran-download.config.json` - API references and metadata

## Features

- **Quran Reader page** includes:
  - 3 top tabs: Home, Verse by Verse, Reading
  - Quran selector on top
  - Verse by Verse tab for single-ayah navigation with translation/tafsir options
  - Verse mode includes a Settings button to show/hide translation and tafsir selectors
  - Reading tab for simple paged mode (10 ayat)
  - Surah selection and chapter page/ayah selection
  - 10 ayat per page in a simple paginated reader
  - Side Previous/Next controls + swipe support
  - Toggle translation/tafsir on verse mode with multiple selection
  - Public icon set and Quran-style Arabic typography
  - Play button for each ayah (per-ayah recitation)
  - Per-ayah bookmark icon (no page-level bookmark button)
  - Touch swipe: right-to-left for next page, left-to-right for previous page
- **Responsive UI**: optimized layout for mobile, tablet, and desktop.
- **Device-friendly menu**: 3-line (hamburger) menu toggle across all pages.
- **No configuration-loading screen** in the reader flow.
- No JSON download button in UI.

## Run

Because this project uses browser `fetch` calls and external APIs, run it with a local server:

```powershell
python -m http.server 8080
```

Then open:

`http://localhost:8080`

## Publish on GitHub Pages (organization repository)

1. Create/push repository to your organization (for example: `ORG/quraanly`).
2. In GitHub repository settings:
   - Open **Settings > Pages**
   - Source: **Deploy from a branch**
   - Branch: **main** and folder **/(root)**
3. Save and wait for deployment.
4. Your site URL will be:
   - `https://ORG.github.io/quraanly/`

## Verified source websites

- Quran.com / Quran Foundation: https://quran.com
- Quran Foundation API docs: https://api-docs.quran.foundation/docs/content_apis_versioned/4.0.0/content-apis/
- AlQuran Cloud API: https://alquran.cloud/api
- QuranEnc: https://quranenc.com/en/home
- Tanzil downloads: https://tanzil.net/docs/download
