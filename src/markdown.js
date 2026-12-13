// Markdown da página: código com cor, número de linha e caminho; diff; marcadores de cor no texto;
// e marcação automática dos itens novos da rodada (linha de tabela, item de lista, parágrafo).
import hljs from "highlight.js";
import MarkdownIt from "markdown-it";

export const md = new MarkdownIt({ html: true, linkify: true, typographer: true });

// Tabelas ficam na coluna de texto, com rolagem própria quando forem largas.
md.renderer.rules.table_open = (tokens, idx, options, env, self) =>
  `<div class="lr-tabela" data-lr-rola><table${self.renderAttrs(tokens[idx])}>\n`;
md.renderer.rules.table_close = () => "</table></div>\n";

// ---- Código e diff ----
// ```ts src/login.ts        código com cor, linhas numeradas e caminho
// ```diff ts src/login.ts   diff (linhas com + e -), com cor da linguagem
md.renderer.rules.fence = (tokens, idx) => {
  const token = tokens[idx];
  const [first = "", ...rest] = token.info.trim().split(/\s+/);
  const isDiff = first === "diff";
  const lang = isDiff ? (hljs.getLanguage(rest[0] || "") ? rest.shift() : "") : first;
  const file = rest.join(" ");
  const novo = token.attrGet("class")?.includes("lr-novo") ? " lr-novo" : "";
  const caption =
    file || lang ? `<figcaption><span>${escapeHtml(file)}</span><span>${escapeHtml(lang)}</span></figcaption>` : "";
  const body = isDiff ? renderDiff(token.content, lang) : renderCode(token.content, lang);
  return `<figure class="lr-codigo${isDiff ? " lr-diff" : ""}${novo}">${caption}<div class="lr-codigo-rola" data-lr-rola>${body}</div></figure>\n`;
};

function highlightLines(code, lang) {
  const html = lang && hljs.getLanguage(lang) ? hljs.highlight(code, { language: lang }).value : escapeHtml(code);
  return splitHighlighted(html);
}

// O highlight.js gera spans que atravessam quebras de linha; fecha e reabre em cada linha.
export function splitHighlighted(html) {
  const lines = [];
  let open = [];
  for (const raw of html.split("\n")) {
    let line = open.join("") + raw;
    const tags = raw.match(/<span[^>]*>|<\/span>/g) || [];
    for (const tag of tags) {
      if (tag === "</span>") open.pop();
      else open.push(tag);
    }
    line += "</span>".repeat(open.length);
    lines.push(line);
  }
  if (lines.length && lines.at(-1) === "") lines.pop();
  return lines;
}

function renderCode(content, lang) {
  const rows = highlightLines(content, lang)
    .map((line, i) => `<tr><td class="lr-n">${i + 1}</td><td class="lr-l">${line || " "}</td></tr>`)
    .join("");
  return `<table class="lr-linhas hljs">${rows}</table>`;
}

function renderDiff(content, lang) {
  const raw = content.replace(/\n$/, "").split("\n");
  const marks = raw.map((l) => (l.startsWith("+") ? "add" : l.startsWith("-") ? "del" : ""));
  const code = raw.map((l) => (/^[+\- ]/.test(l) ? l.slice(1) : l)).join("\n");
  const lines = highlightLines(code + "\n", lang);
  let oldN = 0;
  let newN = 0;
  const rows = lines
    .map((line, i) => {
      const kind = marks[i];
      const o = kind === "add" ? "" : ++oldN;
      const n = kind === "del" ? "" : ++newN;
      const sign = kind === "add" ? "+" : kind === "del" ? "−" : " ";
      return `<tr class="${kind}"><td class="lr-n">${o}</td><td class="lr-n">${n}</td><td class="lr-s">${sign}</td><td class="lr-l">${line || " "}</td></tr>`;
    })
    .join("");
  return `<table class="lr-linhas hljs">${rows}</table>`;
}

// ---- Marcadores no texto ----
// ++bom++  !!ruim!!  ==atenção==   e selos  [!alta] [!media] [!baixa] [!ok] [!novo]
const MARKS = { "+": "lr-bom", "!": "lr-ruim", "=": "lr-atencao" };
md.inline.ruler.before("emphasis", "lr_marca", (state, silent) => {
  const ch = state.src[state.pos];
  if (!MARKS[ch] || state.src[state.pos + 1] !== ch) return false;
  const start = state.pos + 2;
  if (start >= state.posMax || /\s/.test(state.src[start])) return false;
  const end = state.src.indexOf(ch + ch, start);
  if (end < 0 || /\s/.test(state.src[end - 1])) return false;
  if (!silent) {
    const open = state.push("html_inline", "", 0);
    open.content = `<span class="${MARKS[ch]}">`;
    const inner = state.md.parseInline(state.src.slice(start, end), state.env)[0].children;
    state.tokens.push(...inner);
    const close = state.push("html_inline", "", 0);
    close.content = "</span>";
  }
  state.pos = end + 2;
  return true;
});

const CHIPS = { alta: "error", media: "warn", média: "warn", baixa: "ok", ok: "ok", novo: "warn" };
md.inline.ruler.before("link", "lr_selo", (state, silent) => {
  const m = /^\[!([a-zé]+)\]/i.exec(state.src.slice(state.pos));
  if (!m || !CHIPS[m[1].toLowerCase()]) return false;
  if (!silent) {
    const token = state.push("html_inline", "", 0);
    token.content = `<span class="rf-chip rf-chip--${CHIPS[m[1].toLowerCase()]}">${m[1].toLowerCase() === "media" ? "média" : escapeHtml(m[1])}</span>`;
  }
  state.pos += m[0].length;
  return true;
});

// ---- Itens novos da rodada ----
// env.novas = linhas (texto) que não existiam na versão anterior desta seção.
const MARKABLE = new Set(["tr_open", "list_item_open", "paragraph_open", "heading_open", "blockquote_open", "fence"]);
md.core.ruler.push("lr_novo", (state) => {
  const novas = state.env?.novas;
  if (!novas?.size) return;
  const lines = state.src.split("\n");
  let coveredUntil = -1;
  for (const token of state.tokens) {
    if (!MARKABLE.has(token.type) || !token.map) continue;
    const [from, to] = token.map;
    if (from < coveredUntil) continue;
    if (token.type === "paragraph_open" && token.hidden) continue;
    const touched = lines.slice(from, to).some((line) => line.trim() && novas.has(line.trim()));
    if (!touched) continue;
    token.attrJoin("class", "lr-novo");
    coveredUntil = to;
  }
});

export function escapeHtml(text) {
  return String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
}
