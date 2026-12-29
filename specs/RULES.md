# ⚖️ Regras Invariantes de Negócio (RULES) — Rotina Docente

Este documento define as regras de negócio inegociáveis do sistema. Qualquer código que viole estas regras será rejeitado pela suíte de testes.

---

## 1. Regras do Diário Pedagógico (Gestão de Notas)
1. **RN-01 (Cálculo da Média Bimestral):**
   - A média final de um aluno no bimestre é a soma ponderada de:
      - **Nota do Simulado Convertida** (conforme peso de lançamento vs. peso final configurado).
      - **Nota das Atividades Convertida** (soma das atividades proporcional ao peso de atividades configurado).
2. **RN-02 (Arredondamento Padrão):**
   - Todas as notas finais devem ser arredondadas com 2 casas decimais (`round2`).
3. **RN-03 (Status de Aprovação):**
   - Média $\ge$ `mediaAprovacao` (padrão 5.0) $\rightarrow$ **Aprovado** (`good`).
   - `mediaRecuperacao` $\le$ Média $<$ `mediaAprovacao` $\rightarrow$ **Em Recuperação** (`warn`).
   - Média $<$ `mediaRecuperacao` $\rightarrow$ **Risco de Reprovação** (`bad`).
4. **RN-04 (Blindagem de Sobrecarga de Atividades):**
   - Se a soma dos valores máximos das atividades exceder o peso total configurado para atividades, o sistema deve emitir um alerta visual de extrapolação.

---

## 2. Regras da Correção de Redação ENEM
1. **RN-05 (Grade Oficial ENEM):**
   - A pontuação total varia de 0 a 1000 pontos, dividida estritamente em 5 competências (C1, C2, C3, C4, C5).
   - Cada competência admite pontuações em múltiplos de 40 pontos: `0, 40, 80, 120, 160, 200`.
2. **RN-06 (Provedor de correção BYOK — atualizado pela RN-73):**
   - A correção utiliza exclusivamente a chave e o provedor escolhidos pelo professor, conforme RN-27. Gemini chama a API Google; não trocar silenciosamente de provedor. No contrato Maritaca, utilizar o modelo configurado ou `sabiazinho-4`, sem aliases incorretos como `Sabia-4`.
3. **RN-07 (Devolutiva Pedagógica):**
   - Toda correção deve conter justificativa textual por competência e sugestões práticas de reescrita/melhoria.
4. **RN-47 (Transcrição de Redação Manuscrita via Visão de IA):**
   - A extração de texto de **fotografia/imagem de redação manuscrita** é feita exclusivamente por modelo de visão (rota `POST /api/extrair` → `extractTextOnly`), com a chave BYOK do professor enviada nos headers `x-user-ai-*`.
   - O OCR local (Tesseract.js) fica reservado a **texto impresso/digital** (imagens de texto mecânico e PDFs escaneados de material impresso); é proibido usá-lo como extrator primário de manuscrito, pois não reconhece caligrafia e produz texto ilegível.
   - **PDF escaneado sem camada de texto** enviado na tela de redação segue o mesmo caminho da visão de IA: cada página é renderizada e transcrita individualmente (limite de 10 páginas por arquivo, com erro claro acima disso); PDF com camada de texto digital continua sendo lido localmente, sem exigir chave de IA.
   - A transcrição é de **fidelidade total**: não corrige ortografia, gramática ou pontuação do aluno, ignora a numeração de linhas da margem e retorna apenas o texto transcrito.
   - Sem chave de IA configurada a extração é recusada com erro `AI_KEY_REQUIRED` (orientando a conectar a chave); o texto extraído sempre passa pela etapa **"Revisar Texto Extraído"** para revisão/edição do professor antes da correção.
   - *(Atualização IA-03 B3.3a — 29/11/2026)* Na rota pública `POST /api/extrair`, toda requisição exige `revisaoArquivo` (`exigirRevisaoArquivo: true`) confirmando o bitmap achatado/MIME/finalidade pré-provedor (`400` se ausente ou adulterada), preservando o contrato histórico acima dentro do fluxo em etapas e distinguindo correspondência criptográfica de anonimização ou consentimento legal.
   - A transcrição usa o **modelo configurado pelo professor** (ou o default do provedor) — nunca um modelo fixo hardcoded. No Gemini, falha de modelo (404 modelo aposentado, 503, 429) aciona a **cascata nativa de fallback** até um modelo disponível da chave, preservando a imagem no payload. Com chave presente, o **erro real do provedor** é propagado à interface; a mensagem `AI_KEY_REQUIRED` nunca pode ser usada como fallback genérico de erro de chamada.
5. **RN-49 (Feedback de Correção Completo — tokens, notas e renderização):**
   - O limite de geração (`maxTokens`) é definido pela profundidade: **basic = 3000**, **analyzed = 6000**, **deep = 9000** — nunca um valor fixo de 4000, que cortava a análise profunda (mín. 1200 palavras).
   - O bloco JSON de notas é o **primeiro bloco da resposta** da IA (o prompt instrui "INICIE a sua resposta EXATAMENTE com este bloco JSON"), garantindo que os cards de nota sobrevivam mesmo em resposta longa.
   - O `callAI` detecta truncamento por token (`finish_reason: "length"` OpenAI-compat, `stop_reason: "max_tokens"` Anthropic, `finishReason: "MAX_TOKENS"` Gemini nativo) e **repete uma única vez com o dobro dos tokens** (máx. 16000), sem repetir em resposta completa.
   - A extração de notas vive em `lib/redacao/scores.js` (`extractScore`), lendo o JSON no início ou no fim da resposta mesmo com fence não fechado (regex por campo).
   - O feedback é renderizado com **markdown estruturado** (headings, listas, tabelas, negrito) por `renderFeedbackText` de `lib/redacao/renderFeedback.jsx`, compartilhado entre a tela do professor e a do aluno; `cleanFeedbackText` remove o JSON (fence no início/fim ou JSON solto com c1–c5) preservando o markdown. Exibir markdown bruto na tela é proibido.
6. **RN-50 (Padrão Visual do Módulo de Redação):**
   - Todo componente do módulo de redação (fluxo de correção, tela de resultado, visão do aluno, desempenho, critérios e listas) deve usar os tokens oficiais de marca: acento primário **roxo `#6315d9`** (`--pink`, `--pink-dark`, `--pink-light`, `--pink-soft`) e superfícies/textos **roxo profundo `#25104a`** (`--navy`), com as classes utilitárias `btn-brand-primary`, `btn-brand-navy` e `btn-brand-ghost` nos botões.
   - É **proibido** o uso da paleta violeta/índigo (`violet-*`, `indigo-*`) como cor de acento no módulo; usar os tokens oficiais da marca. Neutros slate, cores semânticas de status (verde/vermelho/âmbar) e as cores de dados das 5 competências (C1–C5) são permitidas.
   - Títulos usam a fonte de títulos (Manrope via seletores `h1–h4`/`.font-head`) e o corpo a fonte de texto (Inter); `font-mono` é permitido apenas para códigos, logins e números tabulares. Proibido sobrescrever `font-family` de outra forma (ex.: `font-serif` em campos de texto).

---

## 3. Regras do Calendário Pedagógico
1. **RN-08 (Alocação Temporal):**
   - Nenhuma aula pode ser agendada fora dos horários configurados na Grade Semanal da turma.
2. **RN-09 (Remanejamento e Associação):**
   - Ao desassociar ou remover um tópico de uma aula, o tópico deve retornar imediatamente à lista de tópicos disponíveis para reagendamento.
3. **RN-10 (Transição de Status da Aula):**
   - Uma aula agendada pode transitar entre os status: `AGENDADA`, `CONCLUIDA`, `PARCIAL` e `NAO_REALIZADA`.
4. **RN-11 (Remanejamento Automático em Cascata - Smart Shift):**
   - Se uma aula que possui tópicos associados for cancelada (`NAO_REALIZADA`), seus tópicos devem ser transferidos para a próxima aula ativa disponível no cronograma (`AGENDADA`), e os tópicos das aulas subsequentes devem ser deslocados em cascata (+1 slot) sem sobrescrita destrutiva.
5. **RN-12 (Bloqueio de Dias Não Letivos & Feriados):**
   - Dias registrados como Feriado ou Recesso Escolar não comportam aulas ativas. Ao registrar um feriado em data que possua aulas com tópicos, o sistema deve acionar automaticamente o Smart Shift para transferir o conteúdo para o próximo dia letivo subsequente.
6. **RN-19 (Auto-Agendamento com Ponto de Partida Flexível):**
   - O auto-agendamento de planejamento permite selecionar uma `dataInicio` (ex: hoje, início do bimestre ou data personalizada).
   - Apenas slots $\ge \text{dataInicio}$ com status `AGENDADA` e sem bloqueio de feriado/recesso são preenchidos sequencialmente com os tópicos não concluídos. Aulas anteriores a `dataInicio` ou marcadas como `CONCLUIDA` são estritamente preservadas.
7. **RN-20 (Decisão Pedagógica de Remanejamento vs Pulo de Conteúdo):**
   - Ao alterar o status de uma aula com tópico para `PARCIAL` ou `NAO_REALIZADA`, o sistema deve solicitar a decisão do professor:
      - **Smart Shift:** Desloca o tópico da aula em cascata para a próxima aula letiva disponível.
      - **Pular Conteúdo:** Mantém o cronograma das aulas subsequentes inalterado; o tópico não lecionado retorna ao banco de pendentes.

---

## 4. Regras dos Agentes Pedagógicos

1. **RN-13 (Modelo Exclusivo de IA):**
   - Agentes pedagógicos devem utilizar exclusivamente o modelo `sabiazinho-4` via Maritalk API. É terminantemente proibido usar qualquer outro modelo ou alias.
2. **RN-14 (Identidade Pedagógica Imutável):**
   - Cada agente possui um `systemPrompt` pedagógico fixo com nome, segmento escolar e metodologia. Os prompts residem **apenas no servidor** (rota API) e nunca são expostos ao cliente.
3. **RN-15 (Histórico Local Isolado por Conta e Agente):**
   - O histórico e o backup de recuperação são armazenados em `localStorage` exclusivamente por identidade canônica docente (`firebase:<uid>` ou `django:<id>`) e agente (`ensino-medio` | `fundamental-2`), nas chaves versionadas `agente_history_v2:${encodeURIComponent(contaCanonica)}:${agentId}` e `agente_history_backup_v2:${encodeURIComponent(contaCanonica)}:${agentId}`, nunca registrando tokens ou chaves de IA.
   - Sem sessão canônica válida, é proibido ler conteúdo de histórico, gravar, apagar ou enviar mensagens à IA.
   - Chaves globais legadas (`agente_history_{agentId}` e `agente_history_backup_{agentId}`) permanecem intactas e inativas, sem leitura como conversa ativa, migração automática ou atribuição implícita à conta conectada (recuperação futura exige etapa própria).
   - "Limpar histórico" remove exclusivamente a chave principal v2 do agente na conta ativa, preservando backups v2, conversas de outras contas e chaves legadas; logout e troca de conta não apagam históricos salvos.
4. **RN-16 (Segmentos Suportados no MVP):**
   - O MVP suporta exatamente dois segmentos de agente: `ensino-medio` (Ensino Médio — 1º ao 3º EM) e `fundamental-2` (Ensino Fundamental II — 6º ao 9º ano).

---

## 5. Regras do Dashboard Analytics Pedagógico

1. **RN-17 (Agregação de Métricas Analíticas):**
   - A média da turma em um bimestre é calculada como a soma das médias finais dos alunos válidos dividida pelo total de alunos com nota lançada no período.
   - Um aluno é considerado "avaliado" se possuir nota de simulado ou em pelo menos uma atividade no bimestre correspondente (`temNota`).
   - Se a turma ou bimestre não possuir notas lançadas, a média analítica deve retornar `null` (ou `0` com indicador visual de dados pendentes), sem gerar erros de divisão por zero (`NaN`).

2. **RN-18 (Faixas de Desempenho e Alertas Pedagógicos):**
   - O total bimestral, suas médias e a média da turma na barra lateral usam cores padronizadas: abaixo da aprovação configurada (padrão 5), vermelho; aprovado abaixo de 8, azul; excelente a partir de 8, verde. Sem nota usa indicação neutra; zero lançado é nota válida. A mesma regra se aplica aos quatro bimestres de todas as turmas, inclusive no Mapa Anual. Os critérios de recuperação e os totais semestrais/anuais permanecem independentes.
   - No Portal do Aluno, o total e a classificação bimestral usam o mesmo helper do Diário; um bimestre com atividades cadastradas mas sem nota lançada não pode ser exibido como zero nem como aluno abaixo da média.
   - A categorização das notas dos alunos nas métricas e distribuições analíticas segue estritamente:
      - **Excelente:** Média $\ge 8.0$ (`excelente`)
      - **Adequado / Aprovado:** $5.0 \le \text{Média} < 8.0$ (ou conforme `mediaAprovacao` configurada) (`aprovado`)
      - **Em Recuperação / Atenção:** $4.0 \le \text{Média} < 5.0$ (ou conforme `mediaRecuperacao`) (`recuperacao`)
      - **Crítico / Risco Alto:** Média $< 4.0$ (`critico`)
   - O radar de alunos em risco lista prioritariamente estudantes classificados como `critico` e `recuperacao`, ordenados crescentemente pela média para intervenção imediata do professor.

---

## 6. Regras de Planos e Entitlements de Módulos

1. **RN-21 (Acesso Gratuito Universal ao Diário):**
   - O módulo **Diário Pedagógico** (`diario-planejamento`) e a visualização de notas no **Portal do Aluno** são 100% gratuitos e irrestritos para todos os usuários cadastrados.

2. **RN-22 (Matriz de Entitlements de Assinaturas):**
   - **Plano Professor Geral:** Acesso a `diario-planejamento`, `calendario-pedagogico`, `gerador-atividades`, `agente-linguagens` e `analytics-pedagogico`. Módulo `redacao-corretor` é bloqueado com cadeado.
   - **Plano Especialista Redação:** Acesso a `diario-planejamento` e `redacao-corretor`. Demais módulos de IA/calendário permanecem bloqueados.
   - **Plano Hub Completo Pro:** Acesso irrestrito a todos os 6 módulos do Hub.
   - **Plano Combo Total:** Acesso a todos os módulos do Hub + chave de integração com a plataforma básica do SimuladoApp (Django).

---

## 7. Regras do Horário Escolar

1. **RN-23 (Slots de Horários e Impedimento de Intervalo):**
   - A grade suporta os turnos pré-configurados: `manha`, `tarde`, `noite` e `integral`.
   - Nenhum conteúdo de aula pode ser atribuído a slots classificados como intervalo/recreio (`isBreak: true`).
   - A chave canônica de cada slot é composta por `${dayId}_${slotId}` (ex: `seg_m1`).

2. **RN-24 (Persistência Híbrida Firestore com Fallback LocalStorage):**
   - Quando o usuário estiver autenticado no sistema Rotina Docente, a grade horária é sincronizada na coleção Firestore `horario_escolar`, com id de documento indexado pelo `userId`.
   - Caso o usuário não esteja autenticado ou a conexão com o Firestore falhe, a aplicação deve persistir no `localStorage` com a chave canônica `meu_horario_escolar_data_v1`.

3. **RN-25 (Validação Estrutural de Backup e Restore JSON):**
   - A exportação em JSON gera um payload completo com metadata, turno, configurações e o mapa de aulas.
   - O processo de restauração (importação) deve obrigatoriamente validar a integridade do JSON, rejeitando payloads corrompidos e sanitizando chaves de horários inexistentes no turno configurado.

4. **RN-26 (Internacionalização Nativa pt-BR / es-Latam):**
   - Todos os textos, nomes de turnos, dias da semana, botões e mensagens do módulo devem utilizar chaves de tradução.
   - O sistema deve suportar alternância dinâmica entre Português (`pt-BR`) e Espanhol América Latina (`es-Latam`), com `pt-BR` como idioma padrão.

---

## 8. Regras de Inteligência Artificial & BYOK (Bring Your Own Key)

1. **RN-27 (BYOK Estrito e Obrigatório):**
   - Todos os módulos e recursos que consomem inteligência artificial (correção de redação, agentes pedagógicos, gerador de atividades, importação inteligente) operam estritamente sob o modelo BYOK (*Bring Your Own Key*).
   - O professor deve conectar sua própria chave de API dos provedores suportados: `gemini` (Google Gemini), `openai` (OpenAI), `anthropic` (Anthropic), `maritaca` (Maritaca AI) ou `openrouter` (OpenRouter).

2. **RN-28 (Persistência Híbrida de Credenciais de IA):**
   - A configuração de IA do professor é persistida no perfil do usuário no Firestore (`professores/{userId}.ai_config`) e armazenada em cache no `localStorage` com a chave canônica `rotina_docente_user_ai_config`.
   - Se o Firestore estiver indisponível ou em sessões locais, o `localStorage` atua como fonte síncrona.

3. **RN-29 (Bloqueio sem Fallback Central):**
   - É expressamente vedado o uso de chaves centrais ou compartilhadas da plataforma para subsidiar chamadas de professores.
   - Qualquer requisição a endpoints de IA desprovida de chave válida do professor deve ser rejeitada com código HTTP 400 e payload `{ error: 'AI_KEY_REQUIRED', message: 'Você precisa conectar sua chave de IA para utilizar este recurso.' }`.
   - A interface do usuário deve bloquear o acionamento e direcionar o professor imediatamente ao modal de conexão de IA.

4. **RN-30 (Segurança, Isolamento e Mascaramento de Chaves):**
   - As chaves de API nunca devem ser exibidas em texto plano na interface após salvas; o sistema deve apresentar uma versão mascarada (ex: `AQ...` para chaves Gemini recentes, `sk-...` para OpenAI/Anthropic/OpenRouter, ou `AIza...` para chaves Google legadas, seguido dos últimos 4 caracteres).
   - As novas chaves emitidas pelo Google AI Studio para a API do Gemini utilizam o prefixo `AQ` (com suporte retroativo a `AIzaSy`).
   - O professor pode testar a validade da chave em tempo real através do endpoint `POST /api/ai/test` e pode remover/desconectar sua chave a qualquer momento.
   - Para chaves gratuitas do Google AI Studio, o modelo ativo recomendado é `gemini-3.6-flash` (substituindo `gemini-1.5-flash` e `gemini-2.5-flash` descontinuados para novas contas). O sistema implementa autocura e descoberta dinâmica (`ModelService.ListModels` e extração de recomendação) para mitigar erros 404 de modelos obsoletos.

---

## 9. Regras de Atividades Adaptadas & Educação Inclusiva (DUA/PEI)

1. **RN-31 (Não-Empobrecimento Curricular e Preservação da BNCC):**
   - A adaptação de uma atividade jamais deve significar exclusão do conteúdo curricular ou rebaixamento do objetivo pedagógico.
   - A atividade adaptada deve preservar a mesma competência ou habilidade da BNCC da atividade regular, alterando as formas de representação, linguagem, mediação e expressão para superar as barreiras de acesso.

2. **RN-32 (Harmonização Sinérgica em Múltipla Deficiência):**
   - O professor pode selecionar 1 ou múltiplas categorias de necessidades (ex: `tea`, `di`, `tdah`, `baixa_visao`, `cegueira`, `surdez`, `motora`, `dislexia`, `discalculia`, `ah_sd`, `epilepsia`, `ansiedade`, `toc`, `conduta`, `outras_condicoes`).
   - O catálogo oficial é composto por 15 categorias DUA. As 5 categorias ampliadas (`epilepsia`, `ansiedade`, `toc`, `conduta`, `outras_condicoes`) foram incorporadas para cobrir integralmente a lista de estudantes PCD das redes públicas (CIDs G40, F40/F41/6B04, F42, F91 e condições de saúde como hidrocefalia e síndromes genéticas), mantendo a mesma estrutura de `diretrizesDUA` das categorias base.
   - Quando duas ou mais categorias forem selecionadas simultaneamente, o motor de adaptação deve harmonizar as diretrizes sem contradição:
     - *Exemplo (TEA + DI):* Linguagem literal e previsibilidade (TEA) somada à Leitura Fácil e ancoragem concreta (DI).
     - *Exemplo (Baixa Visão + Motora):* Fonte ampliada e alto contraste (Baixa Visão) combinada com respostas que dispensam escrita cursiva fina (Motora).
     - *Exemplo (Cegueira + Apoio Visual):* Todo suporte visual deve vir obrigatoriamente acompanhado de audiodescrição semântica estruturada para leitor de tela ou conversão tátil.

3. **RN-33 (Perfis de Alunos e PEI Rápido com Privacidade):**
   - Os perfis de estudantes inclusivos são armazenados no Firestore (`professores/{userId}/alunos_adaptados/{alunoId}`) com fallback em `localStorage`.
   - Cada perfil armazena: `nome`, `turma`, `necessidades` (array de IDs), `nivelSuporte` (1 a 3), `hiperfoco` (opcional), `observacoes`.
   - Em conformidade com a LGPD e a LBI, os dados de necessidades são tratados como sensíveis, restritos ao professor autenticado e nunca utilizados para alimentar modelos públicos de IA.

4. **RN-34 (Bimodalidade Operacional):**
   - O sistema deve suportar dois canais complementares de entrega:
     - **Canal Físico/AEE (Módulo Independente):** Geração de folha de atividade com diagramação acessível, opções de tipografia ampliada (14pt, 18pt, 24pt), contraste e espaçamento para impressão limpa.
     - **Canal Digital (Módulo Atividades):** Vínculo da versão adaptada à atividade digital já criada, permitindo que alunos com deficiência recebam a versão adaptada no portal online.

5. **RN-35 (Obrigatoriedade do Guia de Mediação Pedagógica):**
   - Toda atividade adaptada gerada deve ser acompanhada obrigatoriamente do **Guia de Mediação para o Professor/AEE**, contendo:
     - Objetivo pedagógico da adaptação.
     - Materiais concretos ou complementares sugeridos.
     - Tempo estimado e sugestão de pausas.
     - Roteiro de intervenção diante de frustração ou bloqueio do estudante.

6. **RN-36 (Acessibilidade Gráfica e Tipográfica):**
   - Textos adaptados para estudantes com dislexia e baixa visão devem utilizar alinhamento à esquerda (não justificado), entrelinhas de no mínimo 1.5 e fontes sem serifa de alta legibilidade.

7. **RN-37 (Composição de Atividades e Provas Completas com Múltiplas Questões):**
   - O professor pode configurar a quantidade exata de questões da atividade/prova adaptada (ex: 1 a 10 questões, ou todas as questões da prova original colada).
   - O gerador DUA deve estruturar cada questão com numeração sequencial, enunciado direto sem ambiguidade, apoio visual/audiodescrição descrita, alternativas com distratores calibrados e scaffolding (dica de apoio).

8. **RN-38 (Banco de Atividades Adaptadas e Reaproveitamento por Perfil DUA):**
   - Toda atividade gerada pode ser salva no repositório persistente do professor (`professores/{userId}/atividades_adaptadas`).
   - As atividades são indexadas pelas categorias de deficiência (`necessidades`), disciplina e ano escolar.
   - O professor pode reaproveitar uma atividade completa para outro estudante com as mesmas necessidades pedagógicas (associando o novo nome do estudante) ou selecionar questões específicas para compor uma nova prova adaptada.

9. **RN-39 (Geração de Apoio Visual e Imagens Pedagógicas Acessíveis via BYOK):**
   - O professor pode solicitar a geração da imagem/ilustração pedagógica de uma questão adaptada individualmente ou em lote para toda a atividade.
   - O gerador de imagens utiliza a chave do próprio professor (BYOK), suportando a cota gratuita do Google AI Studio (`gemini-3.1-flash-image`, `gemini-2.5-flash-image`, `imagen-3.0-generate-002`) e OpenAI (`dall-e-3`).
   - O prompt da imagem é estruturado com foco na acessibilidade cognitiva DUA: traços limpos, estilo didático/esquemático, cores harmoniosas ou alto contraste, evitando ruídos visuais decorativos que possam gerar sobrecarga sensorial em estudantes neurodivergentes.
   - O prompt refinado incorpora a **disciplina** e as **necessidades do estudante**: diretrizes visuais específicas por categoria (ex.: `baixa_visao`/`cegueira` → alto contraste extremo e contornos espessos; `tea` → fundo organizado sem estampas ambíguas; `tdah` → um único objeto central em destaque e distratores eliminados; `di` → cena concreta do cotidiano com poucos elementos), além do contexto disciplinar.
   - A geração via BYOK recebe a **audiodescrição em PT-BR** (`apoioVisualDescricao`) e, quando existente, o **prompt detalhado em inglês** (`apoioVisualPromptIngles`), combinados como texto base para maior fidelidade do resultado ao texto da questão.
   - O fallback gratuito (Pollinations) monta o prompt e a URL por funções de domínio (`montarPromptFallback`/`montarUrlPollinations`) e **só publica a URL após validar o carregamento** da imagem; falha de carregamento (erro ou timeout) interrompe a publicação e sinaliza erro ao professor.
   - Toda imagem renderizada possui tratamento `onError`: em falha de carregamento (inclusive URL persistida em atividade salva), a imagem é substituída por um card de erro com a audiodescrição e ação de **Tentar novamente** — nunca um ícone de imagem quebrada.
   - Quando o professor **não possui chave BYOK**, a geração gratuita usa o **proxy do servidor** (`POST /api/adaptacoes/imagem-fallback`) com a chave própria do projeto (`POLLINATIONS_API_KEY`), selecionando o modelo **Flux** do Pollinations — nunca os modelos degradados atribuídos a requisições anônimas (`sana`/`zimage`). Sem chave do servidor, a rota cai para o endpoint legado do Pollinations, mantendo a validação de carregamento no cliente.
   - A rota de fallback (`POST /api/adaptacoes/imagem-fallback`), assim como `POST /api/adaptacoes/imagem`, `POST /api/adaptacoes/verificar-imagem` e `POST /api/adaptacoes/extrair-documento` (atualização IA-03 B3.3b1 — 29/11/2026), exige `autenticarDocenteIA` (Firebase/Django + Origin/Host) antes de qualquer leitura de corpo/stream/credenciais/rede/parser, devolve `Cache-Control: private, no-store` e `X-Content-Type-Options: nosniff`, e sanitiza erros/logs externos sem expor chave, prompt, URL completa, base64 ou exceção bruta. `EditorVisualQuestao` resolve headers autenticados assíncronos (`obterHeadersAutenticadosIA`) e revalida sessão/questão entre cada `await` nas operações de IA, preservando desenhos exatos locais e `manter` sem sessão/chave. *(Minimização/anonimização dos prompts/pixels/necessidades clínicas e política histórica de prompt na URL de fallback seguem pendentes em B3.3b.)*
   - A rota de fallback não exige chave do professor, valida `prompt` obrigatório e com tamanho máximo razoável, propaga falha total dos serviços como `502` e usa `maxDuration` compatível com o tempo de geração das imagens.
   - Enquanto as ilustrações forem geradas **sem chave BYOK**, exibe-se um aviso na barra do gerador convidando o professor a **conectar a chave gratuita do Google AI Studio (Gemini)** — com ação direta que abre o modal de conexão — pois o modelo de imagem do Gemini (cota gratuita) entrega qualidade superior ao serviço padrão.
   - As imagens geradas são codificadas em base64 e associadas ao campo `imagemUrl` da questão, sendo salvas com a atividade e impressas no Caderno do Estudante e no PDF.

10. **RN-40 (Ingestão de Conteúdo Original via Documentos PDF e Word DOCX/DOC):**
    - Importação de alunos e materiais dos geradores normal/adaptado compartilham extração: PDF digital é lido localmente; cada página sem texto suficiente de PDF misto/escaneado é renderizada e transcrita por visão BYOK, na ordem original. Imagens JPG/PNG/WebP também são aceitas como material-base. É proibido enviar PDF binário como texto base64 para a IA interpretar.
    - Documentos têm limite de 15MB; imagens, 7MB; PDFs permitem no máximo 10 páginas que necessitem visão por envio, verificado antes de chamadas pagas. Falhas de visão não geram texto inventado nem acionam fallback silencioso. O modo documento preserva nomes, números e tabelas, sem usar instruções específicas de redação manuscrita. DOCX/DOC/TXT e OCR legado de redações permanecem compatíveis.
    - O elaborador de atividades adaptadas permite a entrada do conteúdo a ser adaptado tanto por digitação/colagem de texto livre quanto por upload de arquivos `.pdf`, `.docx`, `.doc` ou `.txt`.
    - O extrator de documentos processa o arquivo, extrai a estrutura textual completa (títulos, enunciados, textos de apoio e questões) e popula o campo de conteúdo da atividade (`conteudoBase`).
    - O sistema valida formatos suportados (`.pdf`, `.docx`, `.doc`, `.txt`) e limites razoáveis de tamanho (até 15MB).
    - O professor pode revisar, editar ou complementar o texto extraído no editor antes de acionar a IA DUA para a geração das questões adaptadas.
    - O componente visual fornece feedback em tempo real com indicador de progresso na extração, card com metadados do documento anexado (nome, tamanho e formato) e botão para remoção/substituição do arquivo.

11. **RN-41 (Importação em Lote de Estudantes PEI via Planilha Excel, CSV ou Lista):**
    - O sistema permite o cadastro em massa de estudantes inclusivos através do envio de arquivos nos formatos Excel (`.xlsx`, `.xls`), valores separados por vírgula (`.csv`) ou listas tabulares/texto (`.txt`).
    - O motor de ingestão mapeia de forma inteligente e tolerante as colunas de Nome, Turma/Ano Escolar e Deficiências/Necessidades, além de campos opcionais como Nível de Suporte (1 a 3), Hiperfoco e Observações pedagógicas.
    - Reconhecimento automático e normalização de termos comuns da comunidade escolar para as categorias oficiais DUA (ex: "Autismo/Asperger" -> `tea`, "Deficiência Intelectual" -> `di`, "Hiperatividade" -> `tdah`, "Baixa Visão" -> `baixa_visao`, "Surdo" -> `surdez`, etc.), com suporte nativo a múltiplas necessidades concomitantes por estudante.
    - O professor tem acesso a uma pré-visualização interativa com a contagem de estudantes identificados e badges das necessidades antes de confirmar a persistência no Banco PEI (`professores/{userId}/alunos_adaptados`).
    - O sistema oferece download de modelo de planilha de exemplo para facilitar o preenchimento sem erros.

12. **RN-42 (Banco de Questões Adaptadas Individuais e Montador de Provas Ajustáveis):**
    - O módulo de adaptações possui banco atômico de questões individuais (`QuestaoAdaptada`), permitindo cadastro manual e salvamento (individual ou em lote) das questões geradas pela IA.
    - Cada questão armazena: enunciado, tipo de questão, alternativas (se aplicável), gabarito, apoio visual/audiodescrição, scaffolding/dicas, disciplina, ano escolar, habilidade BNCC e necessidades DUA atendidas.
    - O Montador de Provas permite selecionar questões do banco, reordenar a sequência livremente, personalizar enunciados, definir instruções e vincular a prova a um estudante PEI específico para impressão acessível e geração de guia de mediação.

13. **RN-43 (Configuração de Necessidades Específicas no Diário Pedagógico):**
    - O aluno cadastrado no Diário Pedagógico pode armazenar o campo opcional `necessidades` (array de IDs do catálogo oficial DUA), gravado junto do próprio aluno dentro da turma (`professores/{userId}/turmas/data`), de forma independente do Banco PEI.
    - O professor pode definir as necessidades no cadastro manual do aluno e editá-las a qualquer momento pela tabela de notas da turma; as categorias devem ser exibidas como badges de identificação rápida ao lado do nome do aluno.
    - Todo valor gravado deve ser sanitizado contra o catálogo oficial (`CATEGORIAS_MAP`): IDs desconhecidos são descartados, duplicatas removidas e arrays vazios não são persistidos (compatibilidade com dados legados).
    - As importações em lote preservam as necessidades quando presentes nos registros de origem.
    - Os dados de necessidades são tratados como sensíveis (LGPD/LBI): restritos ao professor autenticado, exibidos apenas nas telas do Diário e nunca enviados a modelos públicos de IA nem ao Portal do Aluno.

14. **RN-44 (Extração Robusta de JSON nas Respostas de IA):**
    - Correções de atividades solicitam JSON pelo contrato da API, além do prompt. O gateway respeita o modelo BYOK configurado, sem sobrescrevê-lo com modelo de outro provedor; registra o modelo efetivamente retornado. No fallback Gemini, preserva texto/imagens e modo JSON, descarta partes `thought` e repete uma única vez com mais tokens em truncamento; resposta incompleta persistente gera erro, nunca nota inventada.
    - Todo consumo de resposta textual de modelos de IA (geração e correção de questões, correção de redação, importação inteligente de alunos e geração de atividades adaptadas) deve passar por um extrator único (`extrairJsonIA`) que, em cascata: remove blocos markdown (```` ```json ````), extrai o objeto JSON de texto acompanhado de prosa, decodifica strings JSON aninhadas (double-stringified) e repara aspas escapadas (`\"`) remanescentes.
    - A ordem das tentativas deve preservar o parse direto em primeiro lugar, para que `\"` legítimos dentro de valores de um JSON válido não sejam corrompidos.
    - O extrator nunca deve propagar um erro cru de `JSON.parse` (ex.: `Unexpected token '\'`) ao usuário; ao falhar todas as tentativas, lança erro claro no padrão `IA não retornou JSON válido`.

---

## 10. Regras do Portal do Aluno (Login e Identidade)
15. **RN-45 (Login Canônico do Aluno com Exceção de Homônimos):**
    - O login canônico do aluno é **1º nome real + DDMM** (`gerarLoginAluno`): nome em minúsculas, sem acentos, descartando preposições (`de, da, do, dos, das, e, d`) e anexando os 4 dígitos dia+mês de nascimento (ex: `maria1503`).
    - **Exceção de homônimos:** quando 2 ou mais alunos da **mesma turma** resultariam no mesmo login canônico (mesmo 1º nome + mesmo DDMM — ex: dois Pedros nascidos em 11/11), **todos os membros do grupo** passam a usar **1º + 2º nome + DDMM** (`gerarLoginDoisNomes`, ex: `pedrohenrique1111`). A resolução é determinística e pura (sem I/O), calculada sobre a lista de alunos da turma.
    - **Unicidade global na publicação:** antes de gravar `alunoLogin/{sha256(login)}`, a publicação de notas verifica o documento candidato: inexistente ou com `nome` equivalente ao do aluno $\rightarrow$ grava; existente com `nome` divergente (outro estudante de outra turma/perfil) $\rightarrow$ escala para 2 nomes; se mesmo a chave de 2 nomes colidir com `nome` divergente $\rightarrow$ o aluno é reportado como erro de publicação (colisão irreconcetável) para resolução manual, nunca sobrescrevendo a identidade de outro estudante.
    - **Exibidor canônico:** a tabela do Diário exibe o **login armazenado** no Firestore (busca por `nome`), priorizando o candidato igual ao login canônico e depois o candidato com sufixo numérico; apenas para alunos ainda não publicados exibe o login canônico calculado. O exibidor nunca pode sugerir um formato divergente do que a rota de login aceita.
    - **Chaves alinhadas:** todas as fontes que geram login para o mesmo aluno (publicação de notas, vínculo de redação, sincronização de atividades, re-homologação de correções e exibição) devem produzir o mesmo login canônico resolvido, de modo que `sha256(login)` da sessão do aluno seja a mesma chave de `professores/{uid}/correcoes/{key}` usada pelo boletim.
    - **Rota de login:** `POST /api/aluno/login` aceita o login exato normalizado (minúsculas, sem acentos) com fallback legado em maiúsculas; `404` somente quando nenhum dos candidatos localizar o documento.





---

## 11. Regras do Perfil Inclusivo do Aluno (Diário ↔ Adaptações)
16. **RN-46 (Perfil Inclusivo no Cadastro do Diário e Ponte para Atividades Adaptadas):**
    - O aluno do Diário pode armazenar os campos opcionais `nivelSuporte` (apenas 1, 2 ou 3), `hiperfoco` e `observacoes`, gravados junto do próprio aluno dentro da turma (`professores/{userId}/turmas/data`), com normalização idêntica na criação (`criarAlunoDiario`) e na atualização (`atualizarAlunoDiario`): nível fora de 1–3 ou texto vazio/apenas espaços resulta em **omissão do campo** — dados legados continuam válidos e as leituras usam default nível 1 e textos vazios (nenhuma migração de dados).
    - O professor define os 3 campos no cadastro manual do aluno e pode editá-los a qualquer momento pela tabela de notas, junto ao editor existente de necessidades (mesmo padrão da RN-43).
    - O form de Atividades Adaptadas oferece o botão **"Carregar do Diário"** no card de Perfil Inclusivo: lista as turmas do professor autenticado (mesma fonte do Diário) e, ao selecionar um aluno, preenche identificação, necessidades (sanitizadas), nível de suporte, hiperfoco e observações através da função pura `paraPerfilInclusivo`, exibindo o vínculo ativo ("Diário: {nome}") com a ação Desvincular, que restaura o estado vazio default do form.
    - A ponte é de **leitura única** no momento do carregar: não existe sincronização automática ou bidirecional entre Diário e Banco PEI; alterações posteriores em uma fonte não propagam para a outra.
    - Entradas do doc de turmas sem `nome` válido são ignoradas pelo seletor (nunca propagando erro bruto ao usuário); falha de leitura do Firestore exibe mensagem com "Tentar novamente" sob ação do usuário, sem loop automático.
    - Dados sensíveis (LGPD/LBI): `nivelSuporte`, `hiperfoco` e `observacoes` seguem as mesmas restrições da RN-43 — exibidos apenas nas telas do professor autenticado (Diário e Adaptações), nunca enviados ao Portal do Aluno nem a logs de cliente; encaminhados a modelo de IA somente dentro da geração adaptada iniciada explicitamente pelo professor (chave BYOK dele).
    - **Alunos do Diário no Banco de Alunos cadastrados (lista unificada):** o modal `ModalAlunoPEI` ("banco de alunos cadastrados") exibe a união do Banco PEI com os alunos do Diário via função pura `montarListaBancoAlunos(banco, diario)`: entradas do Diário recebem `origem: 'diario'`, `chave` estável para React key e os campos do perfil inclusivo via `paraPerfilInclusivo`; a deduplicação é por `nome|turma` normalizados (minúsculas/trim) e **o registro do Banco PEI vence** (mantém `id` real para vínculo); entradas sem `nome` válido são descartadas nunca propagando erro.
    - Ao selecionar uma entrada `origem: 'diario'` na lista do banco, o form preenche os mesmos campos do fluxo "Carregar do Diário" e ativa o vínculo "Diário: {nome}" (estado `estudanteDiario`); entradas `origem: 'banco'` mantêm o fluxo `estudantePEI` atual. Os alunos do Diário são carregados pela página (mesma leitura da RN-46) ao abrir o modal do banco; falha de leitura silenciosamente deixa a lista só com o Banco PEI (sem loop automático; retry fica sob "Tentar novamente" do seletor Diário).

---

## 12. Regras de Robustez da Resposta de Geração Adaptada (Tolerância a Tipos Inválidos da IA)
17. **RN-48 (Normalização da Resposta de Geração Adaptada — defesa em profundidade):**
    - A rota `POST /api/adaptacoes/gerar` **nunca** retorna a resposta bruta da IA: tanto o sucesso quanto o fallback de parse passam pela função pura `normalizarRespostaGeracao` (domínio) antes do `NextResponse.json`.
    - `normalizarRespostaGeracao` coerça tipos estruturais sem descartar informações desconhecidas (spread do objeto original preservado):
      - `atividadeAdaptada`, `guiaMediacao` e `aluno`: objeto puro (`null`/array/primitivo → `{}`).
      - `atividadeAdaptada.questoes`: array de objetos (`Array` → filtrada; objeto único/mapeado → `Object.values`; `null`/outro → `[]`); cada questão ganha `alternativas` como array de textos (string única → `[string]`; contéudo não textual → serializado) e campos textuais (`enunciado`, `tipo`, `apoioVisualDescricao`, `apoioVisualPromptIngles`, `dicaScaffolding`) convertidos por `textoSeguro`.
      - `diretrizesHarmonizadas` e `guiaMediacao.passoAPassoProfessor`: arrays (string não vazia → `[string]`; `null` → `[]`); `aluno.necessidades`: array de strings.
      - Campos textuais renderizados pela UI (`titulo`, `disciplina`, `anoEscolar`, `instrucoesAluno`, `objetivoPedagogicoInalterado`, `tempoEstimado`, `antecipacaoComportamental`, `criteriosAvaliacaoFlexibilizada`): apenas primitivos são aceitos como-is; objetos/arrays aninhados são serializados via `textoSeguro` (o React **não** renderiza objetos como filhos e derrubaria a página).
    - O `VisualizadorAtividadeAdaptada` normaliza a resposta **na entrada** (mesma função pura, antes do destructure) para que também dados legados carregados do banco não derrubem a renderização: nenhuma combinação de `null`/tipo errado na resposta pode lançar exceção de cliente (tela preta de erro global do Next).
    - Ausência de campo continua valendo default da UI (`titulo` → "Atividade Adaptada", listas vazias etc.); a normalização nunca propaga erro bruto da IA ao usuário nem altera a forma feliz canônica.
    - Mantém-se o fallback estruturado atual (status 200 com atividade mínima) quando o parse do JSON da IA falha.
    - **Imports e símbolos de render:** todo símbolo usado na renderização (ícones, componentes) deve estar importado no arquivo — um `ReferenceError` de render (caso real: `<BookOpen>` usado no visualizador sem import desde `32fa329`) é da mesma classe de defeito (tela preta global do Next logo após a geração) e é coberto pelo caso feliz da UT-40; a auditoria de símbolos usados × importados em `src/` não pode reintroduzir esse padrão.

---

## 13. Regras de Integração de Grade e Calendário
18. **RN-51 (Sincronização Meu Horário Escolar ↔ Calendário Pedagógico):**
    - A função pura `converterGradeParaAulasSemanais(schedule, days, slots)` mapeia a grade do Meu Horário (`${dayId}_${slotId}`) para a estrutura de dias letivos e slots do Calendário.
    - Slots marcados como recreio/intervalo (`isBreak: true`) são estritamente ignorados na conversão.
    - Se uma célula contiver disciplina e turma definidas, gera um item de aula associado ao dia e horário correspondente.
    - Evolução implementada em 23/10/2026: o Calendário deve carregar os horários cadastrados no Meu Horário Escolar para a turma selecionada, sem exigir redigitação. A identificação usa correspondência exata normalizada; correspondências duvidosas exigem seleção manual, sem misturar turmas por substring.
    - A integração deve preservar todos os blocos de horário da turma, inclusive horários separados no mesmo dia, ignorando intervalos. Dados de exemplo do Meu Horário não equivalem a uma grade cadastrada pelo professor.
    - A atualização deve apresentar prévia, período de aplicação e alterações antes de gravar; preservar conteúdos vinculados e aulas realizadas. Conflitos devem ser explicitados, sem excluir silenciosamente o histórico. Repetir a importação da mesma grade não pode duplicar aulas.
    - Carregar horários e aplicar alterações são etapas distintas: a leitura pode preencher a proposta automaticamente, mas uma mudança no Meu Horário não autoriza apagar/recriar silenciosamente o calendário existente.

---

## 14. Regras de Diagnóstico Contínuo de Redação ENEM
19. **RN-52 (Evolução Longitudinal e Diagnóstico de Competências ENEM):**
    - A função pura `calcularEvolucaoCompetencias(historicoRedacoes)` processa a lista cronológica de correções do aluno.
    - Calcula a média ponderada/aritmética das notas em cada competência (C1 a C5).
    - Identifica automaticamente a **Competência Alvo** (menor média entre C1..C5) para intervenção pedagógica prioritária.
    - Detecta a tendência geral (`ascendente`, `estável` ou `descendente`) comparando as primeiras e as últimas redações.

---

## 15. Regras de Acessibilidade e Leitor Imersivo (TTS)
20. **RN-53 (Leitor Imersivo com Síntese de Voz e Limpeza Fonética):**
    - A função pura `prepararTextoParaLeitura(texto)` higieniza marcações HTML e Markdown (`###`, `**`, tabelas, links) para produzir texto foneticamente fluído para o motor de Text-to-Speech (TTS / Web Speech API).
    - Permite taxa de fala (*rate*) restrita aos limites de conforto cognitivo: entre `0.75` e `1.25`.
    - Suporta estados canônicos de leitura: `idle`, `playing`, `paused`.

---

## 16. Regras de Frequência Escolar e Alerta Legal de Evasão (LDB)
21. **RN-54 (Cálculo de Frequência e Alerta de Infrequência - LDB Art. 24):**
    - A taxa de presença é calculada por `calcularFrequencia(presencas, totalAulas)`: percentual arredondado em 2 casas decimais.
    - Classificação de risco de reprovação por infrequência (LDB Art. 24 estabelece mínimo de 75% de frequência):
      - Faltas $< 20\%$ $\rightarrow$ `regular`
      - $20\% \le$ Faltas $< 25\%$ $\rightarrow$ `alerta` (risco iminente)
      - Faltas $\ge 25\%$ $\rightarrow$ `critico` (reprovação legal)
    - Função pura `marcarPresencaTodos(alunos, status)` gera lote inicial em 1 clique para chamada rápida.

---

## 18. Regras de Registro e Consolidação de Frequência Escolar
23. **RN-56 (Registro Diário de Chamada e Consolidação por Aluno):**
    - O diário armazena o histórico de chamadas sob `turma.frequencias`:
      - Chave: data no formato ISO `YYYY-MM-DD`.
      - Conteúdo: `{ quantidadeAulas: number, presencas: Record<string, 'P' | 'F' | 'FJ'>, atualizadoEm?: string }`.
    - A função pura `consolidarFrequenciaTurma(alunos, frequencias)` processa todo o histórico acumulado e retorna para cada aluno:
      - `alunoId`, `nome`.
      - `totalAulas`: soma das aulas ministradas nos dias registrados.
      - `presencas`: quantidade de aulas com presença (`P`).
      - `faltas`: quantidade de aulas com ausência injustificada (`F`).
      - `faltasJustificadas`: quantidade de faltas justificadas (`FJ`).
      - `percentual`: percentual de frequência arredondado com 2 casas decimais.
      - `statusLdb`: classificação legal (`regular`, `alerta` ou `critico` conforme RN-54).
    - Idempotência: salvar a chamada de uma data existente substitui o registro do dia sem duplicar aulas.

---

## 19. Regras da Ficha Individual do Aluno 360º (Conselho de Classe e Reunião de Pais)
24. **RN-57 (Consolidação da Ficha 360º do Aluno):**
    - A função pura `consolidarFichaAluno360({ aluno, turma, frequenciasTurma, historicoRedacoes, parecerManual })` consolida todas as dimensões pedagógicas do estudante:
      - **Identificação**: Nome do aluno, ID/matrícula, nome da turma, ano/série, data de emissão.
      - **Rendimento Acadêmico**:
        - Notas bimestrais (B1, B2, B3, B4), Semestre 1, Semestre 2, Exame Final e Total Anual apurados.
        - Situação de Rendimento: `Aprovado`, `Recuperação`, `Em curso` ou `Reprovado por Nota`.
      - **Assiduidade e Cumprimento LDB (Art. 24)**:
        - Dados apurados pelo módulo de frequência: total de aulas, presenças, faltas injustificadas, faltas justificadas e taxa percentual de frequência.
        - Parecer Legal: `regular` (≥ 80%), `alerta` (75% a 79.99%) ou `critico` (< 75% risco de reprovação).
        - Sem aulas/base válida, a ficha expõe `disponivel: false` e `semRegistros: true`; a exportação apresenta “sem registros/indisponível” e não afirma 100% nem regularidade. A consolidação bruta `consolidarFrequenciaTurma` preserva o contrato numérico legado para chamadores existentes; o estado de indisponibilidade é a autoridade para exibição e PDF.
        - Presença real zero (`totalAulas > 0` e nenhuma presença) continua sendo frequência apurada: `0%`, `critico` e alerta legal, distinta de ausência de base.
      - **Perfil Inclusivo & Acessibilidade DUA**:
        - Se o aluno possuir o campo `necessidades`, mapeia as diretrizes oficiais DUA e lista adaptações sugeridas. Caso contrário, registra `Perfil de Desenvolvimento Regular`.
      - **Evolução de Redação e Escrita (se houver)**:
        - Se houver redações vinculadas, extrai total de textos, média geral, competência de destaque e competência alvo prioritária.
      - **Síntese e Formalização**:
        - Espaço para parecer pedagógico qualitativo e campos formais de assinatura do Professor, Coordenação e Responsável Legal.

---

## 20. Regras do Diário de Bordo e Ocorrências Pedagógicas
25. **RN-58 (Registro e Gestão de Ocorrências Pedagógicas):**
    - O diário armazena o histórico de ocorrências e anotações formativas sob `turma.ocorrencias`:
      - Array de objetos contendo: `id`, `data` (formato ISO `YYYY-MM-DD`), `tipo` (`pedagogica` | `comportamental` | `elogio` | `alinhamento_familia`), `titulo`, `descricao`, `alunoIds` (array de IDs, vazio para a turma toda), `visivelFamilia` (booleano) e `criadoEm`.
    - A função pura `adicionarOcorrencia(ocorrencias, novaOcorrencia)`:
      - Valida `tipo` obrigatório e restrito aos 4 tipos canônicos.
      - Rejeita ocorrências sem `titulo` ou sem `descricao`.
      - Normaliza a data para ISO `YYYY-MM-DD`.
      - Atribui identificador único idempotente e timestamp de auditoria.
      - Retorna novo array imutável ordenado por data decrescente (mais recente primeiro).
    - A função pura `filtrarOcorrencias(ocorrencias, filtros)`:
      - Permite filtrar por `tipo`, `alunoId`, `termo` (busca em título e descrição) e `apenasFamilia`.
    - A função pura `removerOcorrencia(ocorrencias, ocorrenciaId)`:
      - Remove a ocorrência pelo ID retornando novo array imutável.

---

## 21. Regras de Publicação Digital de Atividades Adaptadas
26. **RN-59 (Publicação Online de Atividades Adaptadas no Portal do Aluno):**
    - O professor pode converter e publicar uma atividade adaptada DUA diretamente para a coleção `atividades`:
      - Função pura `converterAdaptadaParaAtividadeOnline(params)`:
        - Recebe: `adaptacao` (objeto gerado pela IA ou recuperado do banco), `turmaId`, `alunoId`, `professorId`, `prazoEntrega`, `bimestre`.
        - Mapeia as questões para o formato oficial com `numero`, `enunciado`, `notaMaxima` (distribuída ou padrão), `tipo` (`multipla_escolha` ou `discursiva`), `alternativas` estruturadas, `apoioVisualDescricao`, `apoioVisualUrl`, `scaffolding` (dica).
        - Oculta o gabarito da visão pública e preserva a chave de correção internamente.
        - Define `tipoAtividade: 'adaptada'`.
        - Define `alunoExclusivoId: alunoId`: garante que a atividade seja estritamente individual e invisível para os demais alunos da turma.
    - Função pura `filtrarAtividadesParaAluno(atividades, alunoId)`:
      - Atividades regulares (`alunoExclusivoId == null` ou `undefined`) são visíveis para qualquer aluno da turma.
      - Atividades adaptadas com `alunoExclusivoId` são visíveis **única e exclusivamente** para o aluno com `alunoId === alunoExclusivoId`.
    - Acessibilidade no Portal do Aluno (`/aluno/atividade/[id]`):
      - Questões adaptadas disponibilizam botão de Leitor Imersivo (TTS) com síntese de voz nativa e texto higienizado (`prepararTextoParaLeitura`).
      - Dicas pedagógicas (*scaffolding*) ficam ocultas por padrão e podem ser expandidas pelo aluno em caso de necessidade.

---

## 22. Regras de Integração de Atividades da Turma, Filtro Inclusivo e Sigilo LGPD
27. **RN-60 (Importação de Atividades Regulares da Turma para Adaptação DUA):**
    - O gerador de atividades adaptadas (`/adaptacoes`) permite reaproveitar com 1 clique qualquer atividade já cadastrada para a turma no Diário ou no módulo de Atividades:
      - Função pura `extrairTextoAtividadeTurma(atividade)`:
        - Recebe o objeto da atividade da turma e extrai ordenadamente o título, instruções e a lista de questões com seus enunciados e alternativas formatadas.
        - Retorna o texto consolidado pronto para ser injetado no campo `conteudoBase`.
      - O formulário preenche automaticamente: `tema`, `disciplina`, `anoEscolar` e `conteudoBase`, permitindo ao professor selecionar o estudante com deficiência e gerar a adaptação sem redigitação.

28. **RN-61 (Filtro e Identificação de Estudantes com CID/Necessidades no Diário):**
    - O seletor "Carregar do Diário" em Atividades Adaptadas prioriza a busca por estudantes elegíveis ao AEE/DUA:
      - Função pura `filtrarAlunosComNecessidades(alunos, { apenasComNecessidades = true })`:
        - Quando `apenasComNecessidades: true` (padrão), retorna apenas alunos com `Array.isArray(aluno.necessidades) && aluno.necessidades.length > 0` ou que tenham anotações de perfil inclusivo.
        - Quando `false`, retorna todos os alunos da turma.
      - A interface exibe badges de identificação rápida (ex: TEA, TDAH, Baixa Visão) ao lado do nome do estudante e um contador de alunos com necessidades na turma.

29. **RN-62 (Sigilo de Dados Sensíveis de Saúde e Diagnósticos Clínicos - LGPD / LBI):**
    - **Portal do Aluno (`/aluno`):** É estritamente proibido exibir códigos de CID, laudos médicos ou terminologias diagnósticas estigmatizantes para o estudante. O endpoint `/api/aluno/boletim` remove chaves médicas (`cid`, `laudo`, `necessidades`) das respostas entregues ao aluno. Apenas o badge afirmativo "Acessível DUA" e as ferramentas de suporte (TTS, dicas) são disponibilizados.
    - **Ficha 360º / Relatório Individual (`generateFichaAluno360PDF`):**
      - O parâmetro `incluirDiagnosticoClinico: boolean` controla a exibição de dados de saúde no documento:
        - Quando `false` (padrão para **Relatório da Família / Responsáveis**): a seção de inclusão omite códigos de CID e nomes de patologias, descrevendo exclusivamente as estratégias metodológicas, recursos de acessibilidade e diretrizes pedagógicas ativas (ex: "Estratégias de Apoio Visual, Comunicação Objetiva e Recursos Concretos DUA").
        - Quando `true` (**Dossiê Técnico para Conselho de Classe / Equipe AEE**): exibe as categorias completas de diagnóstico e nível de suporte para análise colegiada.





30. **RN-63 (Importação de Notas do Simulado por Imagem/PDF):**
    - A seleção tem botão explícito e visível `Selecionar arquivo`, acessível por teclado, com os nomes dos arquivos escolhidos. `Ler arquivos` inicia a extração somente após a seleção; os controles ficam bloqueados durante leitura/aplicação.
    - O professor pode enviar um ou mais PDFs/imagens para preencher exclusivamente o campo `simulado` dos alunos já cadastrados na turma e no bimestre selecionados. A extração usa o pipeline visual compartilhado e a chave BYOK; não interpreta bytes de PDF como texto.
    - Antes de alterar dados, apresenta prévia com nome no documento, aluno correspondente, nota e situação. Acentos, caixa e espaços são normalizados; nomes aproximados, desconhecidos, homônimos e duplicados no documento não recebem associação automática. Nomes/notas extraídos podem ser revisados pelo professor.
    - Aceita zero e vírgula decimal; recusa valores ausentes, inválidos, negativos e superiores a `simuladoMaxLanca` (padrão 5), sem truncar nem converter escala. IA não inventa notas nem usa total/atividades como simulado quando a coluna não estiver clara.
    - Importação preenche somente campos vazios (`undefined`, `null`, `''`), preservando notas existentes, inclusive zero. Aplica lote único e revalida o estado atual para proteger edições posteriores à prévia. Não altera atividades, outras turmas, outros bimestres ou o total calculado.

31. **RN-64 (Sincronização Isolada das Notas de Atividades):**
    - Na visão de uma turma/bimestre, listagem, entregas, correção em lote e sincronização restringem-se à turma e ao bimestre selecionados. Atividades compartilhadas não autorizam gravar a nota de uma entrega em outras turmas.
    - Cada nota corrigida/revisada pertence exclusivamente a `entrega.turmaId`/`entrega.alunoId` e ao bimestre válido da atividade. Entregas de alunos inexistentes, turmas não vinculadas, outro bimestre ou sem status corrigido/revisado são ignoradas; nota revisada prevalece, inclusive zero.
    - Correção/revisão individual atualiza somente aquela atividade/aluno/turma/bimestre. É proibido acionar sincronização ampla ou publicar um mapa vazio de bimestres após uma correção.
    - No Banco Completo sem filtros, permanece a ação explícita `Sincronizar todas as notas`. Com filtros, a sincronização respeita turma/bimestre selecionados. Tipos string/número de bimestre são normalizados.
    - A persistência usa transação para preservar alterações concorrentes. Fora do escopo, turmas, bimestres, atividades e notas permanecem intactos.

32. **RN-65 (Correção Manual/IA e Devolutivas no Portal e Relatórios):**
    - Cada entrega permite `Corrigir com IA` e `Corrigir manualmente`. Correção manual não exige chave nem chamada de IA; permite nota e feedback por questão e feedback geral. Em atividade legada, exige nota total e feedback geral.
    - Notas devem ser números finitos, entre zero e o máximo da questão/atividade; ausência não equivale a zero. Em múltiplas questões, a nota total é a soma arredondada a duas casas das notas das questões. Feedback textual por questão é obrigatório na correção manual.
    - A entrega corrigida manualmente recebe `tipoCorrecao: manual`, status `revisado`, resultados/feedback atuais, autor e data; preserva registro anterior para auditoria e prevalece sobre o resultado de IA anterior. Correção manual, inclusive zero, não recebe penalização automática posterior. Nova correção IA confirmada explicitamente atualiza nota/feedback e remove a precedência da revisão anterior, preservando-a no histórico.
    - Portal do Aluno exibe resultado e feedback geral/por questão de ambas as modalidades, inclusive questões objetivas. Relatório PDF do aluno (boletim) e Ficha 360º incluem as devolutivas completas, com paginação, origem da correção, nota, enunciado e resposta quando disponíveis.
    - Histórico de feedback é restrito ao aluno, turma e atividades do professor correspondente, sem incluir outras entregas ou dados clínicos. Persistência e sincronização continuam respeitando RN-64. Falha ao salvar não fecha o editor nem apresenta sucesso.

33. **RN-66 (Evolução segura do Calendário Pedagógico):**
    - Aulas distinguem histórico de conteúdo de vínculos ativos: registros PARCIAL/NAO_REALIZADA conservam o conteúdo histórico, mas não tornam o tópico indisponível após devolver/reagendar. Apenas CONCLUIDA conclui conteúdo; estatísticas contam tópicos únicos do plano.
    - Distribuição reserva a duração em tempos disponíveis, preserva concluídas/parciais e datas anteriores ao início escolhido, exclui conteúdos concluídos ou já vinculados fora do recorte e retorna pendências explícitas. Modos: preencher vagas e reorganizar futuras, com prévia.
    - Reagendamento preserva histórico e devolve conteúdo sem vaga à lista de pendentes. Todos os feriados de uma operação são bloqueados antes do deslocamento; resultado calculado e persistido deve ser único. Remover um bloqueio reabre somente aulas canceladas automaticamente por ele, sem redistribuir silenciosamente.
    - Atualização de grade reconcilia horários no período e a partir de data escolhida: preserva aulas realizadas e conteúdos; mudanças incompatíveis exibem conflitos e bloqueiam aplicação até resolução. Nenhuma exclusão silenciosa. Gravação de grade e aulas acontece atomicamente, com revalidação contra alterações concorrentes.
    - Ano letivo é explícito. Documentos de grade/plano/feriados usam chave turma+ano, com leitura legada somente para o ano compatível e sem sobrescrever os registros legados. Aulas mantêm ano derivável da data. Operações restringem-se a turma/ano/período.
    - A interface apresenta Calendário, Conteúdos e Configurações, filtros de ano/período, busca e estados de conteúdos (pendentes/agendados/concluídos), edição de conteúdos vinculados, visão de lista em telas estreitas e ações acessíveis por toque.
    - Importação permite arquivo e texto, extração, revisão editável, mesclar/substituir e confirmação. Substituição não descarta conteúdo vinculado/histórico sem resolução. *(Atualização IA-03 B3.3b2 — 29/11/2026)* Antes de organizar conteúdos via IA (`POST /api/calendario/importar`), `Extrair conteúdos` abre cópia textual externa editável isolada da fonte original e da identificação local de turma/professor (sem credenciais/rede até confirmação explícita, com texto até 60.000 e disciplina até 200 caracteres, ano letivo explícito de 4 dígitos, confirmação inicialmente desmarcada e invalidada por edição, troca de arquivo/fonte/contexto ou troca de sessão mesmo sem rerender); salvar continua ação separada sem persistir cópia externa/digest e a revisão certifica correspondência da cópia, não anonimato ou consentimento contratual. Recessos aceitam intervalo. Status parcial/não realizado registra justificativa e descrição do restante. PDFs preservam conteúdos completos com paginação.
    - Limpeza e exclusão de aulas restringem-se ao período selecionado e preservam concluídas/parciais. Operações aguardam persistência, conservam dados em erro e exibem estado de processamento. Troca de turma/ano descarta respostas de carregamentos anteriores.

34. **RN-67 (Aprovação semestral e anual):**
    - Cada semestre é avaliado separadamente: mínimo de 25 pontos; o ano exige soma de pelo menos 50 pontos. Mantêm-se os pesos bimestrais 2 e 3 e a substituição pela recuperação existente.
    - Semestre com dois bimestres lançados recebe Aprovado (>=25) ou Recuperação (<25). Semestre incompleto recebe Em andamento; nenhum lançamento recebe Sem notas. Zero é lançamento válido.
    - Situação anual só é conclusiva com os quatro bimestres lançados: Aprovado (>=50), Recuperação (<50). Antes disso, Em andamento, independentemente do total parcial. A situação anual não substitui a situação de cada semestre.
    - Mapa Anual, Portal, boletim PDF, Ficha 360º e exportações compartilham a classificação. Metas e pontos faltantes identificam a etapa correta; déficit do primeiro semestre não é apresentado como requisito do segundo. Cores bimestrais permanecem independentes.
    - Publicação inclui a recuperação apenas do aluno correspondente, inclusive zero. Portal utiliza esse registro no cálculo compartilhado; registros antigos permanecem compatíveis sem recuperação e recebem o campo ao republicar.

35. **RN-68 (Evolução segura e clareza do Diário Pedagógico):**
    - Migrações preenchem somente critérios ausentes, com versão explícita, sem redefinir personalizações. Configuração exige escala positiva, pesos não negativos com soma positiva e limites válidos. Nota rejeita texto parcial, não finitos e fora da escala, sem truncamento silencioso. Atividades somam até o teto configurado; prévia explica o cálculo e impactos dos critérios.
    - Carregamento não remove vínculos como efeito lateral, inclusive em falha ou vazio. Persistência usa revisão transacional e fila por conta; falha/conflito conserva rascunho local e exige resolução explícita. Estados visíveis: salvando, salvo na nuvem, pendente e falha/conflito. Lista vazia persiste; saída não cancela alterações pendentes. Cache, histórico e backup são isolados por conta; ano letivo é explícito sem reatribuição silenciosa de notas legadas.
    - Chamada recupera presenças e quantidade juntas; nova chamada requer conferência explícita. Sobrescrita de chamada existente exige revisão. Sugestões vêm de aulas da turma/data no calendário ou horários cadastrados, sem sobrescrever chamada existente. Feriado/cancelamento permite somente exceção justificada. Falha ao salvar mantém formulário.
    - Backup/restauração valida estrutura profunda, IDs únicos, notas finitas, configurações e versão. Prévia informa alcance; mesclar não sobrescreve colisões sem escolha explícita; substituir cria cópia de segurança antes de aplicar e aguarda persistência. Erro não exibe sucesso.
    - Ocorrências familiares da Ficha 360º limitam-se às autorizadas e pertinentes ao aluno ou turma inteira. Prévia identifica registros incluídos e avisa que exportar não envia mensagens nem publica no Portal. Linha do tempo reúne dados existentes com filtro de privacidade.
    - Interface oferece Notas, Frequência, Ocorrências e Resumo anual; critérios e ações avançadas separados; menu textual de ações do aluno; busca/filtros; navegação por Tab/Enter/Esc e colagem de notas com prévia antes da aplicação. Turma/bimestre sempre identificados.
    - Publicação é ação explícita com prévia de turma, bimestre/ano, aptos e pendências. Publicar um período preserva períodos já publicados fora do recorte. Resumo de resultados e falhas persiste; repetição restringe-se às falhas. Última publicação e alterações posteriores são indicadas. Salvar, sincronizar atividades e publicar têm explicações distintas.
    - Visão geral e conferência do fechamento indicam notas ausentes, atividade acima do teto, critérios divergentes, chamadas pendentes e falta de dados de acesso. Alertas abrem a área pertinente. Relatórios identificam alcance anual ou bimestral.
    - Histórico registra autor, data, origem e valores anterior/novo das edições do Diário; desfazer restaura alterações com confirmação e sem descartar edições concorrentes. Arquivar preserva histórico; promover/copiar alunos cria turma com IDs próprios e bimestres vazios no ano de destino, mantendo origem intacta.


## RN-69 — Correções seguras do Gerador de Atividades
- Aluno acessa somente atividade atribuída, com token aleatório emitido e ativo ou token legado acompanhado de sessão/vínculo vigente. Não retornar cadastro da turma, critérios privados ou dados de terceiros.
- Turma/aluno/bimestre são derivados do vínculo autorizado. Entrega é validada e criada em transação, sem substituir entrega/correção anterior. IDs novos incluem turma; leitura legada exige correspondência do contexto.
- Similaridade é somente alerta: nenhuma redução automática de nota. Correção, sincronização e publicação têm estados explícitos no módulo; compatibilidade de componentes legados não habilita publicação automática na página atual.
- Editor aguarda sucesso, conserva dados no erro e ID entre tentativas. Horário local não muda ao reeditar; gabarito deve apontar alternativa preenchida; nota e critérios usam mesma escala; material pendente impede publicação/geração.
- Turmas reutilizam persistência por conta/revisão do Diário. Ano/arquivo e troca de contexto não misturam dados. Arquivar atividade conserva notas/entregas e revoga uso pelos alunos.
- Publicação incompleta é retomável por ID, com acessos reconciliados sem expor cadastros. Com entregas, mudanças estruturais de bimestre, questões, escala e destinatários são recusadas; duplicar é alternativa futura, sem migração destrutiva.


### RN-70 — Comparação semântica do Diário
- A ordem das chaves de objetos não indica alteração de conteúdo. A ordem de arrays, notas, valores zero/null/ausentes e revisão permanecem significativos.
- Gravações sucessivas e registro de publicação não geram conflito apenas por reordenação de mapas após leitura do Firestore.
- Recuperar conflito antigo só pode salvar o rascunho quando revisão, existência/origem e conteúdo da base ainda correspondem à nuvem; mudança real continua bloqueada.
- Aviso de sessão antiga diferente da nuvem usa a mesma comparação de conteúdo, sem apagar ou aplicar dados automaticamente.


### RN-71 — Cabeçalho compacto de turma
- Identificação/abas e indicadores/ações ocupam duas faixas compactas, com quebra responsiva sem sobreposição.
- Indicadores mantêm cores, contagens e rótulos completos; número e texto lado a lado, sem quebra interna dos rótulos.
- Exportação, importação, navegação e cálculos permanecem iguais. Em telas estreitas os itens mudam de linha, sem cortar conteúdo nem exigir rolagem horizontal da página.

## RN-72 — Imagens adaptadas revisáveis (contrato visual v2)

- A nova experiência de imagem distingue manter original, adaptar com referência e criar. Original e resultado permanecem vinculados à questão por identificador estável; extração de texto não equivale a adaptação de imagem.
- Plano visual explicita objetivo/elementos/quantidades/restrições, ano escolar, tamanho final e descrição acessível. Desenhos exatos (contagem, fração, gráfico e geometria) usam dados validados e composição determinística, sem inventar fatos.
- API v2 valida bytes decodificáveis, limites e resolução; usa configuração explícita compatível e timeout. Gemini selecionado utiliza API Google, sem troca silenciosa para outro serviço. Compatibilidade legada não constitui certificação de qualidade.
- Aprovação docente é vinculada à versão/imagem/enunciado/plano/descrição. Alterar qualquer elemento invalida aprovação. Verificação por IA é auxílio e nunca aprova automaticamente. Original sem qualidade suficiente pode ser salvo como rascunho, mas não distribuído como figura obrigatória aprovada.
- Imagem, metadados, histórico e aprovação seguem para atividade/banco/prova/Portal. Salvar recebe o estado visual atualizado. Regenerar mantém versão anterior e não pode aplicar resposta atrasada a outra questão/resultado. Impressão aguarda imagens e bloqueia figura obrigatória ausente ou pendente.
- Arquivos grandes usam armazenamento de objetos isolado por conta e referências imutáveis; falhas precisam ser apresentadas e não descartar o rascunho. Não introduzir nova dependência do extrator compartilhado de listas/notas.
- PDFs permitem selecionar página original como referência, mesmo quando têm camada de texto; associação à questão e adequação são revisadas pelo professor. Fonte histórica/artística pode ser mantida, sem apresentar recriação como original.
- Qualidade é aferida tecnicamente e pedagogicamente; não anunciar perfeição ou acerto de 100%. Revisão visual real, impressão física e disponibilidade dos modelos na conta são etapas de homologação que não podem ser simuladas como concluídas.

## RN-73 — Redação segura, revisável e com histórico
- Cada redação tem ID único, alunoId/turmaId/anoLetivo separados do login; salvar nova redação nunca substitui outra. Registros legados permanecem legíveis, sem migração/apagamento no carregamento.
- Abrir o módulo não grava turmas. Usar persistência compartilhada isolada por conta; não sobrescrever Diário por timestamp de cache.
- Consulta discente exige sessão, vínculo vigente e propriedade da redação, publicação e ausência de arquivamento. Projeção pública exclui campos internos; legado exige loginKey/login equivalente, nunca apenas professor.
- Correção usa BYOK/provedor escolhido (substitui exclusividade antiga da RN-06); Gemini chama Google. Avaliação completa valida cinco competências 0/40/80/120/160/200, soma estrita; parcial não inventa zeros nem total de 1000. Anulação explícita persiste motivo e zeros. Conjunto incompleto de competências solicitadas não é resultado válido. Por compatibilidade RN-49, cinco campos completos e válidos podem ser recuperados de resposta sem fence final ou narrativa truncada; nunca preencher campo ausente.
- Correção IA e manual seguem revisão docente; rascunho, corrigido/revisado, publicado e arquivado têm estados explícitos. Revisões registram autor/data e versão anterior. Publicar exige confirmação; legado publicado mantém compatibilidade segura.
- *(Atualização IA-03 B3.3a — 29/11/2026)* No `POST /api/corrigir` público (`exigirRevisaoConteudo: true`), a correção IA exige declaração `revisaoConteudo` compatível com o snapshot revisado e recusa envio direto de `imageBase64` (`409 DIRECT_IMAGE_REQUIRES_B2_2`); manuscritos fotografados seguem pela UI em etapas (B2.2 → `/api/extrair` → cópia editável B2.1 → `/api/corrigir`), enquanto `generateCorrection` interno permanece inventariado sem exposição pública. Correspondência criptográfica da declaração não equivale a anonimato ou consentimento contratual (`C` pendente).
- Texto original, tema, motivadores, fonte, contexto e resultado permanecem em rascunho por conta; erro de salvamento permite repetir sem consumir IA. Falha de identificação encerra processamento. Requisições antigas não afetam outro contexto.
- Extração PDF é por página: preservar texto digital e transcrever páginas escaneadas, com limite e revisão. Correção direta não descarta imagem. Seleção de arquivo informa limites e progresso.
- Arquivar/restaurar não apaga vínculos de notas/atividades. Importação/migração legada é explícita, com backup/prévia, sem destruição ou associação automática por nome.
- Histórico e métricas usam os mesmos filtros de turma/ano/bimestre/aluno. Falha visível com repetição. Feedback e PDF usam contrato de notas/versão/data coerente. Evolução normaliza scoreData/totalScore, excluindo avaliações parciais ou inválidas.

## RN-74 — Simplificar Meu Horário Escolar
- Remover botão, modal e acionamento do Gerador Mágico do Meu Horário Escolar, por decisão do usuário. Não substituir por outro gerador.
- Preservar cadastro/edição manual, horários e intervalos personalizados, importação PDF/JSON, backup, impressão e integração com o Calendário. Horário Inteligente é módulo distinto e não integra esta remoção.
- Demais achados da auditoria de Meu Horário Escolar permanecem propostas, sem implementação automática.

## RN-75 — Portal do Aluno: indisponibilidade, nota ausente e devolutiva
- Falha de leitura de uma seção não é ausência de conteúdo. `GET /api/aluno/boletim` informa `falhas` por seção (`notas`, `atividades`, `entregas`, `tokens`, `redacoes`), mantém as seções lidas e continua respondendo 200; a tela apresenta o aviso da seção, permite nova tentativa e preserva o que já foi exibido. Nenhuma seção com falha é anunciada como “sem dados”.
- Nota não lançada difere de zero. Critério sem lançamento é exibido como traço com indicação “Ainda não publicado”; zero lançado permanece `0,00`. A fórmula bimestral, as cores e a aprovação 25/25/50 não mudam.
- Devolutiva objetiva reconhece `objetiva` e `multipla_escolha`, inclusive variações de grafia, e apresenta resposta marcada e indicador de acerto/erro. Objetiva e múltipla escolha compartilham a mesma apresentação; o selo de método reflete correção manual, IA ou revisão.
- Comprovante de entrega usa a data serializada da entrega (Timestamp, `{seconds}`, `{_seconds}`, número ou texto ISO). Data ausente ou inválida é declarada indisponível; nunca é substituída pela data atual do dispositivo.
- Após o envio, consultar o registro autorizado para recuperar o comprovante. Se a resposta do envio for inconclusiva e a consulta falhar, manter o formulário preenchido e oferecer “Verificar entrega” antes de liberar outro envio. Uma entrega existente prevalece sobre a tentativa local.
- Instrução de acesso usa a mesma regra do login: primeiro nome + DDMM. O segundo nome aparece apenas como exceção de colisão, sem prometer formato que o gerador não aplica.

## RN-76 — Meu Horário Escolar: isolamento por conta e salvamento verificável
- Cache local é por conta (`meu_horario_escolar_data_v1:<uid>`); o usuário anônimo usa a chave base. Conta autenticada nunca lê a grade de outra conta, mesmo existindo cache legado ou índice no dispositivo.
- A chave base não guarda mais grade de conta autenticada: registra apenas um índice sem aulas (conta, chave, data), para orientar a migração. Migrar rascunho legado é explícito — detectar, informar quantidade/data, aplicar só com confirmação e permitir descartar; nunca automático no carregamento.
- `salvarGrade` devolve `persistencia: {local, nuvem, estado}` com `estado` em `nuvem | local | pendente | falha`. Falha não é mais apresentada como sincronização; o payload continua no retorno para compatibilidade com a RN-24.
- `carregarGrade` informa `persistencia.origem` (`nuvem | local | padrao`). Conta sem documento na nuvem e sem cache próprio começa vazia; nenhuma grade de demonstração é apresentada como agenda real.
- `somenteReal` permanece estrito: lê apenas a nuvem, propaga erro e devolve `null` em modo anônimo, sem cache nem demonstração. Calendário e Diário mantêm esse caminho.
- Na interface, o cabeçalho distingue nuvem, somente dispositivo, salvando, pendente e falha; pendente e falha oferecem nova tentativa. Ao trocar de conta, a grade anterior deixa de ser editável enquanto a nova carrega.
- Nenhuma aula é apagada ou migrada em silêncio. Falha local preserva o rascunho em memória e permite repetir a gravação.

## RN-77 — Correção de atividades: orçamento de payload com imagem
- O limite do gateway de IA (`POST /api/maritaca`) é um orçamento declarado, não um teto único: até 4 MB de JSON por requisição, até 4 imagens por mensagem, até 1,6 MB por imagem e até 60.000 caracteres de texto. O limite anterior de 50 KB não pode ser restaurado: uma foto de questão já comprimida (~40 KB binários) vira ~64 KB em base64 e o excede antes do enunciado.
- Rejeição por orçamento informa o campo e o valor — total, imagem (índice, tamanho e limite), quantidade de imagens ou tamanho do texto. Mensagem genérica de “payload excede o limite” não é suficiente. A recusa ocorre antes de chamar o provedor: nenhum token é consumido e a entrega permanece reenviável.
- A imagem enviada para correção é uma cópia de trabalho: pode ser reduzida em dimensão/qualidade sem alterar a imagem armazenada na atividade. Imagem que já cabe no orçamento não é recodificada.
- Se a imagem não couber nem após redução, a correção continua sem ela e o resultado registra a omissão (`avisoCorrecao`, `imagensOmitidas`, `semImagem`). A tela exibe o aviso e pede revisão manual. Uma imagem não pode derrubar a correção inteira, nem a correção pode declarar ter lido imagem omitida.
- Resposta discursiva acima de 20.000 caracteres é truncada apenas no prompt, com marcação explícita (`respostaTruncada`); a resposta original da entrega permanece intacta.
- A degradação não publica nota automaticamente: correção, revisão, sincronização e publicação seguem o fluxo normal da RN-69.

## RN-78 — Alerta de similaridade acionável e comparável
- O alerta de similaridade precisa permitir a comparação que anuncia: abre painel com os grupos, nomes dos alunos, trecho da resposta de cada um, percentual de cada par e acesso à entrega para revisão. Um contador sem detalhe não atende.
- A comparação usa shingles de 3 palavras sobre texto normalizado (minúsculas, sem acentos e sem pontuação), portanto é sensível à ordem: duas respostas com o mesmo vocabulário em ordens diferentes não são tratadas como cópia. Respostas com menos de 20 caracteres continuam fora da análise.
- Similaridade é somente alerta: nenhuma nota, publicação ou penalidade é alterada automaticamente. `penalizados` permanece informativo e a revisão manual (`notaRevisada`) retira a entrega do alerta.
- O painel não substitui a decisão docente: informa a diferença entre cópia e coincidência de vocabulário e identifica o grupo por ordem decrescente de similaridade.
- Contagens na interface respeitam plural: “1 grupo”/“2 grupos” e “1 corrigida”/“2 corrigidas”.

## RN-79 — Analytics coerente e consultivo
- Leitura usa DiarioRepository autenticado; cache apenas `diario:<uid>:v2`, sem gravar/migrar dados. Troca de conta invalida requisições; falha, vazio, rascunho e nuvem são distintos.
- Contexto explícito: ano (incluindo legado), turmas ativas/arquivadas, turma por ID e bimestre/semestre/ano. Seleção removida não amplia escopo silenciosamente.
- Tela/PDF usam dataset único; zero, ausência e parcial são distintos. Taxa de atenção inclui recuperação + crítico; denominador é avaliado, contagem representa matrículas. Sem avaliados exibe indisponível.
- Aprovação usa mínimo configurado; cores bimestrais usam RN-18. Faixa analítica de atenção usa mínimo configurado, exceto valor legado 4,99, que conserva faixa histórica a partir de 4, sem modificar notas nem recuperação escolar.
- Semestre/ano reutilizam calcDesempenhoAnual (25/25/50 e recuperação), distinguindo em andamento. Médias brutas de escalas distintas não são consolidadas; comparações gráficas indicam percentual da escala. Critérios divergentes são informados.
- Radar/pendências têm busca, paginação e acesso ao Diário contextual. Sugestões não criam provas nem decidem situação escolar. Gráficos possuem alternativa textual.
- PDF inclui contexto/origem/atualização/critérios e todos os alunos, com paginação e nomes completos; ausência nunca vira zero. Exportação não homologa resultado.

## RN-80 — Preservação após revisão das implementações
- Salvamentos/repetições do Horário são vinculados ao UID de origem; resultado atrasado não altera estado de outra conta. Repetição de carregamento não salva grade vazia.
- Enquanto há conflito conhecido no Horário, toda edição normal (inclusive tema/turno) fica apenas no rascunho; só o reenvio explicitamente confirmado escreve na nuvem.
- Horário guarda pendência por conta até confirmação da nuvem; conflito conserva rascunho e oferece conferir nuvem ou reenviar explicitamente. Leitura somenteReal continua estrita. Backup legado separado sobrevive à gravação do índice até decisão explícita.
- Portal atualiza apenas seções sem falha, mantém versões anteriores com aviso e trata falha de tokens. Resultados atrasados de outra sessão não são aplicados.
- Avisos de correção sem imagem/truncada aparecem também em entregas legadas, inclusive após reabrir a correção.

## RN-81 — Atividades de recuperação semestral (correções da segunda revisão aplicadas; publicação retida)
- Decisão do usuário em 27/10/2026: a recuperação pode conter uma ou várias atividades; a nota total é de 0 a 10. As notas são somadas, sem média automática ou multiplicação pela quantidade de atividades. Exemplo: atividades valendo 4 e 6, com notas 3 e 5, resultam em recuperação 8.
- Cada conjunto identifica professor, turma por ID, ano letivo (incluindo legado explícito), semestre 1 ou 2 e alunos destinatários por ID. Os destinatários são escolhidos pelo professor; nomes e ordem alfabética não definem vínculo. Cada aluno tem um único conjunto vigente por turma/ano/semestre; histórico não é apagado.
- A distribuição de pontos deve totalizar 10 para finalizar o conjunto. Rascunho pode estar incompleto; valores inválidos ou soma acima de 10 são recusados, sem truncar ou normalizar silenciosamente. Todos os destinatários recebem a distribuição completa; adaptações individuais podem usar conjuntos distintos, mantendo o total 10 para cada aluno.
- Reutilizar criação regular/adaptada, entrega e correção manual/IA. A finalidade recuperação e o semestre são explícitos e distintos do bimestre e do tipo DUA. Atividade legada sem finalidade permanece regular. Não criar bimestres 5/6 nem lançar recuperação como atividade bimestral.
- Nota revisada prevalece sobre nota final. Para concluir a recuperação do aluno, todas as atividades do seu conjunto precisam de entrega corrigida/revisada e nota válida entre zero e o máximo da respectiva atividade. Ausência, entrega pendente e erro não equivalem a zero. O zero explicitamente corrigido é válido. Mudanças de composição, escala, destinatários e contexto ficam bloqueadas após a primeira entrega; a entrega marca `congelado` no conjunto na mesma transação e a edição lê esse documento na própria transação. Novas versões preservam histórico e exigem nova conferência.
- Corrigir, lançar no Diário e publicar no Portal são ações distintas. A prévia de lançamento mostra conjunto, turma, ano, semestre, aluno, parcelas, total, nota de recuperação atual e efeito no resultado semestral. O professor confirma o lançamento apenas do recorte selecionado.
- O lançamento altera somente `turma.recuperacao[alunoId].rec1` (semestre 1) ou `rec2` (semestre 2), preservando notas bimestrais, outro semestre, outras turmas e alunos. Usar a persistência canônica versionada, com detecção de conflito e proteção contra respostas de conta/contexto anteriores. Repetição do mesmo lançamento é idempotente. Nota existente diferente exige decisão explícita de substituição; nunca sobrescrever em silêncio.
- A fórmula compartilhada de recuperação permanece: com ambos os bimestres preenchidos, a recuperação substitui a menor nota somente se melhorar o resultado; pesos 2/3 e aprovação 25/25/50 continuam iguais. Não somar a recuperação diretamente ao total semestral/anual.
- Sincronização regular, inclusive “todas as notas”, exclui recuperação. Recuperação tem ação própria com prévia e contexto explícito. Metadados de origem/histórico ficam fora do objeto numérico `recuperacao[alunoId]`, preservando compatibilidade com backups e publicações legados.
- Portal mostra somente atividades destinadas ao aluno autorizado, semestre, prazo, escala, estado e feedback das correções. Devolutiva também fica disponível no relatório individual, com autoria/método/data quando existentes. Totais de recuperação/resultados do boletim continuam sendo snapshots publicados, sem confundir uma correção recém-feita com nova publicação.
- Revalidar autorização e vínculo no servidor para leitura/entrega e não confiar em professor, destinatário, ano, finalidade ou semestre enviados pelo cliente. Não expor gabarito, rubrica interna, dados de colegas ou necessidades médicas. Arquivamento preserva histórico e feedback conforme contratos existentes.
- Implementação (27/10/2026): conjunto privado em `professores/{uid}/conjuntos_recuperacao/{conjuntoId}`; atividade de recuperação sem `bimestre`, com `finalidade`, `conjuntoRecuperacaoId`, `semestre`, `anoLetivo` e `destinatariosIds`. Entrega deriva esses campos no servidor e recusa bimestre.
- A exclusão da recuperação é explícita em `atividadesSincronizaveis`, aplicada tanto no recorte por bimestre/turma quanto na sincronização global. `atividadeNoEscopo` não foi alterado.
- Lançamento usa `RecuperacaoRepository` transacional: revalida revisão do Diário, conjunto, versão, composição e entregas; prévia desatualizada gera `RECUPERACAO_PREVIA_OBSOLETA` e Diário divergente gera `DIARIO_CONFLITO`.
- Idempotência por `chaveLancamentoRecuperacao({conjuntoId, versao, alunoId, semestre, totalCentesimos})`. Proveniência fica em `turmas[].recuperacaoLancamentos[alunoId].rec1|rec2`, nunca dentro dos números de `recuperacao`.
- Limitação declarada: fórmula existente, sincronização e backup foram cobertos por testes novos; homologação visual 390/1440 px, leitor de tela, exportação real de PDF e publicação no Portal continuam pendentes de conferência.

### Correções de 27/10/2026 após revisão independente
- O ano letivo do conjunto é derivado da turma (`anoLetivoDaTurma`) e a tela não aceita ano digitado; turma sem ano exige `legado` explícito, nunca o ano do relógio. Conjunto de ano diferente da turma é recusado na prévia, na sessão e no lançamento.
- A prévia carrega snapshot integral por aluno (parcelas, status, nota revisada/final, pendências, composição canônica e destinatários). O repositório recusa gravar quando qualquer um desses elementos mudou, com `RECUPERACAO_PREVIA_OBSOLETA`.
- Conjuntos são criados, editados e cancelados em transação com locks determinísticos por turma/ano/semestre/aluno, versão incremental e conferência de versão na edição. Conjuntos legados sem lock são verificados antes da transação (risco residual declarado).
- Composição, escala, destinatários e contexto ficam congelados depois da primeira entrega; novas versões preservam histórico e exigem nova conferência.
- Histórico de lançamentos é cumulativo (`recuperacaoLancamentos[alunoId].rec1|rec2.historico`); repetição idêntica é ignorada sem apagar histórico, e nota manual divergente só é substituída com confirmação explícita.
- A versão adaptada pode ser publicada diretamente como parcela de um conjunto de recuperação, com conjunto, semestre, ano, pontos e destinatário derivados do contexto; a distribuição das questões soma exatamente os pontos da parcela.
- Portal, devolutivas e PDF usam `rotuloPeriodo`, exibindo semestre para recuperação e bimestre para atividade regular, sem “undefinedº bimestre”.
- Pendências: concorrência real em sessão autenticada, Analytics, PDF real, homologação visual/teclado/leitor de tela e publicação funcional no Portal.

### Correções de 28/10/2026 após segunda revisão independente
- A criação/edição de parcela de recuperação saiu do lote e usa `runTransaction`: lê o conjunto, a versão esperada, a composição persistida e as atividades irmãs dentro da transação, valida o orçamento de 10 pontos e grava atividade + tokens + composição + versão no mesmo commit. Duas parcelas concorrentes não consomem o mesmo orçamento.
- A versão persistida do conjunto é a autoridade; uma edição concorrente da escala força releitura e recusa com `RECUPERACAO_CONJUNTO_OBSOLETO` em vez de sobrescrever. O caminho regular de atividade continua em lote, separado da recuperação.
- O congelamento é compartilhado com a entrega: a rota grava `congelado: true`, `congeladoEm` e `congeladoPorAtividadeId` no conjunto na mesma transação da entrega. A criação/edição lê o mesmo documento na transação, então as duas ordens concorrentes são serializadas pelo Firestore: entrega primeiro bloqueia a edição; edição primeiro é preservada e a entrega seguinte congela a composição.
- Entregas legadas sem o marcador são consultadas antes da transação por `conjuntoRecuperacaoId` (com `professorId`) e, como fallback, por `activityId`. O risco residual fica restrito a entregas gravadas por versões anteriores durante a janela de implantação; não há nova escrita sem marcador.
- `atualizarConjuntoRecuperacao` recusa mudança de destinatários ou de contexto depois de qualquer entrega, com código `RECUPERACAO_CONGELADA`. Antes das entregas, contexto só pode mudar enquanto o conjunto não tem atividades; a mudança move as reservas para o contexto novo e só apaga chaves antigas que ainda pertencem ao próprio conjunto.
- Remoção de destinatário e cancelamento leem cada reserva antes de escrever e só apagam locks com o mesmo `conjuntoId`; cancelamento repetido é idempotente e não derruba a reserva de um conjunto novo. Nenhum lock fica preso ao contexto antigo.
- Atividades adaptadas continuam podendo usar um subconjunto de destinatários do conjunto (um aluno), sem alterar o orçamento total da recuperação.
- Evidência de 28/10/2026: **1002 testes em 215 arquivos** aprovados; lint dos arquivos alterados com exit 0; build de produção exit 0 com `NODE_USE_SYSTEM_CA=1`. Publicação funcional continua retida até nova revisão independente e homologações pendentes.

### Correções de 28/10/2026 após terceira revisão independente
- Montagem e liberação discente são estados distintos. Conjunto novo sempre persiste `escalas` (mesmo vazio); a ausência do campo marca explicitamente o legado anterior ao controle de montagem.
- Enquanto a soma das parcelas não fecha exatamente 10 pontos, a criação/edição grava a atividade como `rascunho`, mantém o conjunto em `rascunho` e não publica nada no Portal. A transação que fecha os 10 grava `estado: 'pronto'`, `liberado: true`, `liberadoEm` e ativa todas as parcelas não arquivadas do conjunto no mesmo commit. Uma edição que volte a deixar a soma incompleta antes de qualquer entrega reabre a montagem e rebaixa as irmãs.
- O caminho confiável de entrega revalida o contrato do conjunto: cancelado ou incompleto recebe 409 sem gravar entrega e sem congelar; atividade fora da composição liberada recebe 403. O Portal, a leitura direta da atividade e o boletim usam o mesmo contrato; entrega legada de conjunto incompleto continua acessível como histórico, mas não autoriza resposta nova.
- Legado sem `escalas` mantém o comportamento anterior no servidor e nos testes existentes; conjunto legado nunca é migrado silenciosamente. `liberado: true` explícito vence o cálculo de soma, exceto para conjunto cancelado.
- A tela mostra “Montagem: 4,00 de 10 pontos” e o saldo restante, sem anunciar disponibilidade antes da liberação. Ao salvar a última parcela, informa o fechamento dos 10 e a liberação; enquanto incompleto, informa que nenhuma parcela aparece no Portal. O conjunto pode ser cancelado com confirmação explícita, preservando entregas e notas existentes.
- Evidência de 28/10/2026 (terceira revisão): **1018 testes em 219 arquivos** aprovados; lint do escopo de produção sem erros; build de produção exit 0 com `NODE_USE_SYSTEM_CA=1`. Publicação funcional continua retida até nova revisão independente e homologações pendentes.

### Correções de homologação visual/PDF da RN-81 (28/10/2026)

1. **H81-01 — Boletim coerente com o Portal:** cada bimestre usa `faixaNotaBimestral(nota, config)` com a configuração do respectivo bimestre. Abaixo de `mediaAprovacao` é vermelho; de `mediaAprovacao` até `< 8` é azul; `>= 8` é verde. Rótulos iguais aos do Portal (`Abaixo da média`, `Na média`, `Excelente`). Ausência (`null`/`undefined`/vazio) é “Em aberto” e não vira zero nem “Abaixo da média”. Zero real é classificado normalmente. O corte fixo 6 é removido. Metas 25/25/50, fórmulas e recuperação não mudam.
2. **H81-02 — Ficha sem sobreposição:** nomes longos de aluno, turma, disciplina e professor usam `splitTextToSize` e altura dinâmica. Cada bloco é medido com a mesma fonte, estilo e tamanho usados na impressão (estudante em bold 9,5; demais em normal 8,5), e não com a fonte padrão do jsPDF. O conteúdo seguinte começa depois do bloco de identificação, sem truncamento nem sobreposição, e a paginação subsequente permanece válida em todas as páginas.
3. **H81-03 — Frequência sem base:** sem aulas registradas, a ficha e o PDF mostram “sem registros/indisponível” e não exibem 100% nem “Frequência regular”. Com registros reais, os cálculos e status existentes são preservados, inclusive zero real de presença (0%, crítico) e 100% regular.
4. **H81-04 — Prazo serializado:** o cartão do professor e o Portal usam o mesmo interpretador (`interpretarDataEntrega`) e o mesmo formatador. Aceitam ISO, Timestamp do Firestore (`toDate`, `seconds`, `_seconds`), epoch e `Date`. Ausente ou inválido mostra “data não informada” e nunca inventa a data atual. O prazo exibido não altera persistência nem sincronização.
5. **H81-05 — Ações do topo em 390/1440 px:** a barra reorganiza as ações com quebra de linha e sem rolagem horizontal que esconda controles. Todas as ações permanecem visíveis, legíveis e operacionais, com rótulo acessível e ordem de foco preservada. O logout da barra lateral não integra esta correção.
6. **REV-H81-01/02 — Revisão independente (29/10/2026):** a emissão do boletim e da ficha mantém 4 mm de folga acima da faixa rosa, calculada a partir da última linha de texto; a tabela de notas e as seções seguintes deslocam conforme a altura do cabeçalho. O cabeçalho do boletim (aluno/turma) e o professor da ficha também são medidos com a fonte/estilo/tamanho efetivamente usados na impressão. Nenhuma linha ultrapassa a margem; a emissão não é ocultada nem truncada.

## RN-82 — Reaproveitar atividade de recuperação em outra turma

- Ação “Copiar para outra turma” por atividade de recuperação regular, inclusive com imagens. Cópia individual, não compartilhamento do documento nem duplicação automática do conjunto inteiro. Não inclui conversão de atividade adaptada personalizada nesta primeira entrega; informar a limitação se esse formato não puder ser editado com segurança no formulário regular.
- Origem pertence ao professor autenticado. Destino é conjunto próprio, não cancelado/congelado, em outra turma vigente do professor, com semestre e ano derivados do destino. Seleção explícita do conjunto e destinatários; nunca associar alunos por nome/posição ou herdar destinatários da origem. Pode abrir o fluxo existente de Novo conjunto, cuja criação é explícita e independente; cancelar cópia não exclui esse conjunto.
- Abrir cópia não grava atividade nem altera origem. Exibir nova atividade com título, questões, alternativas/gabarito, rubricas, textos de apoio e imagens compatíveis; usar projeção por campos permitidos, incluindo estruturas aninhadas. Excluir IDs de atividade/entrega, tokens, aluno/turma/período antigos, notas, respostas discentes, feedback, estatísticas, histórico, publicação, datas e estado operacional da origem. IDs locais de questões/alternativas podem ser preservados dentro do novo documento para manter gabarito consistente.
- Novo ID estável da atividade por tentativa; estado de criação separado de edição (`initialData` atual significa edição). Prazo deve ser escolhido/confirmado novamente; não herdar prazo antigo. Professor pode revisar conteúdo/pontos antes de salvar; soma das questões deve corresponder à parcela e caber no saldo do destino.
- Origem com entregas pode fornecer conteúdo sem ser descongelada/editada. Destino é revalidado no salvamento pela gravação transacional existente: conta, contexto, versão, destinatários, orçamento, congelamento e reservas. Não contornar montagem/liberação RN-81: abaixo de 10 fica rascunho; exatamente 10 segue liberação existente, explicitada na confirmação. Não acrescentar botão paralelo de publicação.
- Tokens novos somente para destinatários selecionados válidos no destino; nenhum token/link da origem reutilizado. Repetição após falha não duplica parcela nem soma pontos novamente; resultado atrasado após troca de conta/contexto não atualiza a tela nova. Origem permanece integralmente preservada, inclusive após falha/retry.
- Figuras compatíveis preservam o conteúdo visual e exigem conferência docente no novo público. Não transportar identificação de aluno originário em metadados; referência privada de imagem inacessível não pode ser anunciada como cópia válida. Não gerar nova imagem, mudar provedor/armazenamento ou habilitar Blaze.
- Nenhuma escrita no Diário, notas publicadas ou entregas ao copiar. Fórmula 25/25/50, sincronização, regular e adaptada preexistentes preservadas. Imagens/textos que identifiquem estudante devem ser revisados pelo professor; não alegar anonimização automática de pixels/texto.

## RN-83 — Encerramento de sessão na página de Atividades

- O botão **Sair** da barra lateral de Atividades encerra a sessão pelo `logout` do contexto de autenticação (`useAuth`), nunca apenas navegando para o Hub. A página não limpa tokens, `localStorage` ou `sessionStorage` por conta própria; essa responsabilidade permanece no contexto.
- Antes de encerrar, a página executa a mesma proteção de troca de contexto já usada nas demais ações (`confirmarTrocaContexto`), integrando também o estado canônico da fila do Diário (`persistencia.estado`). Se houver formulário em salvamento/edição, nota inválida ou rascunho canônico em `pendente`, `falha` ou `conflito` e o professor recusar o descarte, o `logout` não é chamado, a sessão continua ativa e o rascunho permanece na tela. Quando `persistencia.estado` estiver em `salvando`, a saída aguarda `persistencia.aguardarSalvamento()` concluir com segurança e revalida o contexto antes de chamar `logout` (protegendo qualquer rascunho/edição surgido durante a espera, sem janela desprotegida e sem duplicar chamadas em cliques repetidos); se o salvamento falhar, o `logout` não é executado, a sessão permanece ativa e o erro acessível distingue a falha de salvamento da falha de encerramento de sessão.
- O redirecionamento para `/` só ocorre depois que o `logout` do contexto conclui com sucesso. Enquanto a promessa está pendente, a página não pode redirecionar nem alegar que a sessão terminou.
- Se o `logout` falhar, a página mantém o professor informado com uma mensagem de erro acessível (`role="alert"`), oferece **Tentar novamente** e uma saída explícita para o Hub. Não redirecionar silenciosamente, não exibir estado de sucesso e não repetir a limpeza de credenciais na página.
- Esta correção não altera notas, fórmulas, pesos, critérios salvos, persistência, autorização, destinatários, sincronização ou o comportamento do `logout` do contexto. Vale para a barra lateral de Atividades; o logout do Hub permanece com o comportamento existente.

Complemento RN-83 (04/11/2026): a confirmação de descarte vale somente para a versão de edição observada. Após aguardar a fila, comparar também controles filhos e conteúdo editável dos formulários marcados, incluindo checked e opções selecionadas; alteração exige nova decisão. Rascunho inalterado não deve gerar pergunta duplicada. A captura permanece apenas em memória durante a operação, sem logs, storage ou alteração da fila.

## RN-84 — Revisão ao Vivo (especificação; implementação pendente)

Contrato: `REVISAO_AO_VIVO_SPEC.md`. Aulão com conteúdo preparatório, questões temporizadas, respondentes/contagens A–E na projeção e feedback de todas as alternativas após encerramento. Incluir ENEM regular, PPL e reaplicações no acervo inicial, com fonte e deduplicação. Sessão e vínculo vigente autorizam aluno; código de sala não substitui identidade. Prazo e resposta única/idempotente validados no servidor; não enviar gabarito antecipado. Reconexão preserva respostas confirmadas; falha não significa sucesso. Não alterar notas/Diário nem habilitar cobrança. Completude do acervo e capacidade simultânea exigem validação documentada. RV-01..11 detalham os testes; transporte e pontuação têm decisão anterior ao respectivo código.
## Política transversal — Gemini gratuito primeiro (26/11/2026)

Expansões do Estúdio priorizam Gemini Developer API em projeto Free, BYOK docente e processamento local. Não ativar cobrança/serviço premium, não usar chave central nem fazer fallback pago. Cotas reais variam por projeto; 429 interrompe a ação sem repetição automática. A API key não certifica faturamento: informar necessidade de projeto Free. Modelos/ferramentas só entram no catálogo após verificação oficial; não rotular AI Studio gratuito como garantia de API gratuita. Material enviado não pode conter dados pessoais de alunos. Preservar provedores/fluxos existentes; política específica do Estúdio em `PRESENTATION_STUDIO_SPEC.md`.

## RN-AU — Assistência de IA e isolamento ativo de BYOK (26/11/2026)
- Para os consumidores ativos, substitui a chave global de RN-28: segredo fica somente na sessão da aba, sob identidade Firebase/Django com namespaces separados; troca/logout remove segredo anterior. Configuração antiga global/remota não é atribuída automaticamente a uma conta. Reconexão explícita necessária. O repositório legado permanece apenas por compatibilidade histórica, sem leitura pelos consumidores ativos.
- Novas conexões não sincronizam segredo ao Firestore. Segredos históricos já gravados exigem limpeza separada, autorizada e rastreável; esta implementação não apaga dados remotos.
- Piloto em plano regular de conteúdo: somente objetivo, orientação de etapa e avaliação; resultado é sugestão com aceite individual, nunca gravação/publicação. Proteger edição concorrente, vínculo anual e escopo de conta.
- O endpoint novo fica indisponível para chamadas reais enquanto IA-03 não for resolvido. Não habilitar via configuração sem revisão explícita. Nenhuma alteração nos fluxos legados implica certificação geral de conformidade.

### Complemento planejado RN-63 — B3.2b (28/11/2026)

Para a migração de `ImportarSimuladoModal`, o contrato `IA_IMPORTACAO_IDENTIFICAVEL_B3_2_SPEC.md` substitui a leitura externa BYOK por extração local revisável. Aplicação depende de mapeamento explícito e confirmação; regras de nome completo, escala, zero/ausência, campos já preenchidos e lote único permanecem. Complemento ainda não implementado; não certifica o fluxo legado como local nem autoriza gate/publicação.


## Jogos avaliativos: acesso, prazo e preservação — 30/11/2026
- Código/link não autoriza acesso: exigir sessão e matrícula/vínculo atuais, professor, turma e roster.
- Remoto tem prazo absoluto, rodada pessoal e uma tentativa por aplicação. Responder/avançar revalida autoridade dentro da transação. Avanço é idempotente, exige resposta completa e não publica nota automaticamente.
- Mutações compartilhadas não conduzem a atividade remota; somente encerrar a aplicação global permanece docente.
- Reinício cria código e registros novos, congela conteúdo da origem, zera presença/progresso e não herda coluna de nota. Origem encerra/arquiva atomicamente; nova requisição não pode reiniciar novamente a mesma origem. Histórico de notas, versões e respostas permanece intacto.
- Arquivamento impede novas respostas, oculta sala ativa e preserva participação parcial/concluída no portal. Publicação e sincronização permanecem explícitas pelo fluxo avaliativo existente.

Complemento da revisão independente (30/11/2026): gestão bloqueia respostas abertas pendentes antes de arquivar/reiniciar; Natação remota mostra percurso de participação por etapas, sem antecipar acertos a partir de pontos privados. Três novas reproduções Red/Green aprovadas; avaliação acadêmica por acertos permanece intacta.

## Observabilidade administrativa de consumo — 30/11/2026
- Somente administrador proprietário consulta consumo do projeto; token Firebase verificado no servidor com revogação. Professores, alunos, perfil mutável ou sessão Django não concedem acesso.
- Monitoring Google é referência operacional compartilhada, com atraso; estimativas internas não equivalem à fatura, saldo exato ou atribuição retrospectiva. IA não compartilha a cota Firestore.
- Falhas de coleta não interrompem notas, atividades ou jogos. Telemetria contém módulo fixo, números, identificador aleatório de evento e horário. A extensão por usuário expressamente autorizada permite identidade técnica mínima (UID/ator opaco, tipo, origem e responsável validado), restrita à administração, conforme `CONSUMO_POR_USUARIO_SPEC.md`. Proibidos caminhos, nomes, e-mails, loginKey, dados de nascimento, textos, imagens, prompts, tokens ou chaves.
- Quota diária usa America/Los_Angeles com DST. Consultas ao painel usam Monitoring/Logging, sem acrescentar leitura Firestore para contabilizar o banco. Erros não viram consumo zero.

## Invariantes do Lote B — 01/12/2026
Projeções de leitura são derivadas, privadas por papel e atualizadas atomicamente com dados canônicos. Não substituir autorização atual por projeção ou cache; não antecipar pontos, gabarito, faces ocultas ou recibos de colegas. `revision` de controle não muda só por responder; `versaoLeitura` separada é monotônica. Repetição de requestId sem escrita não muda projeções/pontos. Falha de orçamento/coerência aborta toda a transação. Redução de leituras não garante franquia gratuita nem recupera quota consumida.

## Nota calculada de formulários — 03/12/2026
Adendo autorizado: `FORMULARIOS_NOTA_CALCULADA_SPEC.md`. Nota configurável apenas no acompanhamento docente, sem lançamento automático no Diário. PUT `/api/formularios/aplicacoes/[id]/calculo-nota`; configuração em `aplicacoesFormularios/{id}.calculoNota`, histórico em `operacoes/{requestId}`. Testes novos de domínio, HTTP/serviço/store e UI conforme adendo.

## Tabela de notas — 04/12/2026
Adendo autorizado `FORMULARIOS_TABELA_NOTAS_SPEC.md`: GET privado paginado de notas resumidas e tabela no acompanhamento, sem Diário.

## Envio opcional de formulários ao Diário — 04/12/2026

`FORMULARIOS_ENVIO_DIARIO_SPEC.md` autoriza somente envio manual com prévia e confirmação do professor. Preservar turma/ano, matrícula atual, escalas do destino, zero existente e edições posteriores; confirmação idempotente e atômica. Receber respostas ou mudar cálculo não lança notas. Lançar no Diário não publica boletim no Portal (RN-68). Planos e recibos são privados e não contêm respostas reflexivas, nomes ou dados clínicos.

## Publicação incremental no Portal — 04/12/2026
Comparação acadêmica canônica por aluno/período; idêntico0writes, alteração individual atômica com acesso, isolamento por UID/IDs e matrícula atual. Origem mudou após conferência: conflito, sem publicar estado antigo ou substituir conferência silenciosamente. Publicação continua explícita e independente de salvar/enviar ao Diário. Contrato detalhado `PORTAL_PUBLICACAO_INCREMENTAL_SPEC.md`.

## Exclusão e duplicatas de formulários — 04/12/2026
Adendo autorizado `FORMULARIOS_BLOQUEIOS_PUBLICACAO_SPEC.md`: duplicatas verificadas canonicamente em transação; exclusão bloqueada por respostas ou rascunhos, sem apagar entregas; replay de aplicação excluída409. Proprietário validado antes das consultas privadas. Override de duplicata permanece explícito.

## Conexão IA entre abas e domínio público — 2026-12-07
Adendo `DOMINIO_IA_ABAS_SPEC.md`: amplia AU-07 para recuperar BYOK de outra aba autenticada da mesma conta/origem, mantendo segredo somente em sessão e transferência cifrada efêmera. Revogação compartilhada sem segredo em armazenamento persistente. Links públicos usam rotinadocente.com.br; formulários internos preservam rotas relativas.

## Cofre BYOK opcional — 2026-12-08
Contrato autorizado COFRE_IA_SPEC.md amplia RN-AU/AU-07 e DOMINIO_IA_ABAS_SPEC.md: permitir persistência somente de envelope criptografado privado por conta com consentimento explícito. Chave mestra separada e exclusiva do servidor; chave do professor nunca volta ao navegador no modo cofre. Temporário preservado; logout encerra acesso, esquecer exclui versão selecionada. Sem fallback central nem importação de legado.

## Notas parciais em jogos remotos — 08/12/2026
Adendo autorizado: `JOGOS_REMOTOS_NOTAS_PARCIAIS_SPEC.md`. Revisão e envio explícito ao Diário de concluídos com prévia e confirmação, mantendo aplicação aberta, prazo e pendentes intactos. Testes novos de elegibilidade, concorrência, isolamento, reenvio e UI; preservar testes existentes.

## Envio incremental ao Diário — 08/12/2026
Adendo autorizado `ENVIO_DIARIO_INCREMENTAL_SPEC.md`: jogos e formulários distinguem já enviados/sem alteração de mudanças, evitam regravações e confirmam somente submissões elegíveis. Preservar zero, edição manual, snapshots, histórico, contexto e testes existentes; validar write-count com dados sintéticos.

## Reabertura de formulários para pendentes — 12/12/2026
Exceção individual de prazo autorizada em `FORMULARIOS_REABERTURA_PENDENTES_SPEC.md`. Somente destinatários originais pendentes e elegíveis podem continuar; já enviados são imutáveis. Encerrar invalida exceções anteriores. Reabertura não recria formulário, não apaga rascunhos e não altera/lança/publica notas.

## Planejamento anual pesquisado — 28/12/2026
`PESQUISA_CURRICULAR_COM_FONTES_SPEC.md`: a pesquisa curricular usa somente Google Search Grounding via Gemini 3/4 depois de aviso de custo e ação explícita. Bibliografia só aceita citações reais retornadas pela API; não presumir autoria/ano nem completar referências pela memória da IA. Todo conteúdo da proposta pesquisada deve citar ao menos uma fonte selecionada existente. Pesquisa, geração e revisão só criam rascunho; salvar o plano continua ação explícita. Citação ausente/inválida resulta em erro, sem fallback ou troca silenciosa de provedor/modelo.

## Acervo curricular local — 28/12/2026
`ACERVO_CURRICULAR_GRATUITO_SPEC.md` substitui a pesquisa paga na interface e desativa seu gateway em produção. Fontes e conteúdo da proposta derivam do catálogo do servidor, nunca de URLs enviadas pelo cliente ou da memória da IA. Catálogo explicita cobertura, etapa, versão/data e limites; não alegar cobertura científica/local ou revisão automática. Sem chave para consultar, sem gravações ou busca paga.
