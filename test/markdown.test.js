import assert from "node:assert/strict";
import test from "node:test";
import { md, splitHighlighted } from "../src/markdown.js";

test("código ganha cor, número de linha e caminho", () => {
  const html = md.render("```ts src/a.ts\nconst x = 1;\nfunction f() {}\n```\n");
  assert.match(html, /<figcaption><span>src\/a\.ts<\/span><span>ts<\/span><\/figcaption>/);
  assert.match(html, /<td class="lr-n">2<\/td>/);
  assert.match(html, /hljs-keyword/);
});

test("diff numera linhas antigas e novas e marca + e -", () => {
  const html = md.render("```diff ts login.ts\n a();\n-b();\n+c();\n```\n");
  assert.match(html, /<tr class="del"><td class="lr-n">2<\/td><td class="lr-n"><\/td>/);
  assert.match(html, /<tr class="add"><td class="lr-n"><\/td><td class="lr-n">2<\/td>/);
});

test("spans que atravessam linhas são fechados e reabertos", () => {
  assert.deepEqual(splitHighlighted('<span class="c">a\nb</span>'), [
    '<span class="c">a</span>',
    '<span class="c">b</span>',
  ]);
});

test("marcadores de cor e selos", () => {
  const html = md.renderInline("++subiu 12%++ !!caiu!! ==talvez== [!alta] C++ e C++");
  assert.match(html, /<span class="lr-bom">subiu 12%<\/span>/);
  assert.match(html, /<span class="lr-ruim">caiu<\/span>/);
  assert.match(html, /<span class="lr-atencao">talvez<\/span>/);
  assert.match(html, /rf-chip--error">alta</);
  assert.match(html, /C\+\+ e C\+\+/);
});

test("linha nova de tabela e item novo de lista ganham destaque", () => {
  const src = "| a | b |\n|---|---|\n| 1 | 2 |\n| 3 | 4 |\n\n- velho\n- novo\n";
  const html = md.render(src, { novas: new Set(["| 3 | 4 |", "- novo"]) });
  assert.match(html, /<tr class="lr-novo">\n<td>3<\/td>/);
  assert.match(html, /<li class="lr-novo">novo<\/li>/);
  assert.doesNotMatch(html, /<li class="lr-novo">velho/);
});
