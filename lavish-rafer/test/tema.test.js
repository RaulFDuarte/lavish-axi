import assert from "node:assert/strict";
import test from "node:test";
import { renderPage } from "../src/render.js";

const changed = { sections: new Set(), lines: new Map() };
const page = (meta) => renderPage({ meta, sections: [] }, { diagrams: new Map(), changed });

test("tema: dia ou noite fixa o tema e dispensa a troca pelo horário", () => {
  for (const tema of ["dia", "noite"]) {
    const html = page({ tema });
    assert.match(html, new RegExp(`<html [^>]*data-theme="${tema}"`));
    assert.doesNotMatch(html, /getHours/);
  }
});

test("sem tema, a página segue o horário", () => {
  assert.match(page({}), /getHours/);
  assert.match(page({ tema: "azul" }), /getHours/);
});
