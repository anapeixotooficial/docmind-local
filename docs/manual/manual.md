# Manual de Uso — DocMind Local

**Versão:** 0.1.0  
**Autora:** Ana Beatriz Moreira Peixoto  
**Licença:** Apache-2.0 (Copyright 2026 Ana Peixoto)  
**Categoria:** Assistente de Estudo Offline com RAG Híbrido, Citação Exata de Página e Flashcards

---

## 1. Apresentação do Sistema

O **DocMind Local** é um assistente de estudo de código aberto projetado para funcionar **100% offline**, permitindo que estudantes, professores e pesquisadores consultem apostilas, artigos e guias técnicos com **rastreabilidade exata de página e parágrafo** (`[Documento, Pág. X, Parágrafo Y]`).

Diferentemente de assistentes baseados exclusivamente em nuvem — que exigem conexão constante, podem expor documentos privados e frequentemente produzem alucinações factuais — o DocMind Local adota uma arquitetura de **Geração Aumentada por Recuperação (RAG) híbrida local**, combinando similaridade vetorial determinística (64 dimensões) com recuperação lexical **BM25**. Quando a evidência encontrada nos documentos carregados não atinge o limiar mínimo de confiança, o sistema realiza uma **abstenção segura**, informando explicitamente que não há base documental para responder.

### 1.1 Objetivos Principais

1. **Estudo fundamentado em evidências:** Toda resposta apresenta a citação exata do documento, número da página e número do parágrafo de origem.
2. **Mitigação rigorosa de alucinações:** Bloqueio automático de respostas para perguntas fora do escopo do acervo carregado.
3. **Privacidade e operação offline:** Nenhum dado ou documento sai da máquina local no modo padrão (`LLM_PROVIDER=mock`).
4. **Aprendizagem ativa automatizada:** Geração instantânea de **flashcards** e **quizzes de múltipla escolha** ancorados nos parágrafos reais dos materiais de estudo.

<div class="page-break"></div>

## 2. Requisitos e Instalação

### 2.1 Pré-requisitos de Ambiente

| Componente | Versão Recomendada | Finalidade |
| :--- | :--- | :--- |
| Node.js | 22.0.0 ou superior | Execução do servidor Fastify e scripts TypeScript |
| npm | 10.0.0 ou superior | Gerenciamento de pacotes e scripts do projeto |
| Navegador Web | Edge, Chrome ou Firefox | Acesso à interface gráfica de estudo em modo escuro |
| Docker (opcional) | 24.0+ | Execução isolada em contêiner |

### 2.2 Instalação Local Passo a Passo

1. Clone ou extraia o repositório `docmind-local` em seu computador.
2. Abra o terminal na pasta raiz do projeto e instale as dependências:

```bash
npm install
```

3. (Opcional) Copie o arquivo `.env.example` para `.env` e ajuste as variáveis conforme desejado:

```env
PORT=3080
HOST=127.0.0.1
LLM_PROVIDER=mock
RETRIEVAL_THRESHOLD=0.30
```

4. Inicie o servidor em modo de desenvolvimento:

```bash
npm run dev
```

5. Abra o navegador em `http://127.0.0.1:3080`. Os dois guias educacionais de exemplo (*Redes de Computadores* e *Acessibilidade Web e WCAG 2.2*) são carregados e indexados automaticamente na inicialização.

### 2.3 Execução via Docker

Para executar o DocMind Local em contêiner sem instalar Node.js localmente:

```bash
docker compose up --build
```

O serviço ficará acessível na porta `3080` (`http://localhost:3080`).

<div class="page-break"></div>

## 3. Formato de Documentos e Ingestão

O módulo de ingestão (`src/ingest/chunker.ts`) aceita dois formatos principais de entrada:

### 3.1 Markdown com Marcadores de Página (Recomendado)

Para preservar a numeração exata de páginas de apostilas ou capítulos convertidos, insira comentários HTML no formato `<!-- page: N -->` antes do conteúdo de cada página:

```markdown
<!-- page: 1 -->
# Guia de Estudo: Engenharia de Software

O ciclo de vida iterativo e incremental permite entregas frequentes
com validação contínua junto aos usuários.

<!-- page: 2 -->
## Testes Automatizados

Testes unitários verificam o comportamento isolado de funções e classes
antes da integração completa do sistema.
```

Cada bloco separado por linha em branco dentro de uma página recebe um índice sequencial de parágrafo (`Parágrafo 1`, `Parágrafo 2`, etc.). Títulos isolados (`#`, `##`) são automaticamente associados ao parágrafo imediatamente seguinte para preservar o contexto temático.

### 3.2 Texto Simples (Paginação Automática)

Quando o documento não possui marcadores `<!-- page: N -->`, o `chunker` divide automaticamente o texto em páginas lógicas respeitando fronteiras de parágrafo (limite padrão de 1.600 caracteres por página), garantindo que nenhuma frase seja cortada ao meio.

### 3.3 Vetorização Determinística Offline

Para cada parágrafo indexado, o sistema calcula um vetor normalizado (L2) de **64 dimensões** combinando:
- **Unigramas** (peso 2,0): termos individuais normalizados sem acentos e sem *stopwords*.
- **Bigramas** (peso 1,2): pares consecutivos de termos para capturar expressões compostas (ex.: `three_way`, `contraste_minimo`).
- **4-gramas de caracteres** (peso 0,6): subpalavras para tolerância morfológica em flexões da língua portuguesa (ex.: *roteamento* / *roteadores*).

<div class="page-break"></div>

## 4. Guia da Interface Web de Estudo

A interface web (`GET /`) foi projetada com contraste elevado em modo escuro, foco visível acessível por teclado e organização em três abas principais:

### 4.1 Aba "Perguntar com Citação"

1. Digite sua dúvida no campo principal ou clique em um dos botões de exemplo rápido.
2. Opcionalmente, selecione um documento específico no filtro **"Filtrar documento"** para restringir a busca.
3. Clique em **"Perguntar"** (ou pressione `Enter`).
4. O painel exibirá:
   - O indicador de status: **Resposta fundamentada** (verde) ou **Abstenção segura (anti-alucinação)** (amarelo).
   - A pontuação de confiança híbrida (0% a 100%).
   - O texto da resposta contendo citações exatas no formato `[Documento, Pág. X, Parágrafo Y]`.
   - Os cartões de evidência com os trechos originais recuperados.

### 4.2 Aba "Flashcards & Quiz"

1. Escolha o documento desejado (ou **Todos os documentos**) e a quantidade de cartões (4, 6 ou 10).
2. Clique em **"Gerar Material"**.
3. **Flashcards Interativos:** Clique em qualquer cartão (ou pressione `Tab` e clique) para alternar entre a pergunta (frente) e a resposta completa com citação de página (verso).
4. **Quiz de Múltipla Escolha:** Selecione uma das quatro alternativas em cada questão. O sistema destaca imediatamente a opção correta em verde, eventuais erros em vermelho e exibe a explicação ancorada na página original.

### 4.3 Aba "Documentos Carregados"

Nesta aba é possível visualizar todos os guias indexados (com total de páginas e parágrafos) e cadastrar novos materiais de estudo diretamente pelo navegador, informando um identificador (`slug`), título e conteúdo em Markdown ou texto simples.

<div class="page-break"></div>

## 5. Referência da API REST

O servidor Fastify expõe uma API JSON validada com **Zod**:

| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `GET` | `/` | Interface Web de estudo em HTML (pt-BR) |
| `GET` | `/health` | Verificação de saúde, modo offline e contagem de chunks |
| `GET` | `/api/v1/documents` | Lista os resumos dos documentos indexados |
| `POST` | `/api/v1/documents` | Indexa um novo documento (`docId`, `title?`, `content`) |
| `DELETE` | `/api/v1/documents/:docId` | Remove um documento e reindexa a biblioteca |
| `POST` | `/api/v1/ask` | Executa pergunta fundamentada (`question`, `docId?`, `topK?`, `threshold?`) |
| `POST` | `/api/v1/flashcards` | Gera flashcards e quiz (`docId?`, `count?`) |

### Exemplo de Consulta via `curl`

```bash
curl -X POST http://127.0.0.1:3080/api/v1/ask \
  -H "Content-Type: application/json" \
  -d '{"question": "Qual a razão de contraste mínima na WCAG 2.2 nível AA?"}'
```

### Exemplo de Resposta JSON

```json
{
  "question": "Qual a razão de contraste mínima na WCAG 2.2 nível AA?",
  "answer": "Com base nos documentos carregados:\n\n• O critério de contraste mínimo da WCAG 2.2 (nível AA) exige razão de contraste de pelo menos 4,5:1 entre texto normal e o fundo... [Guia de Estudo: Acessibilidade Web e WCAG 2.2, Pág. 2, Parágrafo 2]",
  "abstained": false,
  "confidence": 0.865,
  "provider": "mock",
  "citations": [
    {
      "docId": "acessibilidade-wcag",
      "title": "Guia de Estudo: Acessibilidade Web e WCAG 2.2",
      "page": 2,
      "paragraph": 2,
      "formatted": "[Guia de Estudo: Acessibilidade Web e WCAG 2.2, Pág. 2, Parágrafo 2]",
      "score": 0.865
    }
  ]
}
```

<div class="page-break"></div>

## 6. Avaliação de Qualidade, Testes e Integração Contínua

O DocMind Local inclui um pipeline completo de verificação técnica:

### 6.1 Suíte de Testes Automatizados (`npm run test`)

Executa testes unitários e de integração HTTP via **Vitest**, cobrindo:
- Rastreamento de página e parágrafo no `chunker.ts`.
- Recuperação híbrida (cosseno + BM25) e filtragem por documento no `retriever.ts`.
- Citação obrigatória, abstenção anti-alucinação e fallback seguro do provedor real no `engine.ts`.
- Geração fundamentada de flashcards e quizzes no `flashcards.ts`.
- Validação de payloads Zod e rotas da API Fastify no `server.ts`.

### 6.2 Avaliação de Citações e Anti-Alucinação (`npm run eval`)

O script `scripts/eval-citations.ts` executa um conjunto rotulado de **20 perguntas** (`evals/questions.jsonl`):
- **15 perguntas respondíveis**, cada uma com `expectedDocId` e `expectedPage` verificados contra a primeira citação retornada.
- **5 perguntas fora de escopo** (culinária, esportes, astronomia, literatura e anatomia), que devem obrigatoriamente resultar em abstenção segura (`abstained: true`, `citations: []`).

O resultado de referência na versão `0.1.0` atinge **100% de precisão de citação (15/15)** e **100% de precisão de abstenção (5/5)**, totalizando **20/20 (100%)**.

### 6.3 Modo LLM Real Opcional (`LLM_PROVIDER=real`)

Caso o usuário possua um servidor local compatível com a API OpenAI (como **Ollama** ou **llama.cpp**), basta configurar no `.env`:

```env
LLM_PROVIDER=real
LLM_API_URL=http://127.0.0.1:11434/v1/chat/completions
LLM_MODEL=qwen2.5:7b-instruct
```

Mesmo nesse modo, o bloqueio anti-alucinação continua atuando antes da chamada ao modelo, e caso o servidor LLM esteja desligado, o DocMind Local retorna automaticamente para a síntese extrativa offline sem interromper o estudo.

### 6.4 Solução de Problemas Comuns

- **Porta 3080 em uso:** Altere a variável `PORT` no arquivo `.env` (ex.: `PORT=3090`).
- **Abstenção excessiva em documentos muito curtos:** Reduza gradualmente `RETRIEVAL_THRESHOLD` (ex.: de `0.30` para `0.24`).
- **Bloqueio de execução de `npm.ps1` no PowerShell do Windows:** Utilize `npm.cmd run dev` ou `npm.cmd run test`.
