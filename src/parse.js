// Lê o Markdown da página: front matter simples, seções (cada "## " abre uma) e blocos ":::".
//
// Formato dos blocos (abre com "::: tipo atributos", fecha com ":::" sozinho na linha):
//   ::: escolha id=plano titulo="Qual plano?" multipla
//   - Starter: descrição em markdown
//   - Pro
//   :::
//   ::: diagrama tipo=workflow arquivo=fluxo.json      (archify)
//   ::: quadro                                        (Mermaid que vira whiteboard Excalidraw)
//   ::: resumo                                        (destaque no topo: conclusão e números-chave)
//   ::: html                                          (HTML livre)

export function parsePage(source) {
  const { meta, body } = splitFrontMatter(source.replace(/\r\n/g, "\n"));
  const sections = [];
  let current = newSection(null);
  const lines = body.split("\n");
  let inFence = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence;
    const heading = inFence ? null : /^## (.+)$/.exec(line);
    if (heading) {
      pushSection(sections, current);
      current = newSection(heading[1].trim());
      continue;
    }
    const open = inFence ? null : /^:::\s*([a-zà-ú]+)\s*(.*)$/i.exec(line);
    if (open) {
      const inner = [];
      i++;
      while (i < lines.length && lines[i].trim() !== ":::") inner.push(lines[i++]);
      if (i >= lines.length) throw new Error(`Bloco "::: ${open[1]}" sem ":::" de fechamento.`);
      current.blocks.push(directive(open[1].toLowerCase(), parseAttrs(open[2]), inner.join("\n")));
      continue;
    }
    const last = current.blocks.at(-1);
    if (last?.kind === "markdown") last.text += "\n" + line;
    else current.blocks.push({ kind: "markdown", text: line });
  }
  pushSection(sections, current);
  assignIds(sections);
  return { meta, sections };
}

function newSection(title) {
  return { title, blocks: [] };
}

function pushSection(sections, section) {
  const empty = section.blocks.every((b) => b.kind === "markdown" && !b.text.trim());
  if (section.title !== null || !empty) sections.push(section);
}

function splitFrontMatter(source) {
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(source);
  if (!match) return { meta: {}, body: source };
  const meta = {};
  for (const line of match[1].split("\n")) {
    const kv = /^([\wà-ú]+):\s*(.*)$/i.exec(line);
    if (kv) meta[kv[1].toLowerCase()] = kv[2].trim().replace(/^"(.*)"$/, "$1");
  }
  return { meta, body: source.slice(match[0].length) };
}

export function parseAttrs(text) {
  const attrs = {};
  const re = /([\wà-ú-]+)(?:=("([^"]*)"|\S+))?/gi;
  let m;
  while ((m = re.exec(text))) attrs[m[1].toLowerCase()] = m[2] === undefined ? true : (m[3] ?? m[2]);
  return attrs;
}

function directive(kind, attrs, inner) {
  if (kind === "escolha") {
    const options = [];
    const intro = [];
    for (const line of inner.split("\n")) {
      const opt = /^\s*-\s+(.+)$/.exec(line);
      if (opt) {
        const [label, ...rest] = opt[1].split(/:\s+/);
        options.push({ id: slug(label), label: label.trim(), description: rest.join(": ").trim() });
      } else if (options.length && line.trim()) {
        options.at(-1).description += " " + line.trim();
      } else if (line.trim()) {
        intro.push(line);
      }
    }
    if (!options.length)
      throw new Error(`Escolha "${attrs.id || attrs.titulo}" sem alternativas ("- Rótulo: descrição").`);
    return { kind, attrs, intro: intro.join("\n"), options };
  }
  if (["diagrama", "quadro", "html", "resumo"].includes(kind)) return { kind, attrs, text: inner };
  throw new Error(`Bloco desconhecido "::: ${kind}". Use escolha, resumo, diagrama, quadro ou html.`);
}

function assignIds(sections) {
  const used = new Set();
  const unique = (base) => {
    let id = base || "secao";
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    return id;
  };
  for (const section of sections) {
    section.id = unique(section.title ? slug(section.title) : "inicio");
    for (const block of section.blocks) {
      if (block.kind === "escolha") block.id = unique(block.attrs.id || slug(block.attrs.titulo || "pergunta"));
      if (block.kind === "diagrama" || block.kind === "quadro") block.id = unique(block.attrs.id || block.kind);
    }
  }
}

export function slug(text) {
  return String(text)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
}
