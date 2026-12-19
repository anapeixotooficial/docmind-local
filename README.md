# DocMind Local

**Assistente de Estudo Offline com RAG Híbrido, Citação Exata de Página, Mitigação de Alucinações e Flashcards Fundamentados.**

O **DocMind Local** é um sistema de código aberto voltado para estudantes, docentes e pesquisadores que desejam consultar apostilas, artigos e guias de estudo **100% offline**, com rastreabilidade rigorosa de fonte (`[Documento, Pág. X, Parágrafo Y]`), abstenção segura contra alucinações e geração automática de flashcards e quizzes de múltipla escolha.

---

## Principais Recursos

- **Ingestão com Rastreamento de Página e Parágrafo (`src/ingest/chunker.ts`):** Processa documentos Markdown com marcadores `<!-- page: N -->` ou texto simples, preservando metadados exatos `{ docId, title, page, paragraph, text, embedding }`.
- **Recuperação Híbrida 100% Offline (`src/rag/retriever.ts`):** Combina similaridade de cosseno em vetores determinísticos de 64 dimensões (unigramas, bigramas e 4-gramas de caracteres) com pontuação lexical **BM25** e razão de cobertura semântica — sem depender de APIs pagas ou conexão com a Internet.
- **Motor de Perguntas e Respostas com Anti-Alucinação (`src/qa/engine.ts`):**
  - Toda resposta inclui citações exatas no formato `[Documento, Pág. X, Parágrafo Y]`.
  - Quando a pontuação híbrida fica abaixo do limiar (`RETRIEVAL_THRESHOLD`, padrão `0.30`), o motor recusa-se a inventar dados e retorna uma mensagem padronizada de abstenção segura.
  - Suporta `LLM_PROVIDER=mock` (síntese extrativa fundamentada 100% offline) e `LLM_PROVIDER=real` (integração opcional com endpoints compatíveis com OpenAI, como Ollama ou llama.cpp, com fallback seguro).
- **Gerador de Flashcards e Quiz (`src/study/flashcards.ts`):** Cria cartões interativos de revisão e questões de múltipla escolha diretamente ancoradas nos parágrafos indexados, cada um exibindo sua citação exata de página.
- **Interface Web em Modo Escuro (`GET /`):** Aplicação pronta para uso no navegador em português do Brasil, pré-carregada com dois guias educacionais em `samples/` (*Redes de Computadores* e *Acessibilidade Web e WCAG 2.2*).
- **Avaliação Automatizada de Citações (`npm run eval`):** Conjunto rotulado de 20 perguntas (`evals/questions.jsonl`) — 15 respondíveis com página esperada + 5 fora de escopo — para comprovar precisão de citação e taxa de abstenção.

---

## Execução Rápida

### Pré-requisitos
- Node.js 22+
- npm 10+

### Instalação e Uso Local

```bash
npm install
npm run dev
```

Acesse a interface de estudo em `http://127.0.0.1:3080`.

### Comandos Disponíveis

| Comando | Descrição |
| :--- | :--- |
| `npm run dev` | Inicia o servidor em modo desenvolvimento com recarregamento automático |
| `npm run build` | Compila o projeto TypeScript para `dist/` |
| `npm start` | Executa a versão compilada em produção |
| `npm run lint` | Verifica padrões de código com ESLint |
| `npm run typecheck` | Valida tipagem estrita TypeScript (`tsc --noEmit`) |
| `npm run test` | Executa a suíte de testes unitários e de API com Vitest |
| `npm run eval` | Executa a avaliação de 20 perguntas (precisão de citação e anti-alucinação) |
| `npm run docs:manual` | Gera o Manual de Uso em PDF (`docs/manual/Manual-de-Uso.pdf`) |

---

## Endpoints da API REST

- `GET /` — Interface Web de estudo em modo escuro (pt-BR).
- `GET /health` — Status do serviço, modo offline, total de documentos e parágrafos indexados.
- `GET /api/v1/documents` — Lista todos os documentos indexados.
- `POST /api/v1/documents` — Indexa um novo documento (`{ docId, title?, content }`).
- `DELETE /api/v1/documents/:docId` — Remove um documento da biblioteca local.
- `POST /api/v1/ask` — Responde uma pergunta com citações exatas (`{ question, docId?, topK?, threshold? }`).
- `POST /api/v1/flashcards` — Gera flashcards e quiz de múltipla escolha fundamentados (`{ docId?, count? }`).

---

## Execução com Docker

```bash
docker compose up --build
```

O serviço ficará disponível em `http://localhost:3080`.

---

## Documentação e Entregáveis Acadêmicos

- **Manual de Uso (PDF):** `docs/manual/Manual-de-Uso.pdf` (fonte em `docs/manual/manual.md`)

---

## Licença

Licenciado sob a **Apache License 2.0** — Copyright 2026 Ana Peixoto. Consulte o arquivo `LICENSE` para mais detalhes.
