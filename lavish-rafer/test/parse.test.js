import assert from "node:assert/strict";
import test from "node:test";
import { parseAttrs, parsePage, slug } from "../src/parse.js";

test("front matter, seções e blocos", () => {
  const page = parsePage(`---
titulo: "Plano"
modo: tela
---
Intro.

## Decisão
::: escolha id=plano titulo="Qual plano?" multipla
Contexto da pergunta.
- Starter: barato
  continua aqui
- Pro
:::

## Código
\`\`\`
## não é seção
::: nem bloco
\`\`\`
`);
  assert.deepEqual(page.meta, { titulo: "Plano", modo: "tela" });
  assert.deepEqual(
    page.sections.map((s) => s.id),
    ["inicio", "decisao", "codigo"],
  );
  const choice = page.sections[1].blocks.find((b) => b.kind === "escolha");
  assert.equal(choice.id, "plano");
  assert.equal(choice.attrs.multipla, true);
  assert.equal(choice.intro, "Contexto da pergunta.");
  assert.deepEqual(choice.options, [
    { id: "starter", label: "Starter", description: "barato continua aqui" },
    { id: "pro", label: "Pro", description: "" },
  ]);
  assert.match(page.sections[2].blocks[0].text, /## não é seção/);
});

test("ids repetidos ganham sufixo e erros são claros", () => {
  const page = parsePage("## A\n## A\n");
  assert.deepEqual(
    page.sections.map((s) => s.id),
    ["a", "a-2"],
  );
  assert.throws(() => parsePage("::: escolha id=x\n:::\n"), /sem alternativas/);
  assert.throws(() => parsePage("::: escolha id=x\n- a\n"), /sem ":::" de fechamento/);
  assert.throws(() => parsePage("::: foo\n:::\n"), /Bloco desconhecido/);
});

test("atributos e slug", () => {
  assert.deepEqual(parseAttrs('id=a titulo="Com espaço" multipla'), { id: "a", titulo: "Com espaço", multipla: true });
  assert.equal(slug("Ação Rápida!"), "acao-rapida");
});
