---
name: lavish
description: Turn complex or visual agent responses into rich, reviewable HTML pages the user annotates and answers in the browser (Lavish Editor, fork rafer). Use when about to give a plan, comparison, decision, diagram, table, code diff, report, or anything easier to grasp visually than as prose, or when the user says lavish.
---

# Lavish (fork rafer)

Você escreve só o conteúdo, em Markdown. O `lavish-rafer` aplica o tema Rafer, a estrutura, os campos de resposta, a checagem de layout e as marcas de "mudou". Não escreva HTML de página, CSS nem tema. Não rode `lavish-axi design` nem `lavish-axi playbook` (não são necessários aqui). Nunca use `npx lavish-axi`.

## Fluxo

1. Escreva `<nome>.md` em `.lavish/` na raiz do projeto (ou no scratchpad, se não houver projeto).
2. `lavish-rafer .lavish/<nome>.md`
   - Código 2 = layout reprovado: a lista diz o que passa da borda ou fica cortado. Corrija o Markdown e rode de novo. O usuário não viu nada ainda.
   - Na primeira publicação ele abre no navegador. Depois, o Lavish recarrega sozinho.
3. Espere a resposta com `lavish-axi poll .lavish/<nome>.html` rodando em segundo plano rastreado pelo harness (no Claude Code: `run_in_background`, com `timeout 86400`). Se o poll terminar sem resposta, rode de novo: o feedback fica na fila.
4. Aplique o feedback editando o `.md` e rodando o passo 2 de novo. As seções alteradas ganham contorno âmbar, que some na rodada seguinte. Responda no painel com `lavish-axi poll <html> --agent-reply "<curto>"` e continue esperando.

## Formato

```
---
titulo: Título da página
modo: documento        # padrão. "tela" = mockup ou app sem controles: anotação ligada e conversa aberta
---
Texto livre em Markdown (listas, tabelas, código, imagens com caminho relativo).

## Cada "## " abre uma seção

::: escolha id=plano titulo="Qual caminho?"        # acrescente "multipla" para várias respostas
Contexto opcional da pergunta.
- Simples: o que significa e a consequência
- Completo: idem
:::

::: diagrama id=fluxo tipo=workflow arquivo=fluxo.json titulo="Legenda opcional"
:::

::: quadro titulo="Ligue os pontos"
flowchart LR
  A --> B
:::

::: html
<div>HTML livre, só quando nada acima serve</div>
:::
```

- Toda pergunta ganha um campo de comentário. A página ganha um comentário geral e o botão de envio (Ctrl+Enter). Não crie esses campos.
- Decisões: use `escolha`, uma por decisão, com a consequência de cada opção na descrição.
- Diagramas: `diagrama` usa uma spec JSON do archify (`tipo`: architecture, workflow, sequence, dataflow ou lifecycle). Escreva a spec seguindo a skill archify (`~/.agents/skills/archify/SKILL.md`: um schema e um exemplo). O `lavish-rafer` valida com o archify e falha com o diagnóstico se ela não passar. Cada nó e seta é anotável separadamente.
- `quadro` (Mermaid que vira Excalidraw editável) só quando o usuário precisar desenhar ou ligar pontos. Para mostrar algo, use `diagrama`.
- Mostre, não descreva: diagrama, tabela ou comparação antes de parágrafos. Seja breve.
