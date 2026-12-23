import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png" };

export async function openScene(width = 1280, height = 720, scene = "turbo") {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p.endsWith("/")) p += "index.html";
    const file = path.join(root, p);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404); res.end("not found"); return;
    }
    res.writeHead(200, { "content-type": MIME[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const port = server.address().port;

  const exe = process.env.CHROME_PATH;
  const browser = await chromium.launch({
    headless: true,
    ...(exe && fs.existsSync(exe) ? { executablePath: exe } : {}),
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--enable-webgl", "--use-angle=swiftshader", "--hide-scrollbars", "--mute-audio"],
  });
  const page = await browser.newPage({ viewport: { width, height } });
  page.on("pageerror", (e) => console.error("pageerror:", e.message));
  await page.goto(`http://127.0.0.1:${port}/scenes/${scene}/`, { waitUntil: "load" });
  await page.waitForFunction(() => window.READY === true, null, { timeout: 30000 });
  return { browser, page, server };
}

export async function closeScene({ browser, server }) {
  await browser.close();
  server.close();
}

export function arg(name, fallback) {
  const i = process.argv.indexOf("--" + name);
  return i >= 0 && process.argv[i + 1] !== undefined ? process.argv[i + 1] : fallback;
}
