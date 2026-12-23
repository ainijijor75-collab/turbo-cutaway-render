import fs from "node:fs";
import path from "node:path";
import { openScene, closeScene, root } from "./lib.mjs";

const times = (process.argv[2] || "2,6,11,16,21").split(",").map(Number);
const sceneName = process.argv[3] || "turbo";
const outDir = path.join(root, "preview");
fs.mkdirSync(outDir, { recursive: true });
const ctx = await openScene(1280, 720, sceneName);
for (const t of times) {
  await ctx.page.evaluate((tt) => window.seekTo(tt), t);
  await ctx.page.screenshot({ path: path.join(outDir, `t${String(t).padStart(2, "0")}.png`) });
  console.log("preview", t);
}
await closeScene(ctx);
