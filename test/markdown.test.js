import assert from "node:assert/strict";
import test from "node:test";
import { md, splitHighlighted } from "../src/markdown.js";

test("código ganha cor, número de linha e caminho", () => {
  const html = md.render("```ts src/a.ts\nconst x = 1;\nfunction f() {}\n```\n");
  assert.match(html, /<figcaption><span>src\/a\.ts<\/span><span>ts<\/span><\/figcaption>/);
  assert.match(html, /<td class="lr-n">2<\/td>/);
  assert.match(html, /hljs-keyword/);
});

test("diff lado a lado pareia remoção e adição vizinhas", () => {
  const html = md.render("```diff login.txt\n a\n-b\n+c\n+d\n```\n");
  assert.match(html, /lr-lado/);
  assert.match(
    html,
    /<tr><td class="lr-n del">2<\/td><td class="lr-l del">b<\/td><td class="lr-n add">2<\/td><td class="lr-l add">c<\/td><\/tr>/,
  );
  assert.match(html, /<tr><td class="lr-n vazio"><\/td><td class="lr-l vazio"><\/td><td class="lr-n add">3<\/td>/);
});

test("IDs citáveis e células de nível", () => {
  assert.match(
    md.renderInline("[#P1 alta] grave [#D2] neutro"),
    /<span class="lr-id lr-id--error" title="alta">P1\.<\/span> grave <span class="lr-id">D2\.<\/span>/,
  );
  assert.equal(md.renderInline("[#P1 inexistente]"), "[#P1 inexistente]");
  const html = md.render("| Risco | Impacto |\n|---|---|\n| x | Alto |\n| y | Média |\n| z | Alta demais |\n");
  assert.match(html, /<td class="lr-nivel lr-nivel--error">Alto<\/td>/);
  assert.match(html, /<td class="lr-nivel lr-nivel--warn">Média<\/td>/);
  assert.match(html, /<td>Alta demais<\/td>/);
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
