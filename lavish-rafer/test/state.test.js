import assert from "node:assert/strict";
import test from "node:test";
import { changes } from "../src/state.js";

const v = (hashes, linhas = {}) => ({ hashes, linhas });

test("primeira publicação não marca nada", () => {
  const c = changes({ base: null, ultimo: null }, v({ a: "1" }));
  assert.deepEqual([...c.sections], []);
});

test("marca seção alterada e as linhas novas dela; seção nova só no nível da seção", () => {
  const state = { base: null, ultimo: v({ a: "1", b: "1" }, { a: ["x"], b: ["| r1 |", "| r2 |"] }) };
  const c = changes(state, v({ a: "1", b: "2", c: "1" }, { a: ["x"], b: ["| r1 |", "| r2 |", "| r3 |"], c: ["y"] }));
  assert.deepEqual([...c.sections], ["b", "c"]);
  assert.deepEqual([...c.lines.get("b")], ["| r3 |"]);
  assert.equal(c.lines.has("c"), false);
});

test("republicar o mesmo conteúdo mantém as marcas da rodada", () => {
  const state = { base: v({ a: "1", b: "1" }, { b: ["old"] }), ultimo: v({ a: "1", b: "2" }, { b: ["old", "new"] }) };
  const c = changes(state, v({ a: "1", b: "2" }, { b: ["old", "new"] }));
  assert.deepEqual([...c.sections], ["b"]);
  assert.deepEqual([...c.lines.get("b")], ["new"]);
});
