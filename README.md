# Turbo Cutaway Render

A 24-second Indonesian explainer video about how a car turbocharger works,
with a 3D cutaway scene (Three.js) rendered **in parallel on GitHub Actions**:
12 jobs each render 2 seconds of frames, then a merge job encodes the MP4,
adds Indonesian narration, and publishes it as a release asset.

## Layout

- `scene/index.html` — deterministic scene; `window.seekTo(t)` renders time `t`
- `render/render-chunk.mjs` — renders a frame range to PNGs with Playwright
- `render/preview.mjs` — renders still previews at given timestamps
- `narration.txt` — narration script (edge-tts, id-ID-ArdiNeural)
- `.github/workflows/render.yml` — parallel render pipeline

## Local preview

```bash
npm install
npx playwright-core install chromium --only-shell
node render/preview.mjs 2,6,11,16,21
```
