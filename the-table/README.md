# The Table · Fairfield County Youth Forums

Landing page for The Table: student-moderated, 60-minute forums that put Fairfield County high schoolers in a room with local officials. Plain HTML, CSS and JavaScript. No build step, no dependencies.

```
the-table/
├── index.html              all content and sections
├── assets/css/styles.css   design system: palette, type, section treatments
├── assets/js/hero-show.js  the WebGL hero "show" (8 scenes, particle morphs)
├── assets/js/main.js       nav, scroll reveals, 60-minute clock, form, FAQ
└── assets/img/favicon.svg
```

## Run it locally

Any static server works. From this folder:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` straight from disk also works.

## Deploy

Upload the folder as-is to GitHub Pages, Netlify, Vercel, Cloudflare Pages, or any static host. If GitHub Pages serves the repo root, the page lives at `/the-table/`. All asset paths are relative, so it works from a subfolder.

## Connect the interest form

The form runs in demo mode until you give it an endpoint: it validates, shows the confirmation, and logs the payload to the browser console.

**Formspree (easiest).** Create a form at formspree.io, then set the endpoint on the `<form>` in `index.html`:

```html
<form class="form" id="join-form" novalidate data-endpoint="https://formspree.io/f/YOUR_ID">
```

The page sends JSON with these fields: `role` (`student` | `official` | `chapter`), `anonymous`, `name`, `email`, `affiliation`, `message`, `page`, `submittedAt`.

**Google Forms or Firebase.** Replace the `send(payload)` function in `assets/js/main.js` (search for "Submission"). It only needs to return a Promise that resolves on success and rejects on failure; the loading, error and confirmation states are already handled around it.

A hidden honeypot field (`website`) quietly drops most bot submissions.

## Deep links

`#join-student`, `#join-official`, `#join-chapter` open the form with that role selected, and `#ask` opens the anonymous question mode. Handy for QR codes and flyers.

## Editing the hero show

Each scene in `assets/js/hero-show.js` is an entry in the `SCENES` array with a `title`, a `caption`, and a `draw(ctx)` function that paints onto an 800×600 canvas. Paint in black (`INK`) for paper-white particles and pure red (`ACC`) for vermilion particles; the script samples the pixels and the GPU morphs between scenes. `HOLD` and `TRANSITION` set the pacing.

The show pauses offscreen and in background tabs, has a pause button and clickable scene markers, and starts paused on the round-table scene for visitors who prefer reduced motion. Without WebGL it falls back to a static SVG.

## Before launch, verify

- The FCCF FAQ answer describes support in general terms (materials, food, toolkit). Confirm the wording matches the actual agreement.
- "There's food" appears in a few places. Make sure that's a promise the pilot can keep.
- Ticker topics (late buses, park hours, etc.) are illustrative examples, not confirmed agenda items.
