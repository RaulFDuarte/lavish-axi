// Diagramas archify embutidos na página: o archify valida e renderiza o HTML dele; daqui sai só o
// SVG, com o CSS que ele usa escopado ao diagrama, ids prefixados (vários diagramas por página) e
// cada nó e seta marcados com data-lavish-node, para o fork do Lavish anotar bloco a bloco.
import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import postcss from "postcss";
import { getBrowser } from "./browser.js";

const run = promisify(execFile);
const ARCHIFY = process.env.LAVISH_RAFER_ARCHIFY || path.join(homedir(), ".agents/skills/archify/bin/archify.mjs");
const TYPES = new Set(["architecture", "workflow", "sequence", "dataflow", "lifecycle"]);

export async function renderArchify({ id, type, specPath }) {
  if (!TYPES.has(type)) throw new Error(`diagrama "${id}": tipo=${type} inválido. Use ${[...TYPES].join(", ")}.`);
  const dir = await mkdtemp(path.join(tmpdir(), "lavish-rafer-"));
  const out = path.join(dir, "diagrama.html");
  try {
    // O archify 3 exige meta.output relativo ao cwd na própria spec; a cópia aponta para a pasta temporária.
    let spec;
    try {
      spec = JSON.parse(await readFile(specPath, "utf8"));
    } catch (error) {
      throw new Error(`diagrama "${id}": spec inválida em ${specPath}: ${error.message}`);
    }
    spec.meta = { ...spec.meta, output: "diagrama.html" };
    const specCopy = path.join(dir, "spec.json");
    await writeFile(specCopy, JSON.stringify(spec));
    try {
      await run(
        process.execPath,
        [ARCHIFY, "deliver", type, specCopy, "diagrama.html", "--quality", "showcase", "--json"],
        {
          cwd: dir,
          timeout: 120_000,
          maxBuffer: 16 * 1024 * 1024,
        },
      );
    } catch (error) {
      const detail = String(error.stdout || error.stderr || error.message).slice(0, 4000);
      throw new Error(`diagrama "${id}" reprovado pelo archify (corrija ${specPath}):\n${detail}`);
    }
    const extracted = await extract(out, `dg-${id}`);
    return {
      svg: extracted.svg,
      css: scopeCss(extracted.css, `.lr-dg-${id}`) + `\n.lr-dg-${id} svg{${extracted.vars}}`,
    };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

async function extract(file, prefix) {
  const browser = await getBrowser();
  const page = await browser.newPage();
  try {
    await page.goto(pathToFileURL(file).href);
    await page.waitForSelector("svg[viewBox]", { timeout: 30_000 });
    return await page.evaluate((idPrefix) => {
      document.documentElement.setAttribute("data-theme", "dark");
      const svg = document.querySelector("svg[viewBox][data-preset], svg[viewBox]");
      const rules = [];
      // Regras do visualizador que atingem algum elemento do diagrama (ex.: áreas de clique sem
      // preenchimento), testadas sem pseudo-classes de estado.
      const touchesSvg = (selectorText) =>
        (selectorText || "").split(",").some((part) => {
          const plain = part.replace(/:(hover|focus|focus-visible|focus-within|active)\b/g, "").trim();
          if (!plain || /^(html|body|:root)\b/.test(plain)) return false;
          try {
            return svg.matches(plain) || Boolean(svg.querySelector(plain));
          } catch {
            return false;
          }
        });
      const used = new Set();
      for (const sheet of document.styleSheets) {
        let list;
        try {
          list = sheet.cssRules;
        } catch {
          continue;
        }
        for (const rule of list) {
          if (rule.type === 7 && /^archify-/.test(rule.name || "")) rules.push(rule.cssText);
          if (rule.type !== 1) continue;
          if (
            /(^|,)\s*(svg|:root|\[data-theme|\[data-preset|\.c-|\.t-|\.a-|\.m-)/.test(rule.selectorText || "") ||
            touchesSvg(rule.selectorText)
          ) {
            rules.push(rule.cssText);
            for (const m of rule.cssText.matchAll(/var\((--[\w-]+)/g)) used.add(m[1]);
          }
        }
      }
      const computed = getComputedStyle(svg);
      const vars = [...used].map((name) => `${name}:${computed.getPropertyValue(name).trim()};`).join("");

      const clone = svg.cloneNode(true);
      clone.removeAttribute("aria-labelledby");
      // Ids únicos por diagrama, com as referências url(#x) e href="#x" acompanhando.
      const ids = new Map();
      for (const el of clone.querySelectorAll("[id]")) {
        ids.set(el.id, `${idPrefix}-${el.id}`);
        el.id = `${idPrefix}-${el.id}`;
      }
      for (const el of clone.querySelectorAll("*")) {
        for (const attr of [...el.attributes]) {
          const value = attr.value.replace(/url\(#([^)]+)\)/g, (all, ref) =>
            ids.has(ref) ? `url(#${ids.get(ref)})` : all,
          );
          const href = /^#(.+)$/.exec(value);
          el.setAttribute(attr.name, href && ids.has(href[1]) ? `#${ids.get(href[1])}` : value);
        }
      }
      // Nós: deixam de ser botões (o Lavish não anota controles) e viram alvos de anotação.
      for (const node of clone.querySelectorAll("[data-node-id]")) {
        for (const attr of ["role", "tabindex", "aria-pressed", "aria-label"]) node.removeAttribute(attr);
        const sub = node.getAttribute("data-node-sublabel");
        node.setAttribute("data-lavish-node", node.getAttribute("data-node-label") + (sub ? ` (${sub})` : ""));
      }
      // Setas: um traço largo e invisível por cima, para dar onde clicar.
      for (const edge of clone.querySelectorAll("path[data-edge-from]")) {
        const hit = document.createElementNS("http://www.w3.org/2000/svg", "path");
        hit.setAttribute("d", edge.getAttribute("d"));
        hit.setAttribute("class", "lr-hit");
        const label = edge.getAttribute("data-edge-label");
        const from = edge.getAttribute("data-edge-from");
        const to = edge.getAttribute("data-edge-to");
        hit.setAttribute("data-lavish-node", `seta ${from} → ${to}${label ? ` (${label})` : ""}`);
        hit.id = `${idPrefix}-seta-${edge.getAttribute("data-edge-id") || `${from}-${to}`}`;
        edge.after(hit);
      }
      return { svg: clone.outerHTML, css: rules.join("\n"), vars };
    }, prefix);
  } finally {
    await page.close();
  }
}

// Prende cada regra ao contêiner do diagrama: regras de tema viram o próprio contêiner, as do tema
// claro somem (a página é sempre escura) e o resto ganha o prefixo.
export function scopeCss(css, scope) {
  const root = postcss.parse(css);
  root.walkRules((rule) => {
    if (rule.parent?.type === "atrule" && /keyframes/i.test(rule.parent.name)) return;
    const selectors = rule.selectors
      .filter((sel) => !/\[data-theme=["']?light/.test(sel))
      .map((sel) => {
        const trimmed = sel
          .trim()
          .replace(/^(:root|html)?\s*\[data-theme=["']?dark["']?\]\s*/, "")
          .replace(/^:root\s*/, "");
        if (!trimmed) return `${scope} svg`;
        return `${scope} ${trimmed}`;
      });
    if (!selectors.length) rule.remove();
    else rule.selectors = selectors;
  });
  return root.toString();
}
