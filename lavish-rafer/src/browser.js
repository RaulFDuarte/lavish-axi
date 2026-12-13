// Chrome headless compartilhado (extração de diagramas e checagem de layout).
import { existsSync } from "node:fs";
import { chromium } from "playwright-core";

const CANDIDATES = [
  process.env.LAVISH_RAFER_CHROME,
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
];

let browserPromise = null;

export function getBrowser() {
  if (!browserPromise) {
    const executablePath = CANDIDATES.find((p) => p && existsSync(p));
    if (!executablePath)
      throw new Error("Chrome não encontrado. Defina LAVISH_RAFER_CHROME com o caminho do executável.");
    browserPromise = chromium.launch({ executablePath, args: ["--allow-file-access-from-files"] });
  }
  return browserPromise;
}

export async function closeBrowser() {
  if (!browserPromise) return;
  const browser = await browserPromise;
  browserPromise = null;
  await browser.close();
}
