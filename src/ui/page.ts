export function renderStudyUI(): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>DocMind Local — Assistente de Estudo Offline com RAG</title>
  <style>
    :root {
      --bg: #0b1120;
      --surface: #111827;
      --surface-2: #1e293b;
      --border: #334155;
      --text: #f1f5f9;
      --muted: #94a3b8;
      --accent: #38bdf8;
      --accent-2: #818cf8;
      --ok: #34d399;
      --warn: #fbbf24;
      --danger: #f87171;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      background: radial-gradient(circle at top right, #172554 0%, var(--bg) 50%);
      color: var(--text);
      min-height: 100vh;
      line-height: 1.55;
    }
    header {
      border-bottom: 1px solid var(--border);
      background: rgba(17, 24, 39, 0.85);
      backdrop-filter: blur(8px);
      padding: 1rem 1.5rem;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
    }
    .brand { display: flex; align-items: center; gap: 0.75rem; }
    .logo {
      width: 40px; height: 40px; border-radius: 10px;
      background: linear-gradient(135deg, var(--accent), var(--accent-2));
      display: grid; place-items: center; font-weight: 800; color: #0f172a;
    }
    .brand h1 { margin: 0; font-size: 1.2rem; }
    .brand p { margin: 0; font-size: 0.85rem; color: var(--muted); }
    .badges { display: flex; gap: 0.5rem; flex-wrap: wrap; }
    .badge {
      padding: 0.25rem 0.65rem; border-radius: 999px; font-size: 0.78rem;
      background: var(--surface-2); border: 1px solid var(--border); color: var(--accent);
    }
    main { max-width: 1040px; margin: 1.5rem auto; padding: 0 1rem 3rem; }
    nav.tabs {
      display: flex; gap: 0.5rem; margin-bottom: 1.25rem; flex-wrap: wrap;
    }
    nav.tabs button {
      background: var(--surface); color: var(--muted);
      border: 1px solid var(--border); border-radius: 10px;
      padding: 0.65rem 1.1rem; font-size: 0.92rem; cursor: pointer;
      transition: all 0.15s ease;
    }
    nav.tabs button.active, nav.tabs button:hover {
      color: var(--text); border-color: var(--accent); background: var(--surface-2);
    }
    .panel { display: none; }
    .panel.active { display: block; }
    .card {
      background: var(--surface); border: 1px solid var(--border);
      border-radius: 14px; padding: 1.25rem; margin-bottom: 1rem;
    }
    label { display: block; font-size: 0.88rem; color: var(--muted); margin-bottom: 0.35rem; }
    input[type="text"], textarea, select {
      width: 100%; background: var(--bg); color: var(--text);
      border: 1px solid var(--border); border-radius: 10px;
      padding: 0.7rem 0.85rem; font-size: 0.95rem; font-family: inherit;
    }
    input:focus, textarea:focus, select:focus, button:focus-visible {
      outline: 2px solid var(--accent); outline-offset: 2px;
    }
    .row { display: flex; gap: 0.75rem; flex-wrap: wrap; align-items: end; }
    .row > .grow { flex: 1 1 280px; }
    .btn {
      background: linear-gradient(135deg, var(--accent), var(--accent-2));
      color: #0b1120; font-weight: 700; border: none; border-radius: 10px;
      padding: 0.7rem 1.25rem; cursor: pointer; font-size: 0.92rem;
    }
    .btn.secondary {
      background: var(--surface-2); color: var(--text); border: 1px solid var(--border);
    }
    .chips { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 0.75rem; }
    .chip {
      background: var(--surface-2); color: var(--muted); border: 1px solid var(--border);
      border-radius: 999px; padding: 0.35rem 0.75rem; font-size: 0.82rem; cursor: pointer;
    }
    .chip:hover { color: var(--text); border-color: var(--accent); }
    .answer-box {
      white-space: pre-wrap; background: #0f172a; border-left: 4px solid var(--accent);
      padding: 1rem; border-radius: 8px; margin-top: 1rem;
    }
    .answer-box.abstained { border-left-color: var(--warn); }
    .citation-card {
      background: var(--surface-2); border: 1px solid var(--border);
      border-radius: 10px; padding: 0.85rem; margin-top: 0.65rem; font-size: 0.88rem;
    }
    .citation-tag { color: var(--accent); font-weight: 700; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); gap: 1rem; }
    .flashcard {
      background: var(--surface-2); border: 1px solid var(--border);
      border-radius: 12px; padding: 1rem; cursor: pointer; min-height: 155px;
      display: flex; flex-direction: column; justify-content: space-between;
    }
    .flashcard .back { display: none; color: #e2e8f0; }
    .flashcard.flipped .front { display: none; }
    .flashcard.flipped .back { display: block; }
    .quiz-opt {
      display: block; width: 100%; text-align: left; margin-top: 0.45rem;
      background: var(--bg); color: var(--text); border: 1px solid var(--border);
      border-radius: 8px; padding: 0.6rem 0.85rem; cursor: pointer; font-size: 0.88rem;
    }
    .quiz-opt.correct { border-color: var(--ok); background: rgba(52, 211, 153, 0.14); }
    .quiz-opt.wrong { border-color: var(--danger); background: rgba(248, 113, 113, 0.14); }
    .muted { color: var(--muted); font-size: 0.86rem; }
  </style>
</head>
<body>
  <header>
    <div class="brand">
      <div class="logo" aria-hidden="true">DM</div>
      <div>
        <h1>DocMind Local</h1>
        <p>Assistente de Estudo Offline com RAG, Citação Exata de Página e Flashcards</p>
      </div>
    </div>
    <div class="badges">
      <span class="badge">100% Offline</span>
      <span class="badge">Anti-Alucinação</span>
      <span class="badge" id="docCountBadge">Carregando documentos...</span>
    </div>
  </header>

  <main>
    <nav class="tabs" role="tablist" aria-label="Modos de estudo">
      <button class="active" data-tab="qa" role="tab" aria-selected="true">Perguntar com Citação</button>
      <button data-tab="study" role="tab" aria-selected="false">Flashcards &amp; Quiz</button>
      <button data-tab="docs" role="tab" aria-selected="false">Documentos Carregados</button>
    </nav>

    <section id="tab-qa" class="panel active">
      <div class="card">
        <div class="row">
          <div class="grow">
            <label for="questionInput">Faça uma pergunta sobre seus materiais de estudo</label>
            <input id="questionInput" type="text" placeholder="Ex.: Qual a razão de contraste mínima exigida pela WCAG 2.2 nível AA?" />
          </div>
          <div>
            <label for="qaDocFilter">Filtrar documento</label>
            <select id="qaDocFilter"><option value="">Todos os documentos</option></select>
          </div>
          <button class="btn" id="askBtn">Perguntar</button>
        </div>
        <div class="chips" aria-label="Exemplos rápidos">
          <button class="chip" data-q="Quais são as sete camadas do Modelo OSI?">Camadas do Modelo OSI</button>
          <button class="chip" data-q="Como funciona o three-way handshake no TCP?">Three-way handshake TCP</button>
          <button class="chip" data-q="Qual a razão de contraste mínima na WCAG 2.2 nível AA?">Contraste WCAG 2.2</button>
          <button class="chip" data-q="O que determina o artigo 63 da Lei Brasileira de Inclusão?">LBI Artigo 63</button>
          <button class="chip" data-q="Qual é a receita tradicional de bolo de cenoura com chocolate?">Teste Anti-Alucinação (fora do escopo)</button>
        </div>
        <div id="qaResult"></div>
      </div>
    </section>

    <section id="tab-study" class="panel">
      <div class="card">
        <div class="row">
          <div class="grow">
            <label for="studyDocSelect">Gerar flashcards e quiz fundamentados a partir de:</label>
            <select id="studyDocSelect"><option value="">Todos os documentos</option></select>
          </div>
          <div>
            <label for="studyCount">Quantidade</label>
            <select id="studyCount">
              <option value="4">4 cards</option>
              <option value="6" selected>6 cards</option>
              <option value="10">10 cards</option>
            </select>
          </div>
          <button class="btn" id="genStudyBtn">Gerar Material</button>
        </div>
      </div>
      <div id="flashcardsContainer"></div>
      <div id="quizContainer"></div>
    </section>

    <section id="tab-docs" class="panel">
      <div class="card">
        <h2 style="margin-top:0;font-size:1.05rem;">Biblioteca Local</h2>
        <div id="docsList" class="grid"></div>
      </div>
      <div class="card">
        <h2 style="margin-top:0;font-size:1.05rem;">Adicionar Novo Documento de Estudo</h2>
        <p class="muted">Use marcadores <code>&lt;!-- page: 1 --&gt;</code>, <code>&lt;!-- page: 2 --&gt;</code> para paginação exata ou cole texto simples.</p>
        <div class="row" style="margin-bottom:0.75rem;">
          <div class="grow">
            <label for="newDocId">Identificador (slug)</label>
            <input id="newDocId" type="text" placeholder="ex: banco-de-dados" />
          </div>
          <div class="grow">
            <label for="newDocTitle">Título do documento</label>
            <input id="newDocTitle" type="text" placeholder="Ex.: Guia de Banco de Dados Relacional" />
          </div>
        </div>
        <label for="newDocContent">Conteúdo (Markdown ou Texto)</label>
        <textarea id="newDocContent" rows="6" placeholder="<!-- page: 1 -->&#10;# Banco de Dados&#10;&#10;Uma chave primária identifica unicamente cada tupla em uma relação..."></textarea>
        <div style="margin-top:0.75rem;">
          <button class="btn" id="addDocBtn">Indexar Documento</button>
          <span id="addDocStatus" class="muted" style="margin-left:0.75rem;"></span>
        </div>
      </div>
    </section>
  </main>

  <script>
    const tabs = document.querySelectorAll('nav.tabs button');
    tabs.forEach(btn => {
      btn.addEventListener('click', () => {
        tabs.forEach(b => { b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); });
        document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
      });
    });

    async function loadDocs() {
      const res = await fetch('/api/v1/documents');
      const data = await res.json();
      const docs = data.documents || [];
      document.getElementById('docCountBadge').textContent = docs.length + ' documentos indexados';

      const selects = [document.getElementById('qaDocFilter'), document.getElementById('studyDocSelect')];
      selects.forEach(sel => {
        const current = sel.value;
        sel.innerHTML = '<option value="">Todos os documentos</option>' +
          docs.map(d => '<option value="' + d.docId + '">' + d.title + ' (' + d.pages + ' págs.)</option>').join('');
        sel.value = current;
      });

      const list = document.getElementById('docsList');
      list.innerHTML = docs.map(d =>
        '<div class="citation-card">' +
          '<div class="citation-tag">' + d.title + '</div>' +
          '<div class="muted">ID: <code>' + d.docId + '</code> · ' + d.pages + ' páginas · ' + d.chunkCount + ' parágrafos indexados</div>' +
        '</div>'
      ).join('');
    }

    async function runAsk(q) {
      const question = q || document.getElementById('questionInput').value.trim();
      if (!question) return;
      document.getElementById('questionInput').value = question;
      const docId = document.getElementById('qaDocFilter').value || undefined;
      const res = await fetch('/api/v1/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, docId })
      });
      const data = await res.json();
      const container = document.getElementById('qaResult');
      const statusLabel = data.abstained
        ? '<span style="color:var(--warn);font-weight:700;">Abstenção segura (anti-alucinação)</span>'
        : '<span style="color:var(--ok);font-weight:700;">Resposta fundamentada</span>';
      const citesHtml = (data.citations || []).map(c =>
        '<div class="citation-card">' +
          '<div class="citation-tag">' + c.formatted + ' · Score ' + Math.round(c.score * 100) + '%</div>' +
          '<div class="muted">' + c.excerpt + '</div>' +
        '</div>'
      ).join('');
      container.innerHTML =
        '<div class="answer-box ' + (data.abstained ? 'abstained' : '') + '">' +
          '<div style="margin-bottom:0.5rem;">' + statusLabel + ' · Confiança: ' + Math.round((data.confidence || 0) * 100) + '%</div>' +
          data.answer.replace(/</g, '&lt;') +
        '</div>' + citesHtml;
    }

    document.getElementById('askBtn').addEventListener('click', () => runAsk());
    document.getElementById('questionInput').addEventListener('keydown', e => { if (e.key === 'Enter') runAsk(); });
    document.querySelectorAll('.chip').forEach(ch => ch.addEventListener('click', () => runAsk(ch.dataset.q)));

    document.getElementById('genStudyBtn').addEventListener('click', async () => {
      const docId = document.getElementById('studyDocSelect').value || undefined;
      const count = Number(document.getElementById('studyCount').value);
      const res = await fetch('/api/v1/flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ docId, count })
      });
      const deck = await res.json();
      const fcEl = document.getElementById('flashcardsContainer');
      fcEl.innerHTML = '<div class="card"><h2 style="margin-top:0;font-size:1.05rem;">Flashcards (clique para virar)</h2><div class="grid">' +
        (deck.flashcards || []).map(fc =>
          '<div class="flashcard" tabindex="0" onclick="this.classList.toggle(\\'flipped\\')">' +
            '<div class="front"><strong>Pergunta:</strong><br/>' + fc.front + '</div>' +
            '<div class="back"><strong>Resposta:</strong><br/>' + fc.back + '</div>' +
            '<div class="muted" style="margin-top:0.75rem;"><span class="citation-tag">' + fc.citation.formatted + '</span></div>' +
          '</div>'
        ).join('') + '</div></div>';

      const qzEl = document.getElementById('quizContainer');
      qzEl.innerHTML = '<div class="card"><h2 style="margin-top:0;font-size:1.05rem;">Quiz de Múltipla Escolha</h2>' +
        (deck.quiz || []).map((q, qi) =>
          '<div class="citation-card" id="q-' + qi + '">' +
            '<div><strong>' + (qi + 1) + '. ' + q.question + '</strong></div>' +
            q.options.map((opt, oi) =>
              '<button class="quiz-opt" onclick="checkQuiz(' + qi + ',' + oi + ',' + q.correctIndex + ',this)">' + opt + '</button>'
            ).join('') +
            '<div class="muted" id="qfb-' + qi + '" style="margin-top:0.5rem;display:none;">' + q.explanation + '</div>' +
          '</div>'
        ).join('') + '</div>';
    });

    window.checkQuiz = function(qi, oi, correctIndex, btn) {
      const parent = document.getElementById('q-' + qi);
      parent.querySelectorAll('.quiz-opt').forEach((b, idx) => {
        b.disabled = true;
        if (idx === correctIndex) b.classList.add('correct');
        else if (idx === oi) b.classList.add('wrong');
      });
      document.getElementById('qfb-' + qi).style.display = 'block';
    };

    document.getElementById('addDocBtn').addEventListener('click', async () => {
      const docId = document.getElementById('newDocId').value.trim();
      const title = document.getElementById('newDocTitle').value.trim();
      const content = document.getElementById('newDocContent').value.trim();
      const status = document.getElementById('addDocStatus');
      if (!docId || !content) {
        status.textContent = 'Preencha o identificador e o conteúdo.';
        return;
      }
      const res = await fetch('/api/v1/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ docId, title: title || undefined, content })
      });
      if (res.ok) {
        status.textContent = 'Documento indexado com sucesso!';
        document.getElementById('newDocId').value = '';
        document.getElementById('newDocTitle').value = '';
        document.getElementById('newDocContent').value = '';
        loadDocs();
      } else {
        const err = await res.json();
        status.textContent = 'Erro: ' + (err.error || 'falha ao indexar');
      }
    });

    loadDocs();
  </script>
</body>
</html>`;
}
