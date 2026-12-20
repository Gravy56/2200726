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

Until you give the form an endpoint, it only pretends to submit on a local preview (localhost, 127.0.0.1 or a file:// page), where it shows the confirmation and logs the payload to the console. On any real host it tells the visitor that sign-ups aren't switched on yet, so nobody gets a confirmation for a message that went nowhere.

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

- The FCCF FAQ answer only says the foundation is backing the launch. Add specifics once they're confirmed.
- "There's food" appears in a few places. Make sure that's a promise the pilot can keep.
- Ticker topics (late buses, park hours, etc.) are illustrative examples, not confirmed agenda items.
- The hero's schedule scene shows 7:00 PM as an illustration of evening meetings. Swap in a real meeting time if you want it to be literal.

## Search and sharing

`index.html` carries a canonical URL, Open Graph and Twitter tags pointing at `assets/img/og.png` (1200×630), and JSON-LD for the organization and the FAQ. All of them use `https://gravy56.github.io/2200726/the-table/`. If the site moves to its own domain, update those URLs in the `<head>`. The FAQ JSON-LD copies the FAQ text, so edit both together.
