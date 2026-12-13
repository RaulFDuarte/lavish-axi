// Ponta a ponta: archify + Chrome headless de verdade (precisa do Chrome instalado).
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { promisify } from "node:util";

const run = promisify(execFile);
const CLI = new URL("../src/cli.js", import.meta.url).pathname;

test("renderiza, marca a rodada e recusa layout quebrado", { timeout: 240_000 }, async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "lavish-rafer-teste-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await cp(new URL("fixtures", import.meta.url).pathname, dir, { recursive: true });
  const md = path.join(dir, "pagina.md");

  const first = await run(process.execPath, [CLI, md, "--sem-abrir"], { timeout: 200_000 });
  assert.match(first.stdout, /Publicado/);
  const html = await readFile(path.join(dir, "pagina.html"), "utf8");
  assert.match(html, /data-lavish-node="Agent Planner \(plan next step\)"/);
  assert.match(html, /data-lavish-panel="collapsed"/);
  assert.doesNotMatch(html, /<g [^>]*role="button"[^>]*data-node-id/);
  assert.doesNotMatch(html, /lr-mudou/);

  const source = await readFile(md, "utf8");
  await writeFile(md, source.replace("entrega em 1 dia", "entrega em 2 dias"));
  const second = await run(process.execPath, [CLI, md, "--sem-abrir"], { timeout: 200_000 });
  assert.match(second.stdout, /Marcadas como alteradas: decisao/);

  await writeFile(md, source + '\n## Largo\n::: html\n<div style="width:3000px">largo demais</div>\n:::\n');
  const broken = await run(process.execPath, [CLI, md, "--sem-abrir"], { timeout: 200_000 }).catch((e) => e);
  assert.equal(broken.code, 2);
  assert.match(broken.stdout, /passa da borda direita/);
  assert.doesNotMatch(await readFile(path.join(dir, "pagina.html"), "utf8"), /largo demais/);
});
