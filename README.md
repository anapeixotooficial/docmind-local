# DocMind Local

**Assistente de Estudo Offline com RAG HÃ­brido, CitaÃ§Ã£o Exata de PÃ¡gina, MitigaÃ§Ã£o de AlucinaÃ§Ãµes e Flashcards Fundamentados.**

O **DocMind Local** Ã© um sistema de cÃ³digo aberto voltado para estudantes, docentes e pesquisadores que desejam consultar apostilas, artigos e guias de estudo **100% offline**, com rastreabilidade rigorosa de fonte (`[Documento, PÃ¡g. X, ParÃ¡grafo Y]`), abstenÃ§Ã£o segura contra alucinaÃ§Ãµes e geraÃ§Ã£o automÃ¡tica de flashcards e quizzes de mÃºltipla escolha.

---

## Principais Recursos

- **IngestÃ£o com Rastreamento de PÃ¡gina e ParÃ¡grafo (`src/ingest/chunker.ts`):** Processa documentos Markdown com marcadores `<!-- page: N -->` ou texto simples, preservando metadados exatos `{ docId, title, page, paragraph, text, embedding }`.
- **RecuperaÃ§Ã£o HÃ­brida 100% Offline (`src/rag/retriever.ts`):** Combina similaridade de cosseno em vetores determinÃ­sticos de 64 dimensÃµes (unigramas, bigramas e 4-gramas de caracteres) com pontuaÃ§Ã£o lexical **BM25** e razÃ£o de cobertura semÃ¢ntica â€” sem depender de APIs pagas ou conexÃ£o com a Internet.
- **Motor de Perguntas e Respostas com Anti-AlucinaÃ§Ã£o (`src/qa/engine.ts`):**
  - Toda resposta inclui citaÃ§Ãµes exatas no formato `[Documento, PÃ¡g. X, ParÃ¡grafo Y]`.
  - Quando a pontuaÃ§Ã£o hÃ­brida fica abaixo do limiar (`RETRIEVAL_THRESHOLD`, padrÃ£o `0.30`), o motor recusa-se a inventar dados e retorna uma mensagem padronizada de abstenÃ§Ã£o segura.
  - Suporta `LLM_PROVIDER=mock` (sÃ­ntese extrativa fundamentada 100% offline) e `LLM_PROVIDER=real` (integraÃ§Ã£o opcional com endpoints compatÃ­veis com OpenAI, como Ollama ou llama.cpp, com fallback seguro).
- **Gerador de Flashcards e Quiz (`src/study/flashcards.ts`):** Cria cartÃµes interativos de revisÃ£o e questÃµes de mÃºltipla escolha diretamente ancoradas nos parÃ¡grafos indexados, cada um exibindo sua citaÃ§Ã£o exata de pÃ¡gina.
- **Interface Web em Modo Escuro (`GET /`):** AplicaÃ§Ã£o pronta para uso no navegador em portuguÃªs do Brasil, prÃ©-carregada com dois guias educacionais em `samples/` (*Redes de Computadores* e *Acessibilidade Web e WCAG 2.2*).
- **AvaliaÃ§Ã£o Automatizada de CitaÃ§Ãµes (`npm run eval`):** Conjunto rotulado de 20 perguntas (`evals/questions.jsonl`) â€” 15 respondÃ­veis com pÃ¡gina esperada + 5 fora de escopo â€” para comprovar precisÃ£o de citaÃ§Ã£o e taxa de abstenÃ§Ã£o.

---

## ExecuÃ§Ã£o RÃ¡pida

### PrÃ©-requisitos
- Node.js 22+
- npm 10+

### InstalaÃ§Ã£o e Uso Local

```bash
npm install
npm run dev
```

Acesse a interface de estudo em `http://127.0.0.1:3080`.

### Comandos DisponÃ­veis

| Comando | DescriÃ§Ã£o |
| :--- | :--- |
| `npm run dev` | Inicia o servidor em modo desenvolvimento com recarregamento automÃ¡tico |
| `npm run build` | Compila o projeto TypeScript para `dist/` |
| `npm start` | Executa a versÃ£o compilada em produÃ§Ã£o |
| `npm run lint` | Verifica padrÃµes de cÃ³digo com ESLint |
| `npm run typecheck` | Valida tipagem estrita TypeScript (`tsc --noEmit`) |
| `npm run test` | Executa a suÃ­te de testes unitÃ¡rios e de API com Vitest |
| `npm run eval` | Executa a avaliaÃ§Ã£o de 20 perguntas (precisÃ£o de citaÃ§Ã£o e anti-alucinaÃ§Ã£o) |
| `npm run docs:manual` | Gera o Manual de Uso em PDF (`docs/manual/Manual-de-Uso.pdf`) |

---

## Endpoints da API REST

- `GET /` â€” Interface Web de estudo em modo escuro (pt-BR).
- `GET /health` â€” Status do serviÃ§o, modo offline, total de documentos e parÃ¡grafos indexados.
- `GET /api/v1/documents` â€” Lista todos os documentos indexados.
- `POST /api/v1/documents` â€” Indexa um novo documento (`{ docId, title?, content }`).
- `DELETE /api/v1/documents/:docId` â€” Remove um documento da biblioteca local.
- `POST /api/v1/ask` â€” Responde uma pergunta com citaÃ§Ãµes exatas (`{ question, docId?, topK?, threshold? }`).
- `POST /api/v1/flashcards` â€” Gera flashcards e quiz de mÃºltipla escolha fundamentados (`{ docId?, count? }`).

---

## ExecuÃ§Ã£o com Docker

```bash
docker compose up --build
```

O serviÃ§o ficarÃ¡ disponÃ­vel em `http://localhost:3080`.

---

## DocumentaÃ§Ã£o e EntregÃ¡veis AcadÃªmicos

- **Manual de Uso (PDF):** `docs/manual/Manual-de-Uso.pdf` (fonte em `docs/manual/manual.md`)

---

## LicenÃ§a

Licenciado sob a **Apache License 2.0** â€” Copyright 2026 Ana Peixoto. Consulte o arquivo `LICENSE` para mais detalhes.
