// Desenha os blocos "::: quadro" com Mermaid. No Lavish cada um vira um quadro Excalidraw editável;
// aberto direto no navegador, fica o diagrama estático.
import mermaid from "https://cdn.jsdelivr.net/npm/mermaid@11.15.0/dist/mermaid.esm.min.mjs";

mermaid.initialize({ startOnLoad: false, theme: "dark", securityLevel: "strict" });
await mermaid.run({ nodes: [...document.querySelectorAll(".mermaid")] });
