import fs from "node:fs";
import path from "node:path";
import { openScene, closeScene, arg, root } from "./lib.mjs";

// Generic scene renderer.
//   node render/render-chunk.mjs --scene turbo --chunk 3 --chunks 12
// Scene config lives in scenes/<scene>/config.json
// (duration, fps, width, height). Legacy --start/--end/--fps still work.
const scene = arg("scene", "turbo");
const cfgPath = path.join(root, "scenes", scene, "config.json");
const cfg = fs.existsSync(cfgPath)
  ? JSON.parse(fs.readFileSync(cfgPath, "utf8"))
  : {};
const duration = cfg.duration ?? 24;
const fps = parseFloat(arg("fps", String(cfg.fps ?? 24)));
const width = cfg.width ?? 1280;
const height = cfg.height ?? 720;
const totalFrames = Math.round(duration * fps);

let start, end;
if (process.argv.includes("--chunk")) {
  const chunk = parseInt(arg("chunk", "0"), 10);
  const chunks = parseInt(arg("chunks", "12"), 10);
  const per = Math.ceil(totalFrames / chunks);
  start = chunk * per;
  end = Math.min(totalFrames, start + per);
} else {
  start = parseInt(arg("start", "0"), 10);
  end = parseInt(arg("end", String(totalFrames)), 10);
}
const outDir = path.resolve(root, arg("out", "frames"));
fs.mkdirSync(outDir, { recursive: true });

const ctx = await openScene(width, height, scene);
const t0 = Date.now();
for (let f = start; f < end; f++) {
  await ctx.page.evaluate((t) => window.seekTo(t), f / fps);
  const name = `frame-${String(f).padStart(5, "0")}.png`;
  await ctx.page.screenshot({ path: path.join(outDir, name) });
  if ((f - start + 1) % 12 === 0)
    console.log(`[${scene}] chunk ${start}-${end}: ${f - start + 1}/${end - start} frames`);
}
await closeScene(ctx);
console.log(JSON.stringify({ ok: true, scene, start, end, fps, totalFrames, ms: Date.now() - t0 }));
