# Explainer Render Pipeline

Reusable pipeline for short explainer videos, rendered **in parallel on
GitHub Actions**: 12 jobs each render a slice of the frames, then a merge
job encodes the MP4, adds narration (edge-tts), and publishes it as a
release asset. First scene: `turbo` (how a car turbocharger works, cutaway).

## Adding a new topic

Create a folder under `scenes/`:

```
scenes/<name>/
  index.html      deterministic scene; window.seekTo(t) renders time t,
                  window.READY = true when loaded
  narration.txt   narration script
  config.json     {"title": "...", "duration": 24, "fps": 24,
                   "width": 1280, "height": 720,
                   "voice": "id-ID-ArdiNeural", "voiceRate": "+8%"}
```

Then render it either way:

- **Manual:** Actions tab → "Render explainer video" → Run workflow →
  scene = `<name>`
- **On push:** put `<name>` in `.render-scene` and push to `main`

Output: `<name>.mp4` + `<name>-poster.png` as a workflow artifact and a
release tagged `render-<name>-<run>`.

## Layout

- `scenes/<name>/` — one folder per video topic
- `render/render-chunk.mjs` — renders one chunk (`--scene --chunk --chunks`)
- `render/merge.sh` — installs ffmpeg if needed, encodes `<scene>.mp4`
- `render/preview.mjs` — still previews at given timestamps
- `.github/workflows/render.yml` — parallel render pipeline
- `.render-scene` — scene rendered on push

## Local preview

```bash
npm install
npx playwright-core install chromium --only-shell
node render/preview.mjs 2,6,11,16,21
```
