# Accessible Reading Self-Assessment Framework — Web & Offline Tool

An accessible, offline-capable web application for completing, saving, reviewing, and exporting the **Accessible Reading Self-Assessment Framework** (*DAISY Regional Networks — reflects feedback received at the Tokyo workshop and conference, November 2026*).

## Key Features

- **Complete Framework Coverage**:
  - Setup & Context (country, region, or language community, participants, target horizon)
  - All **5 groups** and **16 core areas (17 rows including 7a and 7b)** with all **85 verbatim stage statements** (Stages 1–5, plus `N/A` and `Don't know`)
  - Both **Current stage** and **Target stage (3 years from now)** selection with automatic gap calculation and non-blocking warnings
  - Optional **Evidence & discussion notes** and **Draft wording feedback** per area
  - **Audiences Served** grid (all 9 reader audiences with ratings and notes)
  - **Profile, Gaps & Priorities** view — explicitly a *profile, not a score* (no total score, no ranking between countries)
- **Built for Assistive Technology & Screen Readers**:
  - Semantic landmarks (`header`, `nav`, `main`, `footer`), skip links, and strict heading hierarchy (`h1` → `h2` → `h3`)
  - Native `<fieldset>`, `<legend>`, and `<input type="radio">` controls with `aria-describedby` linking each stage option to its full statement
  - In-place DOM updates on radio selection so screen readers never lose focus or virtual cursor position
  - Explicit focus management to section headings when navigating between steps
  - `aria-live` polite & assertive status announcements without hijacking single-key screen reader shortcuts
  - Display & Accessibility preferences: **System / Light / Dark / High Contrast** themes, **Standard / Large / Extra Large** text scaling, **wider reading spacing**, Windows **Forced Colors**, and responsive reflow up to **400% zoom**
- **Pause, Return & Collaborate**:
  - Automatic saving in browser `localStorage` so you can close the page and return anytime
  - Multiple local draft assessments supported in the browser
  - Portable **Save File (`.json`)** download and **Resume / Import (`.json`)** to move across devices or continue collaboratively
- **Convenient Offline Draft & Final Review Exports**:
  - **Accessible HTML Report (`.html`)** — standalone offline webpage with Table of Contents, semantic tables, and Print/PDF button
  - **Microsoft Word Document (`.docx`)** — genuine accessible `.docx` generated completely offline with Word heading styles and repeating table headers
  - **Markdown (`.md`)** — plain-text structured summary for email or braille notetakers
  - **Print / Save as PDF** — clean print view directly from the browser
  - Clear **Draft for Review** status banner + pending items checklist while in progress, transitioning to **Completed Profile Report** once marked completed
- **Live Web App (GitHub Pages):** https://ways2read.github.io/daraf-filler/
- **Works Offline Two Ways**:
  1. **Web App / PWA**: Serve the repository root on any static host (such as GitHub Pages); the Service Worker (`sw.js`) caches the app for offline use and PWA installation.
  2. **Standalone Single-File Offline HTML**: Download `accessible-reading-framework-offline.html` from the **Save & Export** section (or open `dist/accessible-reading-framework-offline.html` directly) in any browser (`file://`) with **no server and no internet connection**.

## Development & Commands

Zero external npm dependencies are required (Node.js 20+):

```bash
# Run automated tests
npm test

# Build the standalone single-file offline HTML bundle
npm run build:offline
```

To preview locally with a static web server (optional):

```bash
npx --yes serve .
# or with Python:
python -m http.server 8080
```
