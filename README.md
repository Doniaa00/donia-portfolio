# Donia Mabrouk, AI Engineer: portfolio

![Portfolio preview](assets/social-preview.jpg)

A 3D portfolio in which one set of 12,000 metal bars re-forms into each project's subject: a sphere wrapped in a voice spectrogram, a spectrogram landscape, a customer field with its rare fraud cases lit, a pharmacy stock wall, a face relief and a skill network.

All professional content comes from `assets/cv.pdf`.

## Run it

The built files are committed, so there is nothing to install. Open `index.html`, or serve the folder (needed for the microphone in some browsers):

```bash
python -m http.server 8000
```

Then open http://localhost:8000.

## Change it

| To change | Edit | Then |
| --- | --- | --- |
| Text, links, projects | `index.html` | reload |
| Colours, type, layout | `css/site.css` | reload |
| Your CV | replace `assets/cv.pdf`, then update the text in `index.html` | reload |
| Behaviour or 3D scenes | `src/` | `npm install` once, then `npm run build` |
| Skill labels in the 3D network | `src/skills.js` | `npm run build` |

Never edit `js/` by hand: it is generated from `src/`.

## Structure

```text
index.html            All content, readable without JavaScript
css/site.css          Design tokens and layout
src/site.js           Navigation, filter, dialogs, contact form, microphone
src/scenes.js         3D stage: shaders, lighting, scene poses, adaptive quality
src/formations.js     Where each bar goes in each scene
src/spectrogram.js    Generated speech-like signal
src/wave.js           2D waveform
src/skills.js         Skill groups from the CV
js/                   Built bundles
assets/               CV, portrait, font, still images
tools/capture.py      Re-renders the still images and social preview
donia.html            Redirect kept for old links
```

Libraries: Three.js, GSAP ScrollTrigger, Lenis, Lucide icons, Mona Sans (SIL Open Font License).

## How it degrades

- No WebGL: pre-rendered stills replace the scenes. Preview with `index.html?no3d`.
- Reduced motion: no smooth scroll, tilt or continuous animation.
- Slow devices: resolution drops first, then the scene only redraws when something changes.
- Phones: 5,200 bars instead of 12,000.

The microphone starts only after a click. Audio is analysed in the browser and is never recorded or sent.

## Publish on GitHub Pages

Repository **Settings → Pages → Deploy from a branch → `main` / root**. The address is https://doniaa00.github.io/donia-portfolio/.
