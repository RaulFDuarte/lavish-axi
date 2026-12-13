#!/usr/bin/env node
// lavish-rafer <pagina.md> [--forcar] [--sem-abrir]
//
// Lê o Markdown, renderiza no tema Rafer, checa o layout num Chrome headless e só então publica
// <pagina>.html ao lado (o Lavish recarrega sozinho). Na primeira vez abre a sessão no Lavish.
// Seções que mudaram desde a última versão publicada ganham contorno; na rodada seguinte, somem.
import { execFile } from "node:child_process";
import { copyFile, cp, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { renderArchify } from "./archify.js";
import { closeBrowser } from "./browser.js";
import { checkLayout } from "./layout-check.js";
import { parsePage } from "./parse.js";
import { ASSET_DIR, pageVersion, renderPage } from "./render.js";
import { changes, readState, writeState } from "./state.js";

const run = promisify(execFile);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const RAFER_CSS =
  process.env.LAVISH_RAFER_CSS || fileURLToPath(new URL("../../rafer-ui/rafer-ui.css", import.meta.url));

const USAGE = `Uso: lavish-rafer <pagina.md> [--forcar] [--sem-abrir]
  --forcar     publica mesmo com problemas de layout (use só para falso positivo)
  --sem-abrir  não abre a sessão no Lavish na primeira publicação`;

async function main(argv) {
  const flags = new Set(argv.filter((a) => a.startsWith("--")));
  const [input] = argv.filter((a) => !a.startsWith("--"));
  if (!input || flags.has("--help")) {
    console.log(USAGE);
    return flags.has("--help") ? 0 : 1;
  }
  const source = path.resolve(input);
  const dir = path.dirname(source);
  const base = path.basename(source).replace(/\.md$/i, "");
  const htmlFile = path.join(dir, `${base}.html`);
  const stateFile = path.join(dir, `.${base}.estado.json`);

  const page = parsePage(await readFile(source, "utf8"));

  const diagrams = new Map();
  for (const section of page.sections) {
    for (const block of section.blocks.filter((b) => b.kind === "diagrama")) {
      const spec = block.attrs.arquivo || block.attrs.json;
      if (!spec || !block.attrs.tipo)
        throw new Error(`diagrama "${block.id}": informe tipo= e arquivo= (spec JSON do archify).`);
      diagrams.set(
        block.id,
        await renderArchify({ id: block.id, type: block.attrs.tipo, specPath: path.resolve(dir, spec) }),
      );
    }
  }

  const version = pageVersion(page.sections);
  const state = await readState(stateFile);
  const changed = changes(state, version);

  await mkdir(path.join(dir, ASSET_DIR), { recursive: true });
  await copyFile(RAFER_CSS, path.join(dir, ASSET_DIR, "rafer.css"));
  // Fontes ao lado do tema (fonts/); um tema próprio via LAVISH_RAFER_CSS pode não ter.
  await cp(path.join(path.dirname(RAFER_CSS), "fonts"), path.join(dir, ASSET_DIR, "fonts"), { recursive: true }).catch(
    (error) => {
      if (error.code !== "ENOENT") throw error;
    },
  );
  for (const asset of ["pagina.css", "runtime.js"]) {
    await copyFile(path.join(HERE, "../assets", asset), path.join(dir, ASSET_DIR, asset));
  }

  const html = renderPage(page, { diagrams, changed });
  const candidate = path.join(dir, `.${base}.verificacao.html`);
  await writeFile(candidate, html);
  const problems = await checkLayout(candidate);
  if (problems.length && !flags.has("--forcar")) {
    await rm(candidate, { force: true });
    console.log(`Layout reprovado; ${path.basename(htmlFile)} não foi alterado. Corrija o Markdown e rode de novo:`);
    for (const p of problems) console.log(`- ${p}`);
    return 2;
  }
  await rename(candidate, htmlFile);
  const firstPublish = !state.ultimo;
  await writeState(stateFile, state, version);

  console.log(`Publicado: ${htmlFile}`);
  if (changed.sections.size) console.log(`Marcadas como alteradas: ${[...changed.sections].join(", ")}`);
  if (problems.length) console.log(`Publicado com ${problems.length} aviso(s) de layout ignorado(s) por --forcar.`);
  if (firstPublish && !flags.has("--sem-abrir")) {
    const { stdout } = await run("lavish-axi", [htmlFile], { timeout: 60_000 });
    const url = /url: "?([^"\n]+)"?/.exec(stdout)?.[1];
    if (url) console.log(`Aberto no Lavish: ${url}`);
  }
  console.log(`Aguarde o feedback com: lavish-axi poll ${htmlFile}`);
  return 0;
}

main(process.argv.slice(2))
  .then(async (code) => {
    await closeBrowser();
    process.exitCode = code;
  })
  .catch(async (error) => {
    await closeBrowser();
    console.error(error.message);
    process.exitCode = 1;
  });
