// Checagem de layout antes de o humano ver a página: transbordo horizontal, texto cortado, imagem
// quebrada e erro de script, em largura de desktop e de celular. O agente corrige e renderiza de novo.
import { pathToFileURL } from "node:url";
import { getBrowser } from "./browser.js";

const VIEWPORTS = [
  { name: "desktop", width: 1400, height: 900 },
  { name: "celular", width: 390, height: 844 },
];

export async function checkLayout(htmlFile) {
  const browser = await getBrowser();
  const problems = [];
  for (const viewport of VIEWPORTS) {
    const page = await browser.newPage({ viewport: { width: viewport.width, height: viewport.height } });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    try {
      await page.goto(pathToFileURL(htmlFile).href, { waitUntil: "load" });
      await page.evaluate(() => document.fonts?.ready);
      await page.waitForTimeout(300);
      const found = await page.evaluate(inspectPage);
      for (const item of found) problems.push(`[${viewport.name}] ${item}`);
      for (const message of errors) problems.push(`[${viewport.name}] erro de script: ${message}`);
    } finally {
      await page.close();
    }
  }
  return [...new Set(problems)].slice(0, 25);
}

// Roda dentro da página.
function inspectPage() {
  const out = [];
  const width = document.documentElement.clientWidth;
  const describe = (el) => {
    const id = el.closest("[id]")?.id;
    const text = (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 60);
    return `<${el.tagName.toLowerCase()}>${id ? ` em #${id}` : ""}${text ? ` "${text}"` : ""}`;
  };
  if (document.documentElement.scrollWidth > width + 1) {
    out.push(`a página rola na horizontal (${document.documentElement.scrollWidth}px de conteúdo em ${width}px)`);
  }
  const reported = [];
  for (const el of document.querySelectorAll("main *")) {
    if (reported.some((r) => r.contains(el))) continue;
    const style = getComputedStyle(el);
    if (style.position === "fixed" || el.closest("svg")) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) continue;
    if (rect.right > width + 1 && !el.closest("[data-lr-rola]")) {
      out.push(`${describe(el)} passa da borda direita (${Math.round(rect.right)}px > ${width}px)`);
      reported.push(el);
      continue;
    }
    const clips = /hidden|clip/.test(style.overflowX) || style.textOverflow === "ellipsis";
    if (clips && el.scrollWidth > el.clientWidth + 1) {
      out.push(`${describe(el)} tem conteúdo cortado na horizontal`);
      reported.push(el);
    }
    if (el.tagName === "IMG" && el.complete && el.naturalWidth === 0)
      out.push(`imagem quebrada: ${el.getAttribute("src")}`);
  }
  return out.slice(0, 15);
}
