# Modelos de diagrama (validados no archify, perfil showcase)

Copie só o modelo do tipo que vai usar, troque nomes e acrescente itens no mesmo padrão. Não leia a skill archify: o `lavish-rafer` valida e devolve a correção exata (campo e valor) se algo não passar.

Comum a todos:
- `type` de nó: frontend, backend, database, cloud, security, messagebus, external.
- `variant` de seta: default, emphasis (caminho principal), security, dashed (retorno, assíncrono, falha).
- `id` curto e único; o texto que aparece é `label` e `sublabel` (curtos, 1-3 palavras).
- Rótulo de seta encostando em algo: some `labelDy` (ex.: 24) ou encurte o texto.

## sequence

Mensagens entre atores ao longo do tempo (atores em colunas). Cada mensagem desce 50 em `y` a partir de 190; aumente o segundo número de `viewBox` (mínimo 480) quando passar de ~6 mensagens.

```json
{
  "schema_version": 1,
  "diagram_type": "sequence",
  "meta": { "title": "Título", "viewBox": [760, 480], "quality_profile": "showcase" },
  "participants": [
    { "id": "app", "type": "frontend", "label": "App", "sublabel": "cliente" },
    { "id": "api", "type": "backend", "label": "API", "sublabel": "REST" },
    { "id": "db", "type": "database", "label": "Banco", "sublabel": "Postgres" }
  ],
  "messages": [
    { "id": "m1", "from": "app", "to": "api", "y": 190, "label": "POST /login", "variant": "emphasis" },
    { "id": "m2", "from": "api", "to": "db", "y": 240, "label": "busca usuário" },
    { "id": "m3", "from": "db", "to": "api", "y": 290, "label": "linha", "variant": "dashed" },
    { "id": "m4", "from": "api", "to": "app", "y": 340, "label": "200 + cookie", "variant": "dashed" }
  ]
}
```

## workflow

Etapas de um processo em raias (`lanes`, uma por ator). `col` é a ordem no tempo; `mainPath` lista o caminho principal.

```json
{
  "schema_version": 2,
  "diagram_type": "workflow",
  "meta": { "title": "Título", "quality_profile": "showcase" },
  "lanes": [
    { "id": "dev", "label": "Dev" },
    { "id": "ci", "label": "CI" }
  ],
  "mainPath": ["pr", "testes", "deploy"],
  "nodes": [
    { "id": "pr", "lane": "dev", "col": 0, "type": "frontend", "label": "Abre PR", "sublabel": "branch", "width": 132 },
    { "id": "testes", "lane": "ci", "col": 1, "type": "backend", "label": "Testes", "sublabel": "unit + e2e", "width": 132 },
    { "id": "deploy", "lane": "ci", "col": 2, "type": "cloud", "label": "Deploy", "sublabel": "produção", "width": 132 }
  ],
  "edges": [
    { "id": "e1", "from": "pr", "to": "testes", "label": "push", "variant": "emphasis" },
    { "id": "e2", "from": "testes", "to": "deploy", "label": "verde", "variant": "emphasis" }
  ]
}
```

## architecture

Componentes e conexões. Posição livre em `pos` [x, y], grade de ~240 na horizontal e ~120 na vertical. Prefira conexões retas (mesma linha ou mesma coluna). `boundaries` agrupa.

```json
{
  "schema_version": 1,
  "diagram_type": "architecture",
  "meta": { "title": "Título", "quality_profile": "showcase" },
  "components": [
    { "id": "users", "type": "external", "label": "Usuários", "sublabel": "web / mobile", "pos": [40, 200], "size": [130, 60] },
    { "id": "api", "type": "backend", "label": "API", "sublabel": "Node :8000", "pos": [280, 200], "size": [130, 60] },
    { "id": "cache", "type": "database", "label": "Redis", "sublabel": "cache", "pos": [280, 60], "size": [130, 60] },
    { "id": "db", "type": "database", "label": "Postgres", "sublabel": "primário", "pos": [520, 200], "size": [130, 60] }
  ],
  "boundaries": [{ "kind": "region", "label": "Nuvem", "wraps": ["api", "cache", "db"] }],
  "connections": [
    { "id": "c1", "from": "users", "to": "api", "label": "HTTPS", "variant": "emphasis" },
    { "id": "c2", "from": "api", "to": "cache", "label": "lê", "variant": "dashed" },
    { "id": "c3", "from": "api", "to": "db", "label": "SQL" }
  ]
}
```

## dataflow

Dados atravessando estágios (`stages` = colunas, `row` = linha dentro do estágio).

```json
{
  "schema_version": 1,
  "diagram_type": "dataflow",
  "meta": { "title": "Título", "viewBox": [900, 480], "quality_profile": "showcase" },
  "stages": [{ "label": "Origem" }, { "label": "Transporte" }, { "label": "Destino" }],
  "nodes": [
    { "id": "app", "type": "frontend", "label": "App", "sublabel": "eventos", "stage": 0, "row": 0 },
    { "id": "fila", "type": "messagebus", "label": "Fila", "sublabel": "eventos.v1", "stage": 1, "row": 0 },
    { "id": "dw", "type": "database", "label": "Warehouse", "sublabel": "analytics", "stage": 2, "row": 0 }
  ],
  "flows": [
    { "from": "app", "to": "fila", "label": "Clique", "variant": "emphasis" },
    { "from": "fila", "to": "dw", "label": "lote diário" }
  ]
}
```

## lifecycle

Estados. O caminho principal é a raia `main` em ordem de `col` (as setas entre eles são automáticas; não as declare). Nas raias de baixo, o `col` 0 ficou sob o último estado da principal; se o validador acusar desalinhamento, siga a sugestão dele. `type` de estado: start, active, decision, waiting, success, failure.

```json
{
  "schema_version": 1,
  "diagram_type": "lifecycle",
  "meta": { "title": "Título", "quality_profile": "showcase" },
  "lanes": [{ "id": "main", "label": "Fluxo principal" }, { "id": "saidas", "label": "Saídas" }],
  "states": [
    { "id": "novo", "type": "start", "label": "Novo", "sublabel": "criado", "lane": "main", "col": 0 },
    { "id": "ativo", "type": "active", "label": "Em análise", "sublabel": "em uso", "lane": "main", "col": 1 },
    { "id": "revisao", "type": "decision", "label": "Revisão", "sublabel": "aprova?", "lane": "main", "col": 2 },
    { "id": "rejeitado", "type": "failure", "label": "Rejeitado", "sublabel": "volta ao autor", "lane": "saidas", "col": 0 }
  ],
  "transitions": [
    { "id": "t1", "from": "revisao", "to": "rejeitado", "label": "não", "labelDy": 24, "variant": "dashed", "route": "straight", "fromSide": "bottom", "toSide": "top" }
  ]
}
```

