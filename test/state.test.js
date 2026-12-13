import assert from "node:assert/strict";
import test from "node:test";
import { changedSections } from "../src/state.js";

test("primeira publicação não marca nada", () => {
  assert.deepEqual([...changedSections({ base: null, ultimo: null }, { a: "1" })], []);
});

test("marca só o que mudou desde a última publicação, inclusive seção nova", () => {
  const state = { base: null, ultimo: { a: "1", b: "1" } };
  assert.deepEqual([...changedSections(state, { a: "1", b: "2", c: "1" })], ["b", "c"]);
});

test("republicar o mesmo conteúdo mantém as marcas da rodada", () => {
  const state = { base: { a: "1", b: "1" }, ultimo: { a: "1", b: "2" } };
  assert.deepEqual([...changedSections(state, { a: "1", b: "2" })], ["b"]);
});
