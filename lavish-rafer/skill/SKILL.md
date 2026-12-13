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
tema: dia              # opcional: "dia" ou "noite" fixa o tema da página e do Lavish; sem ele, segue o horário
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

::: resumo
Conclusão em 1-2 frases, com os números-chave em **negrito**.
:::

```ts src/caminho/arquivo.ts
código com cor, linhas numeradas e caminho
```

```diff ts src/caminho/arquivo.ts
 linha igual
-linha removida
+linha nova
```

Texto: ++melhorou++ !!piorou!! ==atenção==   Selos: [!alta] [!media] [!baixa] [!ok]
IDs no início de itens: [#D1] (neutro) ou [#P1 alta] / [#P2 media] / [#P3 baixa] (na cor da gravidade)

::: html
<div>HTML livre, só quando nada acima serve</div>
:::
```

## Regras de conteúdo

- Comece pelo contexto que evita idas e voltas: o que é, por que agora, estado atual e restrições. Depois o resto.
- Sem subtítulo abaixo do título e sem índice de seções.
- Relatório: abra com `::: resumo` (conclusão e números-chave em negrito).
- Itens que alguém vai citar (decisões, riscos, problemas, passos) começam com ID: `- [#D1] texto`. O ID substitui a numeração (use lista com `-`, não `1.`).
- Problemas e riscos levam a gravidade no próprio ID (`- [#P1 alta] texto`) e vão do mais grave para o menos grave. Não repita a gravidade em outro selo.
- Tabela de riscos com colunas Probabilidade e Impacto: escreva só `Alta`, `Média` ou `Baixa` nelas (a cor é automática) e não acrescente gravidade separada; ela já é dada pelas duas colunas. Ordene as linhas pela combinação (impacto primeiro). Se quiser ID na primeira coluna, a cor dele segue a combinação: `[#R1 alta]` quando impacto alto e probabilidade média ou alta.
- Em tabelas de métricas, marque a variação pelo efeito, não pela direção: `++-12% de erros++` é bom, `!!+8% de latência!!` é ruim. As linhas alternadas são automáticas.
- Código sempre em bloco cercado com linguagem e caminho. Mudança de código sempre como `diff`.
- Itens novos ou alterados na rodada (linha de tabela, item, opção, parágrafo) são destacados automaticamente. Não marque à mão.

## Estrutura

- Toda pergunta ganha um campo de comentário. A página ganha um comentário geral e o botão de envio (Ctrl+Enter). Não crie esses campos.
- Decisões: use `escolha`, uma por decisão, com a consequência de cada opção na descrição.
- Diagramas: `diagrama` usa uma spec JSON do archify. Escolha o `tipo` pelo que o leitor precisa ver: `sequence` para troca de mensagens entre atores ao longo do tempo (atores em colunas; ex.: login, chamadas de API), `workflow` para etapas de um processo, `architecture` para componentes, `dataflow` para dados, `lifecycle` para estados. Copie o modelo do tipo em `~/.agents/skills/lavish/diagramas.md` (arquivo curto, todos validados). Não leia a skill archify. O `lavish-rafer` valida com o archify e falha com o diagnóstico se ela não passar. Cada nó e seta é anotável separadamente.
- `quadro` (Mermaid que vira Excalidraw editável) só quando o usuário precisar desenhar ou ligar pontos. Para mostrar algo, use `diagrama`.
- Mostre, não descreva: diagrama, tabela ou comparação antes de parágrafos. Seja breve.
