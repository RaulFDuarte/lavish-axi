// Estado entre publicações, para marcar só o que mudou na última rodada.
// ultimo = versão publicada agora; base = a anterior a ela. Cada versão: { hashes, linhas } por seção.
import { readFile, writeFile } from "node:fs/promises";

export async function readState(file) {
  try {
    const state = JSON.parse(await readFile(file, "utf8"));
    // Formato antigo (só hashes) vira versão sem linhas.
    const upgrade = (v) => (v && !v.hashes ? { hashes: v, linhas: {} } : v);
    return { base: upgrade(state.base), ultimo: upgrade(state.ultimo) };
  } catch {
    return { base: null, ultimo: null };
  }
}

function same(a, b) {
  return JSON.stringify(a?.hashes) === JSON.stringify(b?.hashes);
}

// Republicar o mesmo conteúdo (ex.: só para corrigir layout) mantém as marcas da rodada atual.
// Devolve as seções alteradas e, para cada seção que já existia, as linhas novas dela.
export function changes(state, current) {
  const reference = state.ultimo && same(current, state.ultimo) ? state.base : state.ultimo;
  const sections = new Set();
  const lines = new Map();
  if (!reference) return { sections, lines };
  for (const [id, hash] of Object.entries(current.hashes)) {
    if (reference.hashes[id] === hash) continue;
    sections.add(id);
    const before = reference.linhas?.[id];
    if (!before) continue;
    const old = new Set(before);
    lines.set(id, new Set(current.linhas[id].filter((line) => line && !old.has(line))));
  }
  return { sections, lines };
}

export async function writeState(file, state, current) {
  if (same(current, state.ultimo)) return;
  await writeFile(file, JSON.stringify({ base: state.ultimo, ultimo: current }, null, 2) + "\n");
}
