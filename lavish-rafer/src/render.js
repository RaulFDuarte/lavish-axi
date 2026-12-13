// Monta o HTML da página a partir do Markdown já lido. Tema, estrutura, campos de comentário e
// envio vêm daqui e dos arquivos em assets/; o agente só escreve o conteúdo.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { escapeHtml, md } from "./markdown.js";

export const ASSET_DIR = "lavish-rafer";

// Embutido no HTML: o iframe do Lavish não tem origem, e módulo externo exigiria CORS.
const QUADRO_JS = readFileSync(new URL("../assets/quadro.js", import.meta.url), "utf8");

// Versão da página para o estado: hash e linhas de cada seção.
export function pageVersion(sections) {
  const hashes = {};
  const linhas = {};
  for (const s of sections) {
    hashes[s.id] = createHash("sha256")
      .update(JSON.stringify([s.title, s.blocks]))
      .digest("hex")
      .slice(0, 16);
    linhas[s.id] = s.blocks.flatMap((b) =>
      sourceText(b)
        .split("\n")
        .map((l) => l.trim()),
    );
  }
  return { hashes, linhas };
}

function sourceText(block) {
  if (block.kind === "escolha")
    return [block.intro, ...block.options.map((o) => `${o.label}: ${o.description}`)].join("\n");
  return block.text || "";
}

export function renderPage({ meta, sections }, { diagrams, changed }) {
  const changedSections = changed.sections;
  const mode = meta.modo === "tela" ? "tela" : "documento";
  // tema: dia ou noite fixa o tema (página e chrome do Lavish); sem ele, segue o horário.
  const theme = meta.tema === "dia" || meta.tema === "noite" ? meta.tema : "";
  const title = meta.titulo || sections.find((s) => s.title)?.title || "Página";
  const hasQuestions = sections.some((s) => s.blocks.some((b) => b.kind === "escolha"));
  const hasWhiteboard = sections.some((s) => s.blocks.some((b) => b.kind === "quadro"));
  const diagramCss = [...diagrams.values()].map((d) => d.css).join("\n");

  const body = sections
    .map((section) => {
      const mark = changedSections.has(section.id);
      const novas = changed.lines.get(section.id);
      const heading = section.title ? `<h2>${md.renderInline(section.title)}</h2>\n` : "";
      const blocks = section.blocks.map((block) => renderBlock(block, diagrams, novas)).join("\n");
      return `<section id="${section.id}" class="lr-secao${mark ? " lr-mudou" : ""}">\n${mark ? '<span class="lr-selo">mudou nesta rodada</span>\n' : ""}${heading}${blocks}\n</section>`;
    })
    .join("\n");

  const sendBar =
    mode === "documento"
      ? `<section class="lr-envio" id="envio" aria-label="Enviar ao agente">
<label class="lr-comentario-geral"><span>Comentário geral</span><textarea class="rf-input" name="comentario-geral" rows="3" placeholder="Qualquer coisa sobre a página toda (opcional)"></textarea></label>
<div class="lr-barra"><button type="button" class="rf-btn rf-btn--primary" id="lr-enviar" disabled>Enviar ao agente</button><kbd>Ctrl</kbd><span class="lr-mais">+</span><kbd>Enter</kbd><span class="lr-status" id="lr-status" role="status" aria-live="polite">${hasQuestions ? "Responda ou comente para enviar." : "Comente para enviar."}</span></div>
</section>`
      : "";

  return `<!doctype html>
<html lang="pt-BR" data-theme="${theme || "dia"}" data-lavish-annotate="${mode === "tela" ? "on" : "off"}" data-lavish-panel="${mode === "tela" ? "open" : "collapsed"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
${theme ? "" : '<script>{const h=new Date().getHours();document.documentElement.dataset.theme=(h>=19||h<6)?"noite":"dia";}</script>\n'}<link rel="stylesheet" href="${ASSET_DIR}/rafer.css">
<link rel="stylesheet" href="${ASSET_DIR}/pagina.css">
${diagramCss ? `<style>\n${diagramCss}\n</style>\n` : ""}</head>
<body class="rf">
<main class="rf-page lr-pagina">
<h1>${escapeHtml(title)}</h1>
${body}
${sendBar}
</main>
<script src="${ASSET_DIR}/runtime.js"></script>
${hasWhiteboard ? `<script type="module">\n${QUADRO_JS}</script>\n` : ""}</body>
</html>
`;
}

function renderBlock(block, diagrams, novas) {
  if (block.kind === "markdown") return md.render(block.text, { novas });
  if (block.kind === "resumo") return `<aside class="lr-resumo">${md.render(block.text, { novas })}</aside>`;
  if (block.kind === "html") return block.text;
  if (block.kind === "quadro") {
    const caption = block.attrs.titulo ? `<figcaption>${escapeHtml(block.attrs.titulo)}</figcaption>` : "";
    return `<figure class="lr-largo lr-quadro" id="${block.id}">${caption}<div class="mermaid">\n${escapeHtml(block.text.trim())}\n</div></figure>`;
  }
  if (block.kind === "diagrama") {
    const diagram = diagrams.get(block.id);
    const caption = block.attrs.titulo ? `<figcaption>${escapeHtml(block.attrs.titulo)}</figcaption>` : "";
    return `<figure class="lr-largo lr-diagrama lr-dg-${block.id}" id="${block.id}" data-lavish-diagram="${block.id}">${caption}${diagram.svg}</figure>`;
  }
  if (block.kind === "escolha") return renderChoice(block, novas);
  throw new Error(`bloco sem renderizador: ${block.kind}`);
}

function renderChoice(block, novas) {
  const multiple = Boolean(block.attrs.multipla);
  const title = block.attrs.titulo || "Escolha";
  const options = block.options
    .map(
      (o) =>
        `<label class="lr-opcao${novas?.has(`${o.label}: ${o.description}`.trim()) ? " lr-novo" : ""}"><input class="${multiple ? "rf-checkbox" : "lr-radio"}" type="${multiple ? "checkbox" : "radio"}" name="${block.id}" value="${escapeHtml(o.label)}"><span><b>${md.renderInline(o.label)}</b>${o.description ? ` <span class="lr-desc">${md.renderInline(o.description)}</span>` : ""}</span></label>`,
    )
    .join("\n");
  return `<fieldset class="rf-surface lr-pergunta" id="${block.id}" data-lavish-question="${block.id}">
<legend>${md.renderInline(title)}${multiple ? ' <span class="lr-dica">(várias)</span>' : ""}</legend>
${block.intro ? md.render(block.intro) : ""}<div class="lr-opcoes">
${options}
</div>
<textarea class="rf-input lr-comentario" name="${block.id}--comentario" rows="2" placeholder="Comentário sobre esta pergunta (opcional)"></textarea>
</fieldset>`;
}

export { escapeHtml };
