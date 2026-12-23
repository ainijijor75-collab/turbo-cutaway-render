import fs from "node:fs";
import path from "node:path";
import { openScene, closeScene, arg, root } from "./lib.mjs";

const start = parseInt(arg("start", "0"), 10);
const end = parseInt(arg("end", "48"), 10);
const fps = parseFloat(arg("fps", "24"));
const outDir = path.resolve(root, arg("out", "frames"));
fs.mkdirSync(outDir, { recursive: true });

const ctx = await openScene(1280, 720);
const t0 = Date.now();
for (let f = start; f < end; f++) {
  await ctx.page.evaluate((t) => window.seekTo(t), f / fps);
  const name = `frame-${String(f).padStart(5, "0")}.png`;
  await ctx.page.screenshot({ path: path.join(outDir, name) });
  if ((f - start + 1) % 12 === 0) console.log(`chunk ${start}-${end}: ${f - start + 1}/${end - start} frames`);
}
await closeScene(ctx);
console.log(JSON.stringify({ ok: true, start, end, fps, ms: Date.now() - t0 }));
