// Estado entre publicações, para contornar só as seções da última rodada.
// ultimo = hashes da versão publicada agora; base = da versão anterior a ela.
import { readFile, writeFile } from "node:fs/promises";

export async function readState(file) {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch {
    return { base: null, ultimo: null };
  }
}

function same(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

// Republicar o mesmo conteúdo (ex.: só para corrigir layout) mantém as marcas da rodada atual.
export function changedSections(state, current) {
  const reference = state.ultimo && same(current, state.ultimo) ? state.base : state.ultimo;
  if (!reference) return new Set();
  return new Set(Object.keys(current).filter((id) => reference[id] !== current[id]));
}

export async function writeState(file, state, current) {
  if (same(current, state.ultimo)) return;
  const next = { base: state.ultimo, ultimo: current };
  await writeFile(file, JSON.stringify(next, null, 2) + "\n");
}
