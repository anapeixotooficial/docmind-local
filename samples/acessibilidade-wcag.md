<!-- page: 1 -->
# Guia de Estudo: Acessibilidade Web e WCAG 2.2

A acessibilidade web assegura que pessoas com deficiências visuais, auditivas, motoras ou cognitivas consigam perceber, navegar, compreender e interagir com sistemas digitais em igualdade de condições. As diretrizes internacionais de referência são as WCAG (Web Content Accessibility Guidelines), mantidas pelo consórcio W3C.

As WCAG estruturam seus critérios de sucesso em quatro princípios fundamentais conhecidos pela sigla POUR: Perceptível (Perceivable), Operável (Operable), Compreensível (Understandable) e Robusto (Robust). Além disso, os critérios são classificados em três níveis de conformidade: A (mínimo), AA (padrão recomendado e exigido em legislações) e AAA (nível mais elevado).

<!-- page: 2 -->
## Princípio Perceptível: Texto Alternativo e Contraste

Todo conteúdo não textual relevante, como fotografias, gráficos e ícones informativos, deve oferecer texto alternativo descritivo por meio do atributo alt em elementos HTML img. Imagens puramente decorativas devem utilizar alt vazio (alt="") para que leitores de tela as ignorem sem gerar ruído auditivo.

O critério de contraste mínimo da WCAG 2.2 (nível AA) exige razão de contraste de pelo menos 4,5:1 entre texto normal e o fundo. Para textos grandes (18pt ou 14pt em negrito) e componentes de interface gráfica como bordas de campos e ícones ativos, a razão mínima exigida é de 3:1.

Conteúdos multimídia pré-gravados devem fornecer legendas sincronizadas (closed captions) para pessoas surdas ou com deficiência auditiva, bem como audiodescrição para transmitir informações visuais essenciais a usuários cegos ou com baixa visão.

<!-- page: 3 -->
## Princípio Operável: Navegação por Teclado e Foco

Toda funcionalidade disponível via mouse também deve ser integralmente operável via teclado, utilizando teclas padrão como Tab, Shift+Tab, Enter, Espaço e setas direcionais. Um erro crítico conhecido como armadilha de teclado (keyboard trap) ocorre quando o usuário consegue entrar em um componente com o teclado, mas não consegue sair dele sem usar o mouse.

O indicador de foco visível (focus ring) jamais deve ser removido com outline: none sem uma alternativa visual clara. Na WCAG 2.2, o critério 2.4.11 (Foco Não Obscurecido) garante que o elemento focado não fique totalmente escondido atrás de cabeçalhos fixos ou banners flutuantes.

O critério 2.5.8 da WCAG 2.2 (Tamanho do Alvo Mínimo) estabelece que alvos clicáveis, como botões e ícones interativos, devem ter área mínima de 24 por 24 pixels CSS ou espaçamento equivalente, reduzindo erros de toque para pessoas com tremores ou mobilidade reduzida.

<!-- page: 4 -->
## Princípio Compreensível: Linguagem e Formulários

A definição correta do idioma principal da página no atributo lang da tag html (por exemplo, lang="pt-BR") permite que sintetizadores de voz de leitores de tela selecionem a pronúncia correta das palavras.

Formulários acessíveis exigem rótulos explícitos associados aos campos de entrada via elemento label com atributo for correspondente ao id do input. Mensagens de erro devem identificar o campo afetado em texto claro e sugerir como corrigir o problema, sem depender exclusivamente da cor vermelha.

Na WCAG 2.2, o critério 3.3.8 (Autenticação Acessível) proíbe exigir testes cognitivos difíceis durante o login, como memorizar senhas sem permitir colar (paste) ou resolver CAPTCHAs complexos, incentivando suporte a gerenciadores de senhas e chaves de acesso (passkeys).

<!-- page: 5 -->
## Princípio Robusto: HTML Semântico e WAI-ARIA

O uso de HTML semântico nativo — como header, nav, main, article, button e headings hierárquicos de h1 até h6 — fornece automaticamente papéis, estados e propriedades para a árvore de acessibilidade dos navegadores e tecnologias assistivas.

A primeira regra do WAI-ARIA (Accessible Rich Internet Applications) determina que sempre se deve preferir um elemento HTML nativo em vez de recriar seu comportamento com div e atributos ARIA. Quando componentes customizados são indispensáveis, atributos como aria-label, aria-expanded, aria-controls e aria-live comunicam mudanças dinâmicas aos leitores de tela.

Regiões dinâmicas com aria-live="polite" anunciam atualizações de status quando o leitor de tela termina a fala atual, enquanto aria-live="assertive" interrompe imediatamente a leitura para alertas críticos de segurança ou erro.

<!-- page: 6 -->
## Avaliação e Testes de Acessibilidade

Uma auditoria completa de acessibilidade combina testes automatizados com avaliação manual. Ferramentas automáticas como axe-core, Lighthouse e Pa11y detectam cerca de 30% a 40% dos problemas técnicos, como contraste insuficiente, falta de atributo alt e rótulos ausentes em formulários.

Entretanto, problemas semânticos e de experiência exigem testes manuais: navegação integral apenas com teclado, ampliação da página em 200% e 400% sem perda de funcionalidade (reflow) e validação prática com leitores de tela como NVDA no Windows, VoiceOver no macOS e TalkBack no Android.

No Brasil, a Lei Brasileira de Inclusão da Pessoa com Deficiência (Lei nº 13.146/2015), em seu artigo 63, torna obrigatória a acessibilidade em sítios da internet mantidos por empresas com sede ou representação comercial no país e por órgãos governamentais.
