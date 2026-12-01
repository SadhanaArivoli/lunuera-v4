# Luneura

Luneura is a private, self-support website for autistic girls and women. It offers a set of interactive, local-first tools, journaling, a support kit, communication cards, planning, reflective self-check-ins, plain-language explanations, cited research, first-person stories, and a hand-picked resource directory, gathered into a personal, private "scrapbook" (My Luneura) that never leaves the user's own browser.

Luneura does not diagnose, treat, or replace professional care. It is a support tool, not a clinical one.

## About this project

This is an **ASDRP** project conducted under the **Sahar Jahanikia Lab**.

**Editors:** Sadhana Arivoli

## What's inside

| Space | What it does |
|---|---|
| **Journal** | Private, multi-entry writing with customizable cover, paper, and font. Entries are never surfaced elsewhere without an explicit, separate "keep" action. |
| **Support kit** | Try different coping supports, record what actually helped, and build a kit that's genuinely personal. |
| **Communicate** | Prepare communication cards in advance for moments that are hard to explain in the moment. |
| **Plan** | Sort what's happening into Now / Later / Not Today, a gentler alternative to a to-do list. |
| **Understand** | Plain-language explanations of common autistic experiences, without labels or checklists. |
| **Evidence (Research)** | Real, cited research on autism, with full citations, links, and stated limitations. |
| **Notice Patterns** | A short, age-aware check-in (adapted from Luneura's original guided assessment) with plain-language category results, light scoring, never a diagnosis. |
| **Coping Skills Lab** | A small 3D studio of four optional activities (Grounding Garden, Breathing Orb, Sensory Table, Thoughts & Feelings Box), each with a full 2D alternative. Nothing is saved unless you choose it. See `docs-coping-lab.md`. |
| **Calm Reset** | A guided, autonomy-respecting way to step back when things feel like a lot. Nothing is forced. |
| **Stories** | First-person perspectives from other autistic people, clearly labeled as editorial, not case studies. |
| **Resources** | Hand-picked outside organizations and support, including a clearly separated urgent/crisis pathway. |
| **Parents & Supporters** | Guidance for the people around an autistic person, without assuming internal states. |
| **My Luneura** | A private scrapbook pulling together everything the user has chosen to keep, journal pages, kit items, plans, saved research, and more. |
| **Trust** | Privacy, sourcing, and boundaries, explained plainly. |

A short guided tour introduces every space on first visit, and can be replayed anytime from **Make this easier → Replay the welcome tour**.

## Privacy

Luneura runs entirely client-side. There is no account, no server, and no analytics, everything is stored in the browser's `localStorage` on the user's own device, and can be exported or deleted at any time from **My Luneura**. Nothing is sent anywhere automatically. The one optional exception is **Luna**, a voice and text AI guide (see `luna/`): it runs on ElevenLabs and only loads after the visitor agrees in a consent dialog. Clear `agentId` in `luna/luna-config.js` to switch her off.

## Tech stack

Plain HTML, CSS, and vanilla JavaScript. No framework, no build step, no analytics; the only external service is the optional, consent-gated Luna agent. The optional 3D views use a local copy of three.js and prebuilt `.glb` models in `assets/3d/`. The Blender build scripts described in `docs-coping-lab.md` and `docs-3d-scrapbook.md` (`blender-src/`) are not included in this repository.

## Running locally

```bash
python3 -m http.server 3021
```

Then open `http://localhost:3021`.

## Tests and cache-busting

```bash
npm test         # node --test suites (also run by GitHub Actions on every push)
npm run stamp    # refresh the ?v= hashes on scripts/styles in index.html and demo/demo.html
```

Script and stylesheet links carry a `?v=` hash of the file's contents so browsers fetch new versions after a change. After editing a JS or CSS file, run `npm run stamp`; `npm test` fails if a stamp is out of date.

## Project structure

```
luneura-v4/
├── index.html           # Shell: header, nav, preferences panel
├── app.js               # All routing, state, and rendering logic
├── styles.css            # Full design system and layout
├── assessment-bank.js    # Question banks for Notice Patterns
├── scrapbook3d.js        # 3D My Luneura book (see docs-3d-scrapbook.md)
├── lab/                  # Coping Skills Lab modules + styles (see docs-coping-lab.md)
├── luna/                 # Optional, consent-gated Luna voice/text guide
├── demo/                 # Cinematic walkthrough (demo/demo.html)
├── vendor/               # Local three.js and ElevenLabs widget (no CDN)
├── tests/                # node --test suites (npm test)
├── tools/                # stamp-versions.mjs, build-character-vectors.sh
└── assets/                # Static assets, including assets/3d/*.glb
```

## License

All rights reserved by the Luneura team for now. See `LICENSE`. Third-party components keep their own licenses, listed in `THIRD_PARTY_NOTICES.md`.

## Browser support

Luneura needs JavaScript and a current browser: Chrome and Edge 111 or newer, Firefox 121 or newer, and Safari 16.4 or newer, on computers, phones and tablets. These minimums come from the features the code uses: CSS `color-mix()` (Chrome 111, Firefox 113, Safari 16.2), the `:has()` selector (Chrome 105, Firefox 121, Safari 15.4), and import maps for the 3D views (Chrome 89, Firefox 108, Safari 16.4). They have not been tested on every version. Older browsers show a notice, and the 3D views may not work.
