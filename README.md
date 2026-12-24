# Donia Mabrouk, AI Engineer: portfolio

![Portfolio preview](assets/social-preview.jpg)

A light-first 3D portfolio with a navy dark theme. The first screen puts the portrait inside a 3D network; projects slide as cards, and a "model card" turns over. Profile, experience, education and skills come from `assets/cv.pdf`; project facts come from the project repositories.

## Run it

The built files are committed, so there is nothing to install. Double-click `index.html`, or serve the folder (some browsers need this for the microphone):

```bash
python -m http.server 8000
```

Then open http://localhost:8000.

## Change it

| To change | Edit | Then |
| --- | --- | --- |
| Text, links, projects | `index.html` | reload |
| Colours, type, layout | `css/site.css` (base tokens at the top, current look in the last part) | `npm run stamp`, reload |
| Credly profile and badges | `data/credly.js` | `npm run stamp`, reload |
| CV | replace `assets/cv.pdf` and update the text in `index.html` | reload |
| Behaviour or 3D | `src/` | `npm install` once, then `npm run build` |
| Skills and where each was used | `index.html`, list `tiles` | reload |
| Figures behind the 3D charts | `src/project-data.js` | `npm run build` |

`npm run stamp` gives the files a new address, so visitors never see a new page with an old stylesheet. `npm run build` does it too.

Never edit `js/` by hand: it is generated from `src/`.

## Credly

`data/credly.js` holds the public profile URL and public badges. Only `credly.com/users/...` and `credly.com/badges/...` addresses are accepted; the private dashboard address is ignored. It holds the badges that match credentials in the CV. If it is empty, the page lists the CV credentials without claiming they are verified.

## Structure

```text
index.html            All content, readable without JavaScript
css/site.css          Theme tokens and layout
data/credly.js        Public Credly data
src/site.js           Navigation, theme, audio lab, dialogs, Credly, form, scroll motion
src/cards.js          Model card, project cards, skill filter
src/scenes.js         3D renderer shared by every view, adaptive quality
src/lattice.js        Hero network
src/formations.js     Bar layouts for the project scenes, built square to the page grid
src/project-data.js   Real figures behind the STEG and RAG scenes, with their source
src/lighting.js       Light and dark studio lighting
src/spectrogram.js    Generated speech-like signal
src/wave.js           2D waveform
src/skills.js         Skill groups used by the bar layouts
js/                   Built bundles
assets/               CV, portrait and its cutout, fonts, still images
tools/                Screenshot and still-image scripts
donia.html            Redirect kept for old links
```

Libraries: Three.js, GSAP ScrollTrigger, Lenis, Lucide icons. Fonts: Newsreader and Schibsted Grotesk (SIL Open Font License).

## Design rules

- Twelve columns. Project text sits in columns 1 to 5, its scene in 6 to 12, three facts below.
- Headlines are large and sans, with one phrase in serif italic. Type sizes are `--t1` to `--t6` in `css/site.css`.
- Each skill tile names the project or job where the skill was used. Leave it empty rather than guess.
- 3D scenes face the page squarely, and their front edge spans the full frame so labels underneath line up. Each one shows something about its project, and the caption says what is real and what is illustrative.

## How it degrades

- No WebGL: still images replace the 3D views. Preview with `index.html?no3d`.
- Reduced motion: no smooth scroll, tilt or continuous animation.
- Slow devices: resolution drops first, then views redraw only when something changes.
- Off-screen 3D views are not drawn. Phones use 5,200 bars instead of 12,000.

The microphone starts only after a click. Audio is analysed in the browser and is never recorded or sent.

## Publish on GitHub Pages

Repository **Settings → Pages → Deploy from a branch → `main` / root**. The address is https://doniaa00.github.io/donia-portfolio/.
