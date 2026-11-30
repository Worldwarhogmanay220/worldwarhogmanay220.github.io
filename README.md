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
  - 4 top tabs: Home, Verse by Verse, Reading, Search
  - Random ayah with English translation and open-in-context action
  - Quran selector on top
  - Verse by Verse tab for full or paged ayah lists with translation/tafsir options
  - Verse mode includes a Settings button to show/hide translation and tafsir selectors
  - Reading tab for simple paged mode (10 ayat)
  - Surah selection and chapter page/ayah selection
  - 10 ayat per page in a simple paginated reader
  - Side Previous/Next controls + swipe support
  - Toggle translation/tafsir on verse mode with multiple selection
  - Public icon set and Quran-style Arabic typography
  - Play button for each ayah (per-ayah recitation)
  - Per-ayah bookmark icon (no page-level bookmark button)
  - Per-ayah share action
  - Quran search with direct navigation to surah and ayah results
  - Scroll-aware header auto-hide/minimize behavior
  - Touch swipe: right-to-left for next page, left-to-right for previous page
- **Responsive UI**: optimized layout for mobile, tablet, and desktop.
- **Device-friendly menu**: 3-line (hamburger) menu toggle across all pages.
- **No configuration-loading screen** in the reader flow.
- No JSON download button in UI.

## App Requirements (Based on Quran.com Surah Page UX)

### 1) Top Navigation and Context
- Sticky top area during scroll.
- Separate global header (brand/menu) with slightly different background color.
- Global header hides while scrolling down and returns when scrolling up.
- Sticky context row showing:
  - current page number
  - juz / hizb style context
  - current surah name
- Tabs for:
  - Home
  - Verse by Verse
  - Reading
  - Search

### 2) Surah Navigation
- Surah navigation should open as a hover/dropdown panel (not plain select only).
- Panel should include:
  - tabs: Surah, Verse, Juz, Page (Surah first)
  - search field for surah lookup
  - scrollable surah list with active item highlight
- Selecting a surah updates the reader immediately.

### 3) Reading Modes
- Verse by Verse mode:
  - Arabic + translation per ayah
  - configurable ayat-per-page setting (All / 5 / 10 / 20)
- Reading mode:
  - paginated chunks with page selector

### 4) Verse Block Requirements
- Each ayah block should include:
  - ayah number (example: 4:1)
  - Arabic text with Quran-style typography
  - translation text
  - action icons (play/pause, bookmark, share-ready actions)
- Divider line between ayah blocks.

### 5) Audio Requirements
- Per-ayah audio playback.
- Play icon changes to pause while the same ayah is playing.
- Icon resets to play when paused/ended/error.

### 6) Bookmark Requirements
- Bookmark at ayah level.
- Top bookmark status should reflect currently focused ayah.
- Bookmarks stored locally for continuity.

### 7) Sticky/Scroll Behavior
- Sticky sections must not overlap content.
- Reader top bar must compact while scrolling down and restore while scrolling up.
- Sticky top offsets must account for:
  - global header
  - tab/surah navigation row
  - context info row

### 8) Visual Design
- Full white reading surface.
- Clean, minimal Quran-style layout.
- Consistent Arabic and English typography with good spacing.

### 9) Data/Content Requirements
- Surah metadata, Arabic text, translation, tafsir from API.
- Random ayah and text search from API.
- Word-by-word source integration kept as backlog item (QuranWBW).

### 10) Persistence Requirements
- Save user preferences locally:
  - selected surah
  - reading mode
  - ayat-per-page setting
  - translation/tafsir toggles and selections
  - bookmarks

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
