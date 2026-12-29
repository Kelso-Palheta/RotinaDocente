# 🧪 Especificação de Testes (TESTS_SPEC) — SimuladoApp.Edu

Mapeamento formal dos testes obrigatórios por regra de negócio.

---

## 1. Testes Unitários (`tests/unit/`)

### Módulo: Diário & Cálculos (`tests/unit/calculos.test.js`)
- [x] **UT-01 (RN-01):** Validar cálculo de média com pesos padrão (Simulado 5.0 + Atividades 5.0).
- [x] **UT-02 (RN-01):** Validar cálculo de média com pesos customizados (Simulado 3.0 + Atividades 7.0).
- [x] **UT-03 (RN-02):** Validar arredondamento exato com 2 casas decimais (`round2(6.6666)` $\rightarrow$ `6.67`).
- [x] **UT-04 (RN-03):** Validar categorização de status (`good`, `warn`, `bad`) conforme limites configurados.
- [x] **UT-05 (RN-04):** Validar detecção de extrapolação de soma máxima de atividades.

### Módulo: Redação ENEM (`tests/unit/enem_score.test.js`)
- [x] **UT-06 (RN-05):** Validar que toda pontuação de competência é múltiplo de 40 no intervalo [0, 200].
- [x] **UT-07 (RN-05):** Validar cálculo de nota total como somatório estrito de C1..C5 (0 a 1000).

### Módulo: Horário Escolar (`tests/unit/horario_escolar.test.js`)
- [x] **UT-08 (RN-23):** Validar bloqueio de alocação de aula em slot classificado como intervalo (`isBreak: true`).
- [x] **UT-09 (RN-23):** Validar composição e parsing da chave canônica `${dayId}_${slotId}` e integridade dos turnos (`manha`, `tarde`, `noite`, `integral`).
- [x] **UT-10 (RN-24):** Validar persistência híbrida: chave local `meu_horario_escolar_data_v1` e fallback quando Firestore offline/não-autenticado.
- [x] **UT-11 (RN-25):** Validar exportação e importação de JSON com validação de esquema estrutural e sanitização.
- [x] **UT-12 (RN-26):** Validar dicionários i18n (pt-BR e es-Latam) garantindo paridade total de 100% das chaves e fallback para pt-BR.

### Módulo: BYOK & Provedores de IA (`tests/unit/ai_config.test.js`)
- [x] **UT-13 (RN-27):** Validar entidade `AIConfig`, provedores suportados (`gemini`, `openai`, `anthropic`, `maritaca`, `openrouter`) e modelos padrão.
- [x] **UT-14 (RN-28):** Validar persistência híbrida da configuração de IA em `localStorage` e sincronização assíncrona Firestore.
- [x] **UT-15 (RN-29):** Validar bloqueio absoluto de chamadas de IA desprovidas de chave pessoal (rejeição sem fallback da plataforma).
- [x] **UT-16 (RN-30):** Validar mascaramento de chaves na interface (`sk-...ABCD`) e sanitização de payloads.

### Módulo: Atividades Adaptadas & Inclusão (`tests/unit/atividades_adaptadas.test.js`)
- [x] **UT-17 (RN-31 & RN-33):** Validar entidade `AlunoInclusivo` (perfil PEI), obrigatoriedade de ao menos 1 necessidade, validação de níveis de suporte (1..3) e sanitização.
- [x] **UT-18 (RN-32):** Validar motor de harmonização de necessidades múltiplas (detecção de sinergias e regras de não-conflito em comorbidades como TEA + DI, Baixa Visão + Motora, Cegueira + Multimodal).
- [x] **UT-19 (RN-33):** Validar persistência híbrida de alunos PEI (`AlunoAdaptadoRepository`) com fallback local e sincronização segura com Firestore.
- [x] **UT-20 (RN-35 & RN-36):** Validar gerador de prompt especializado DUA, checando a inclusão obrigatória do Guia de Mediação Pedagógica e parâmetros de diagramação acessível.
- [x] **UT-21 (RN-37):** Validar configuração de múltiplas questões no `AdaptacaoPromptBuilder` (montagem de prova/lista completa com 1 a 10 questões, ou todas as questões da prova original).
- [x] **UT-22 (RN-38):** Validar persistência híbrida e filtragem por deficiência no `AtividadeAdaptadaRepository` (salvar, listar por deficiência, reaproveitar e clonar para novo estudante).
- [x] **UT-23 (RN-39):** Validar construtor de prompts de imagens pedagógicas acessíveis e sanitizador de base64.
- [x] **UT-24 (RN-41):** Validar parser e normalizador de planilha em lote de estudantes PEI (Excel, CSV e texto) mapeando nomes, turmas e múltiplas deficiências.
- [x] **UT-25 (RN-42):** Validar entidade `QuestaoAdaptada` (validação de enunciado, tipo suportado, integridade de alternativas e método toJSON).
- [x] **UT-26 (RN-42):** Validar entidade `ProvaAdaptada` (composição, reordenação de questões, vinculação a estudante PEI e validações).
- [x] **UT-27 (RN-42):** Validar `QuestaoAdaptadaRepository` (persistência híbrida Firestore/localStorage, inserção individual e em lote, filtragem por deficiência/disciplina).
- [x] **UT-28 (RN-42):** Validar `ProvaAdaptadaRepository` (persistência híbrida de provas montadas, busca por id, listagem e remoção).

### Módulo: Catálogo Ampliado & Necessidades no Diário (`tests/unit/diario_necessidades.test.js`)
- [x] **UT-29 (RN-32):** Validar o catálogo ampliado com 15 categorias oficiais (10 base + `epilepsia`, `ansiedade`, `toc`, `conduta`, `outras_condicoes`), cada uma com `id`, `nome`, `descricao` e `diretrizesDUA` não vazias, e `CATEGORIAS_MAP` indexando todas.
- [x] **UT-30 (RN-41):** Validar os sinônimos corrigidos do normalizador: `F71 Retardo Moderado` → `di`, `TDH` → `tdah`, `dificuldade com cálculo` → `discalculia`, `Epilepsia/G40/Pré-Epilepsia` → `epilepsia`, `Fobia Social/F41.2/ansiedade` → `ansiedade`, `Obsessivo Compulsivo/F42` → `toc`, `Opositor Desafiador/Hipercinético de conduta/F91` → `conduta`, `Hidrocefalia/Síndromes Edwards e Patau/Q90` → `outras_condicoes`, sem falso-positivo em textos genéricos ("Outra condição não listada" → `[]`).
- [x] **UT-31 (RN-41 & RN-43):** Validar a cobertura integral da Lista de Estudantes PCD 2026 (13 alunos): todo aluno deve mapear ao menos 1 categoria e as condições essenciais (autismo, DI, dislexia, epilepsia, ansiedade, TOC/TOD) devem ser reconhecidas.
- [x] **UT-32 (RN-43):** Validar a entidade `AlunoDiario` do Diário: sanitização de `necessidades` contra `CATEGORIAS_MAP` (descarte de IDs inválidos, remoção de duplicatas, omissão de array vazio), criação de aluno com necessidades e atualização via merge preservando os demais campos.

### Módulo: Extração Robusta de JSON da IA (`tests/unit/extrair_json_ia.test.js`)
- [x] **UT-33 (RN-44):** Validar `extrairJsonIA`: JSON limpo, remoção de fences markdown, prosa antes/depois do JSON, reparo de aspas escapadas nos valores (reprodução do bug `Unexpected token '\'`), JSON totalmente escapado, JSON double-stringified (string contendo JSON), preservação de `\"` legítimo em JSON válido e erro claro `IA não retornou JSON válido` quando não há JSON/resposta vazia; além do fluxo `gerarQuestoesComIA` com fetch mockado retornando JSON escapado e do fluxo `importarViaIA` com resposta escapada.

### Módulo: Login do Portal do Aluno (`tests/unit/login_aluno.test.js`)
- [x] **UT-34 (RN-45):** Validar `gerarLoginAluno` no formato canônico **1º nome + DDMM** (preposições descartadas, acentos removidos, nome único) e `gerarLoginDoisNomes` no formato de exceção **1º + 2º nome + DDMM** (incluindo preposições no meio: `Pedro Vitor Dos Santos Lima` → `pedrovitor1111`), além de `gerarLoginKey` SHA-256 estável.
- [x] **UT-35 (RN-45):** Validar `resolverLoginsAlunos`: turma sem colisão mantém 1º nome; homônimos na mesma turma (mesmo 1º nome + mesmo DDMM) recebem **todos** o formato de 2 nomes; 1º nome igual com DDMM diferente não colide; aluno sem `dataNascimento` recebe `login` vazio; a ordem dos alunos de entrada é preservada na saída.
- [x] **UT-36 (RN-45):** Validar `resolverLoginUnico` (unicidade global com I/O injetado): doc candidato inexistente ou com `nome` equivalente mantém o login; doc existente com `nome` divergente escala de 1 para 2 nomes; colisão também na chave de 2 nomes retorna `conflito` sem login; e `selecionarLoginExibido` priorizando (1) candidato igual ao canônico, (2) candidato com sufixo igual ao DDMM do aluno, (3) candidato com 4 dígitos finais, (4) primeiro candidato.

### Módulo: Perfil Inclusivo no Diário (`tests/unit/aluno_diario_perfil.test.js`)
- [x] **UT-37 (RN-46):** Validar `criarAlunoDiario` com os campos novos: `nivelSuporte` 1/2/3 persistidos; `nivelSuporte` 4, `'abc'` ou `null` omitidos; `hiperfoco`/`observacoes` trimados e omitidos quando vazios ou só espaços; campos legados (`nome`, `dataNascimento`, `necessidades`) inalterados.
- [x] **UT-38 (RN-46):** Validar `atualizarAlunoDiario` no merge: valores válidos persistem; `nivelSuporte` inválido e textos vazios **removem** o campo do aluno; `nome`, `dataNascimento` e `necessidades` são preservados quando não citados no update.
- [x] **UT-39 (RN-46):** Validar a ponte: `paraPerfilInclusivo` (aluno completo → 5 campos; aluno legado sem campos → nível 1 e textos vazios; necessidades inválidas descartadas via `sanitizarNecessidades`) e `listarAlunosParaSeletor` (ignora entradas sem `nome`, preserva turma/aluno válidos).

### Módulo: Lista Unificada Banco PEI + Diário (`tests/unit/lista_banco_diario.test.js`)
- [x] **UT-41 (RN-46):** Validar `montarListaBancoAlunos`: merge preserva a ordem (banco primeiro, depois diário); entrada do Diário ganha `origem: 'diario'`, `chave` estável e perfil via `paraPerfilInclusivo` (necessidades sanitizadas); deduplicação por `nome|turma` normalizados com **Banco PEI vencedor**; homônimos em turmas diferentes permanecem como entradas distintas; entradas sem `nome` (banco ou diário) são descartadas; listas `null`/não-array viram `[]`; `id` real do aluno do Diário é preservado.

### Módulo: Robustez da Resposta de Geração Adaptada (`tests/unit/visualizador_resposta_robusta.test.js`)
- [x] **UT-40 (RN-48):** Validar que o `VisualizadorAtividadeAdaptada` renderiza via `renderToString` **sem lançar exceção** com: (a) `guiaMediacao`, `atividadeAdaptada`, `aluno` e `diretrizesHarmonizadas` todos `null`; (b) `atividadeAdaptada.questoes` como objeto mapeado `{1: {...}}` (não-array); (c) `diretrizesHarmonizadas` como string simples; (d) `enunciado` de questão como objeto aninhado (React não renderiza objetos); além de manter a forma feliz canônica intacta (título e contagem de questões renderizados).

### Módulo: Fidelidade e Robustez das Ilustrações (`tests/unit/imagens_apoio_visual.test.js`)
- [x] **UT-42 (RN-39):** Validar (a) `construirPrompt` incorporando **disciplina** e **necessidades** com diretrizes específicas por categoria (`baixa_visao` → alto contraste extremo/contornos espessos, `tea` → sem estampas ambíguas, `tdah` → objeto central único/distratores eliminados, `di` → cena concreta/poucos elementos) mantendo as diretrizes base DUA; (b) `montarPromptFallback` priorizando `apoioVisualPromptIngles` → `apoioVisualDescricao` → `enunciado` com prefixo educacional em inglês; (c) `montarUrlPollinations` codificando o prompt na URL com dimensões padrão; (d) `carregarImagemComTimeout` resolvendo no load, rejeitando no erro do navegador e rejeitando por timeout com tempo configurável (injetando `criarImagem` para teste determinístico).
- [x] **UT-43 (RN-39):** Validar `montarUrlPollinationsFlux`: monta a URL `gen.pollinations.ai/image` com `model=flux`, dimensões e a chave codificada quando `apiKey` é informada; retorna `null` quando a chave está ausente ou só contém espaços (sinalizando ao chamador o uso do endpoint legado).

### Módulo: Integração Meu Horário ↔ Calendário (`tests/unit/grade_calendario_sync.test.js`)
- [x] **UT-25 (RN-51):** Validar conversão pura da grade `schedule` (`${dayId}_${slotId}`) para slots semanais do Calendário Pedagógico, ignorando intervalos (`isBreak: true`).
- [x] **Evolução RN-51:** Carregar horários reais por turma; distinguir nomes semelhantes (ex.: 10/101); seleção manual para nomes diferentes; manter múltiplos blocos no mesmo dia e ignorar intervalos; não importar dados demonstrativos como cadastro real.
- [x] **Evolução RN-51 — integração/interface:** Exibir prévia antes de aplicar; preservar aulas realizadas e conteúdos; detectar conflitos; repetir importação sem duplicar; tratar ausência de grade e erro de leitura sem alterar o calendário.

### Módulo: Evolução Longitudinal de Redação ENEM (`tests/unit/redacao_evolucao.test.js`)
- [x] **UT-26 (RN-52):** Validar cálculo de médias por competência (C1..C5), identificação da competência alvo (menor pontuação média) e detecção de tendência longitudinal.

### Módulo: Leitor Imersivo Acessível TTS (`tests/unit/leitor_imersivo_tts.test.js`)
- [x] **UT-27 (RN-53):** Validar higienização fonética de texto (remoção de markdown, HTML e caracteres especiais) e validação de taxa de fala entre 0.75 e 1.25.

### Módulo: Frequência Escolar & Infrequência LDB (`tests/unit/frequencia_escolar.test.js`)
- [x] **UT-28 (RN-54):** Validar cálculo percentual de frequência, classificação legal de risco conforme Art. 24 da LDB (`regular`, `alerta`, `critico`) e marcação em lote.

### Módulo: Telemetria Local de IA & BYOK (`tests/unit/telemetria_ia.test.js`)
- [x] **UT-29 (RN-55):** Validar registro incremental de chamadas de IA e estimativa acumulada de tokens por provedor e módulo em localStorage.

### Módulo: Consolidação de Frequência Escolar (`tests/unit/frequencia_escolar.test.js`)
- [x] **UT-30 (RN-56):** Validar consolidação do histórico diário de chamadas por aluno, contagem de faltas e classificação jurídica de risco LDB.

### Módulo: Ficha Individual do Aluno 360º (`tests/unit/ficha_aluno_360.test.js`)
- [x] **UT-31 (RN-57):** Validar consolidação holística do aluno 360º unindo desempenho acadêmico bimestral, apuração de frequência LDB Art. 24, perfil DUA/necessidades e diagnóstico de redação ENEM.

### Módulo: Diário de Bordo & Ocorrências Pedagógicas (`tests/unit/ocorrencias_pedagogicas.test.js`)
- [x] **UT-32 (RN-58):** Validar criação, validação de tipos, sanitização de datas, filtragem multifatorial e remoção imutável de ocorrências pedagógicas.

### Módulo: Publicação de Atividades Adaptadas Online (`tests/unit/publicador_atividade_adaptada.test.js`)
- [x] **UT-33 (RN-59):** Validar conversão canônica de atividade adaptada DUA para atividade online com anonimização de gabarito, isolamento por aluno e filtragem de visibilidade no Portal do Aluno.

### Módulo: Integração Atividades da Turma, Filtro de Necessidades e Sigilo LGPD (`tests/unit/atividades_turma_sigilo.test.js`)
- [x] **UT-34 (RN-60):** Validar extração formatada de texto de atividades da turma (título, instruções, questões objetivas e discursivas) para injeção no gerador adaptado DUA.
- [x] **UT-35 (RN-61):** Validar filtragem de alunos com necessidades/CID no Diário com alternância por toggle e destaque de badges.
- [x] **UT-36 (RN-62):** Validar sigilo de dados sensíveis na consolidação 360º (ocultação de CID no relatório familiar vs exibição no dossiê técnico do conselho de classe).





---

## 2. Testes de Integração (`tests/integration/`)
- [x] **Extração visual compartilhada (RN-40):** PDF digital sem IA; PDF misto preserva ordem e usa visão apenas nas páginas necessárias; limite de páginas antes da visão; chave ausente, imagem ilegível, erro do provedor e tamanho excessivo; importação de nomes recebe texto real; Gemini usa prompt de documento sem alterar prompt de redação e rejeita transcrição truncada. Uploads dos dois geradores preenchem texto revisável. Portal usa as cores bimestrais e distingue nota ausente/null de zero.
- [x] **Cores bimestrais (RN-18):** Validar limites 0, 4,99, 5, 7,99, 8 e 10, aprovação configurável e ausência de nota; conferir renderização dos quatro bimestres do Mapa Anual com vermelho, azul e verde, sem alterar critérios anuais.
- [x] **IT-15 (RN-27, RN-44):** Correção de atividades via gateway real com HTTP externo simulado: Gemini/modelo BYOK, JSON explícito, modelo efetivo no resultado, fallback com texto/imagens preservados, descarte de `thought`, repetição única em truncamento e erro claro sem resposta final. Testes em `correcao_atividades_gemini.test.js`.
- [x] **IT-01 (RN-40):** Testar extração de texto de arquivos DOCX, PDF e TXT e endpoint de upload.
- [x] **IT-02:** Testar serialização e deserialização do backup em JSON das turmas.
- [x] **IT-03 (RN-24 & RN-25):** Testar sincronização de grade horária e restore via repositório.
- [x] **IT-04 (RN-27 & RN-29):** Testar gateway unificado de IA roteando para Gemini, OpenAI, Anthropic, Maritaca e OpenRouter com headers do usuário e rejeitando ausência de chave.
- [x] **IT-05 (RN-34):** Testar endpoint `POST /api/adaptacoes/gerar` orquestrando conteúdo, perfil multi-select e entrega de atividade adaptada + guia de mediação.
- [x] **IT-06 (RN-37 & RN-38):** Testar endpoint `POST /api/adaptacoes/gerar` aceitando quantidade configurável de questões e suporte a reaproveitamento.
- [x] **IT-07 (RN-39):** Testar endpoint `POST /api/adaptacoes/imagem` gerando imagem via BYOK (Gemini e OpenAI) e tratando erros e ausência de chave.
- [x] **IT-08 (RN-41):** Testar fluxo completo de importação de arquivo de alunos e salvamento em lote no `AlunoAdaptadoRepository`.
- [x] **IT-09 (RN-47):** Testar transcrição de imagem de redação manuscrita via visão de IA (`extractTextFromImageVision` → `POST /api/extrair` com headers BYOK `x-user-ai-*`), recusa sem chave (`AI_KEY_REQUIRED`), texto vazio, propagação de erro da rota e PDF escaneado (páginas renderizadas e transcritas individualmente com limite de 10 páginas) contra PDF com camada de texto digital.
- [x] **IT-10 (RN-47):** Testar que `extractTextOnly` usa o **modelo configurado pelo professor** (Gemini, OpenAI, Anthropic), que modelo Gemini aposentado dispara a **cascata nativa de fallback** até um modelo disponível da chave (com a imagem no payload), que o **erro real do provedor é propagado** (nunca `AI_KEY_REQUIRED` com chave presente) e que provedor sem suporte a visão recebe mensagem clara.
- [x] **IT-11 (RN-48):** Testar que `POST /api/adaptacoes/gerar` **normaliza a resposta bruta da IA** (nulls em `guiaMediacao`/`atividadeAdaptada`/`aluno`/`diretrizesHarmonizadas`, `questoes` como objeto mapeado, `alternativas` como string) retornando status 200 com tipos coerentes (objetos e arrays nos lugares certos), e que a forma feliz canônica passa sem corrupção.
- [x] **IT-12 (RN-49):** Testar que `generateCorrection` pede 3000/6000/9000 tokens para `basic`/`analyzed`/`deep`, que o `MASTER_ENEM_PROMPT` traz o bloco JSON das notas **antes** da ETAPA 1 com instrução de iniciar por ele, que `callAI` repete uma única vez com o dobro de tokens ao detectar truncamento (`finish_reason: "length"`, `stop_reason: "max_tokens"`) sem repetir em resposta completa, que `extractScore` extrai as notas com JSON no início (fence aberto) ou truncado sem fechar o fence, e que `cleanFeedbackText` remove o JSON preservando o markdown (`###`, listas, tabelas `|`, negrito `**`).
- [x] **IT-13 (RN-50):** Testar estaticamente que os arquivos do módulo de redação (`app/redacao/**` + `lib/redacao/renderFeedback.jsx`) não contêm classes `violet-*`/`indigo-*`, que a tela de correção e o renderizador de feedback usam os tokens de marca (`#0f766e`/`btn-brand-*`/`#123c3a`), mantendo neutros slate e cores semânticas permitidas.
- [x] **IT-14 (RN-39):** Testar `POST /api/adaptacoes/imagem-fallback`: (a) com `POLLINATIONS_API_KEY` no ambiente chama `gen.pollinations.ai/image` com `model=flux` e devolve `imagemUrl` como data URL base64 a partir do binário; (b) sem chave do servidor usa o endpoint legado `image.pollinations.ai` e devolve a URL validada; (c) falha total de ambos os serviços responde `502` com mensagem de erro; (d) `prompt` ausente/vazio responde `400`.



---

## 3. Testes de Contrato / API (`tests/contract/`)
- [x] **CT-01 (RN-06 & RN-27):** Validar payload de chamada para o modelo `sabiazinho-4` na Maritaca AI via contrato HTTP estrito.

---

## 4. Testes End-to-End (`tests/e2e/`)
- [x] **E2E-01:** Validar carregamento da rota `/meuhorario` (com redirect a partir de `/horario`), renderização da grade, modal de edição e seletor de idioma pt-BR / es-Latam.

### Importação de Simulado (RN-63)
- [x] Upload visível: botão abre seletor de arquivos; nomes selecionados aparecem; leitura exige seleção e bloqueia nova seleção durante a extração.
- [x] Domínio: correspondência exata normalizada; homônimos/desconhecidos; duplicatas entre arquivos; zero/vírgula; valores ausentes/inválidos/fora da escala; não sobrescrever notas existentes; atualização imutável somente no campo/bimestre/turma; revalidação contra estado atualizado.
- [x] Integração: PDF/imagem usa extrator compartilhado e headers BYOK; prompt seleciona simulado e bimestre; JSON estrito, múltiplos arquivos, chave ausente, resposta vazia e erros.
- [x] Interface: prévia antes de aplicar, revisão dos registros, bloqueio de pendências e confirmação apenas das linhas válidas sem sobrescrever notas.

### Sincronização Isolada de Atividades (RN-64)
- [x] Domínio: atividade compartilhada em duas turmas; alunos com IDs iguais entre turmas; turma/bimestre/atividade/aluno filtrados; revisada zero; somente corrigidas; bimestre divergente e aluno inexistente; preservação imutável de notas fora do escopo; modo global.
- [x] Persistência: escopo validado antes de consultar; transação revalida documento atual e grava somente quando existem notas aplicáveis; nenhuma gravação na coleção legada users.
- [x] Interface/hooks: filtros de turma e bimestre (string/número), chamadas restritas, modo global explícito, painel e correção em lote somente com entregas do recorte; correção individual não sincroniza outras atividades.

### Correção Manual e Devolutivas (RN-65)
- [x] Domínio: nota zero/vírgula, campos ausentes/inválidos/fora da escala, feedback obrigatório, soma das questões, auditoria e substituição de correção anterior.
- [x] Hook/UI: duas ações explícitas; manual salva nota/feedback sem IA; escopo preservado; editor mantém dados em erro; manual zero não sofre penalização; aluno lê feedback geral/objetivo/discursivo.
- [x] Relatórios: histórico exclui outro aluno/turma/professor; boletim e Ficha 360º recebem devolutivas gerais e por questão; PDF pagina feedback longo sem truncar texto nem sobrepor rodapé.

### Calendário seguro e organização (RN-66 / RN-51)
- [x] Domínio: vários horários/dia, duração por capacidade, concluídos sem repetição, parciais preservadas, pendências, múltiplos feriados, reabertura, progresso por conteúdo e prévia de grade sem perda de vínculos.
- [x] Persistência: turma/ano e legado compatível; gravação atômica/revalidação concorrente; falha sem sucesso; preservação de histórico e outras turmas/anos.
- [x] Interface: áreas, filtros, lista móvel, pesquisa/estados, edição de vinculados, prévia e erro mantêm contexto; justificativa, restante, reposição e intervalo de recesso.
- [x] Horários: origem real, correspondência exata/manual, múltiplos blocos/dia, intervalos ignorados, prévia e atualização sem duplicação.
- [x] Importação/PDF: arquivos e texto, revisão antes de salvar, mesclar/substituir, erros; exportação sem truncar conteúdo e com paginação.

### Aprovação semestral e anual (RN-67)
- [x] Limites 24,99/25 e 49,99/50; semestres independentes; ausência versus zero; etapas incompletas; pesos e recuperação preservados.
- [x] Mapa e Portal distinguem semestre aprovado e ano em andamento; déficit do primeiro semestre identificado corretamente.
- [x] Boletim, Ficha 360º e exportação usam as mesmas situações, sem recuperação anual prematura; PDFs legíveis.
- [x] Publicação envia recuperação individual, preserva zero e exclui dados dos outros alunos; Portal aplica a recuperação publicada. Suíte final: 543 testes em 92 arquivos; build e lint dos arquivos alterados aprovados.

### Evolução segura do Diário (RN-68)
- [x] Migração preserva critérios; escala zero/negativa, não finitos, pesos/limites inválidos e nota parcial/fora de faixa são recusados; cálculo finito e cores/legendas consistentes; teclado e colagem com prévia.
- [x] Carregamento sem limpeza destrutiva; revisões concorrentes, fila/repetição, conta distinta, lista vazia, saída, pendência local, falha sem sucesso e operações com confirmação real de persistência.
- [x] Frequência inicial/existente conserva quantidade e alunos; revisão, calendário/horário, feriado e exceção, falha com rascunho; ocorrências e linha do tempo respeitam privacidade; PDFs paginados.
- [x] Backup profundo/legado/versão/duplicação/notas/configuração, mesclar/substituir, cópia anterior e persistência aguardada antes de sucesso.
- [x] Publicação por bimestre preserva demais períodos, exige prévia, conta aptos/pendentes, mantém resumo e repete somente falhas; conferência e visão geral indicam alcance correto.
- [x] Ano/arquivo/cópia de alunos não misturam notas; histórico/desfazer preserva alterações posteriores e registra autoria; filtros e ações textuais navegáveis.

Validação RN-68: **646 testes / 117 arquivos aprovados**, build de produção aprovado e lint dos arquivos alterados sem erros (dois avisos preexistentes de imagens). Testes anteriores preservados.


### Gerador seguro (RN-69)
- Acesso: token não emitido, revogado, legado sem sessão, aluno exclusivo e turma divergentes; token aleatório válido; resposta pública sem turma/rubrica/material privado; entrega válida, reenvio concorrente e preservação de correção.
- Editor: gravação pendente/erro, ID estável, prazo local e inválido, gabarito vazio, escala inválida, contexto inicial, geração com escala e extração pendente.
- Correção: imagens base64 encaminhadas; similaridade sem gravação de penalidade; troca de atividade sem dados antigos; erro visível; página com sincronização/publicação explícitas e autoria manual.
- Ciclo: criação com falha/retomada, reconciliação de acessos, edição estrutural bloqueada com entregas, arquivamento preserva registros, persistência compartilhada com Diário e callbacks aguardados.
- Suíte anterior integral preservada; executar todos os testes, build e lint antes da conclusão.


Validação RN-69 (24/10/2026): **690 testes / 131 arquivos aprovados** na suíte completa, mais **5 testes reais no emulador Firestore** (`tests/regression/atividades_firestore_emulador.mjs`). Build aprovado; lint sem erros e com dois avisos preexistentes de imagens. Red/green de acesso entre professores documentado em `docs/analises/evidencias-atividades/`. Testes anteriores preservados.


### RN-70 — Conflito falso após publicação
- Comparar mapas aninhados com chaves em ordens distintas; não equiparar notas diferentes, zero/null/ausente nem arrays reordenados.
- Simular ordenação dos campos no retorno do Firestore: salvar nota e depois registrar publicação sem conflito.
- Cache pendente equivalente à nuvem não entra em conflito por ordem de campos; conflito antigo equivalente pode repetir salvamento.
- Revisão/conteúdo/existência/origem diferentes continuam bloqueando gravação e preservando rascunho/nuvem.
- Aviso de sessão anterior ignora somente diferença de ordem; diferença real continua visível.

Validação RN-70: **704/704 testes em 134 arquivos**, build aprovado, lint dos arquivos alterados sem erros ou avisos. Comparação e recuperação testadas com dados sintéticos; nenhum registro de produção alterado.


### RN-71 — Cabeçalho compacto
- Preservar quatro faixas e contagens de uma turma sintética com 35 alunos; títulos e ações continuam acessíveis.
- Navegação e importação funcionam depois da reorganização; não testar nomes de classes CSS como contrato.
- Conferir layout renderizado no desktop e celular: altura reduzida no desktop, rótulos sem quebra interna, ausência de sobreposição/rolagem horizontal.

## RN-72 — Imagens adaptadas v2

- Domínio: dados exatos e limites; invalidação de aprovação por mudança; versão e imagem ausente; distribuição; soma exata e dicas preservadas.
- API v2: edição recebe pixels originais; Google BYOK e timeout; imagem inválida/pequena rejeitada; verificação não aprova; nenhuma troca de provedor em erro. Legado continua compatível.
- UI: imagem gerada/regerada chega ao salvamento; original/resultado/histórico; aprovação e alteração; estado por questão; erro/cancelamento/lote; impressão com recurso carregado e plano/figura coerentes.
- Persistência: upload autenticado/isolado, referência estável, erro preserva rascunho; bancos/provas mantêm metadados visuais. Extratores de PDF/listas/notas permanecem compatíveis.

- Acrescentadas regressões de UID/documento/clonagem, edições concorrentes e reordenação, assinatura semântica após Firestore, restauração do plano SVG e troca de referência. A primeira suíte completa desta implementação passou com 752 testes/150 arquivos; repetir após revisão final e registrar resultado no plano.

- Verificação final de entrega: **753 testes em 151 arquivos**, build de produção aprovado após cache limpo, lint zero erros (três avisos de img), prévia sintética em computador/celular aprovada. Bucket/regras, geração com chave real e impressão física continuam pendentes de homologação externa.

## RN-73 — regressões de Redação
- Negar redação alheia mesmo do mesmo professor; vínculo removido, rascunho e arquivado negados; permitir legítima e legado identificado, projection explícita.
- Validar notas completas/parciais/anulação, ausência vs zero, total inconsistente, imagem na API, PDF misto.
- Abertura não grava turmas nem migra/apaga histórico; duas redações sobrevivem; arquivamento preserva vínculos; filtros/contagens iguais.
- Revisão manual sem IA, rascunho por conta, reenvio somente salvamento após erro, revisão/publicação explícita, versões, evolução e PDF coerentes.

## RN-74 — Meu Horário sem Gerador Mágico
- Tela não apresenta botão/modal de geração; cadastro manual abre normalmente. Preservar controles de importação/configuração, rota, idiomas, persistência e integração existentes.

## RN-75 — Portal do Aluno: estados, nota ausente e devolutiva
- [x] **UT-44 (RN-75):** `interpretarDataEntrega` aceita Timestamp, `{seconds}`, `{_seconds}`, número e ISO; descarta data ausente/inválida e não devolve a data atual.
- [x] **UT-45 (RN-75):** `ConfirmacaoView` exibe a data serializada da entrega e, sem data válida, declara indisponibilidade em vez de “enviada agora”.
- [x] **UT-45a (RN-75):** `EnvioComprovanteAtividade.test.jsx` cobre horário oficial após envio, recuperação quando o POST perde a resposta e nova tentativa após consulta sem entrega.
- [x] **UT-46 (RN-75):** `FeedbackView` apresenta resposta marcada e “Correta/Incorreta” para `objetiva` e `multipla_escolha`, incluindo grafias alternativas, sem alterar o caso discursivo.
- [x] **UT-47 (RN-75):** `BimestreCard` mostra `0,00` apenas para zero lançado; critério ausente aparece como traço com “Ainda não publicado”, preservando total, cores e fórmula.
- [x] **UT-48 (RN-75):** `GET /api/aluno/boletim` sinaliza `falhas` por seção (`notas`, `atividades`, `entregas`, `tokens`) e mantém as demais seções e o HTTP 200.
- [x] **UT-49 (RN-75):** A instrução de acesso usa primeiro nome + DDMM e trata o segundo nome como exceção de colisão.

Validação RN-75 (27/10/2026): **828 testes em 174 arquivos** aprovados — 806 preexistentes preservados e 22 novos. Build de produção aprovado (exit 0); lint dos arquivos alterados sem novos problemas (1 erro preexistente em `frontend/src/app/aluno/page.js:24`, confirmado no HEAD). Nenhum teste ou evidência histórica foi alterado.

## RN-76 — Meu Horário Escolar: conta isolada e estado de salvamento
- [x] **UT-50 (RN-76):** Conta B, sem documento na nuvem, não recebe a grade da conta A; a chave base não contém aulas de conta autenticada.
- [x] **UT-51 (RN-76):** `salvarGrade` informa `estado` `nuvem`, `local`, `pendente` e `falha` conforme nuvem/local; falha local e de nuvem não viram sucesso.
- [x] **UT-52 (RN-76):** `carregarGrade` informa origem `nuvem`, `local` e `padrao`; conta nova sem documento começa vazia, sem grade de demonstração.
- [x] **UT-53 (RN-76):** Rascunho legado é detectado, não aplicado automaticamente e só migra com confirmação explícita; descartar impede nova oferta.
- [x] **UT-54 (RN-76):** `mapearEstadoSync` traduz persistência em estado de tela e o cabeçalho exibe o rótulo correspondente.
- [x] **UT-55 (RN-76):** Ao trocar de conta, a grade anterior não permanece editável durante o carregamento.

Validação RN-76 (27/10/2026): **851 testes em 177 arquivos** aprovados — 828 preexistentes preservados e 23 novos. Build de produção exit 0; lint dos arquivos alterados sem problemas. Nenhum teste ou evidência histórica foi alterado; a chave base deixou de conter aulas de conta autenticada.

## RN-77 — Correção de atividades: orçamento de payload com imagem
- [x] **UT-56 (RN-77):** `validarPayloadIA` aceita requisição com imagem de ~300 KB e recusa total acima de 4 MB, imagem acima de 1,6 MB, mais de 4 imagens e texto acima de 60.000 caracteres, nomeando o campo e o valor.
- [x] **UT-57 (RN-77):** `selecionarImagensCorrecao` mantém imagem que já cabe, reduz a excedente usando o redutor injetado e omite a que não cabe nem reduzida, respeitando o orçamento e o máximo de 4 imagens.
- [x] **UT-58 (RN-77):** `truncarResposta` corta em 20.000 caracteres com marcação, sinaliza `respostaTruncada` e não altera texto curto.
- [x] **UT-59 (RN-77):** `corrigirAtividade` conclui correção com imagem realista (~300 KB de base64), preserva a leitura da imagem e agrega `avisos` quando alguma imagem é omitida.
- [x] **UT-60 (RN-77):** `POST /api/maritaca` aceita imagem de ~300 KB (HTTP 200) e recusa imagem de 8 MB com HTTP 400 nomeando imagem e limite, sem chamar o provedor.

Validação RN-77 (27/10/2026): **866 testes em 178 arquivos** aprovados — 851 preexistentes preservados e 15 novos. Build de produção exit 0; lint dos arquivos alterados sem problemas. Nenhum teste ou evidência histórica foi alterado. O teto único de 50 KB foi substituído por orçamento por campo (4 MB total, 1,6 MB por imagem, 4 imagens, 60.000 caracteres de texto), com redução da cópia enviada, degradação declarada sem imagem e truncamento explícito de resposta longa.

## RN-78 — Alerta de similaridade acionável
- [x] **UT-61 (RN-78):** normalização ignora acento/pontuação e shingles de 3 palavras detectam resposta copiada; o mesmo vocabulário em ordem diferente e respostas diferentes com vocabulário comum não formam grupo.
- [x] **UT-62 (RN-78):** `detectarRespostasSimilares` devolve grupos com alunos, trechos e similaridade de cada par, mantém `clusters`/`penalizados` compatíveis e não altera nem grava nota.
- [x] **UT-63 (RN-78):** o alerta usa plural correto, abre o painel com nomes, percentuais e trechos, e o botão de revisão abre a entrega do aluno sem alterar nota.

Validação RN-78 (27/10/2026): **875 testes em 180 arquivos** aprovados — 866 preexistentes preservados e 9 novos. Build de produção exit 0; lint dos arquivos alterados sem problemas. Nenhum teste ou evidência histórica foi alterado. A comparação passou de Jaccard de palavras únicas para shingles de 3 palavras normalizadas, o alerta abriu painel com nomes/trechos/pares e as contagens passaram a respeitar plural.

## RN-79 / RN-80 — Regressões adicionais
- Analytics: mínimos 7/5, limites 5/8, zero/ausência/parcial, taxa de atenção reconciliada, pesos por matrícula, escalas heterogêneas, semestre incompleto/25 e ano/50/recuperação; dataset e PDF iguais, mais de 12 alertas e nomes longos.
- Leitor: cache de outra conta ignorado, nuvem vazia, erro com cache próprio, resposta atrasada após troca e retry; acesso negado sem consulta.
- UI: filtros ano/arquivo/turma, seleção removida, radar sem avaliados, busca/paginação e navegação contextual, prévia/PDF.
- Horário: conclusão tardia de A não permite gravar A em B; retry usa contexto atual; pendência sobrevive recarga; legado preservado com nuvem vazia; somenteReal ignora rascunho.
- Portal: após resposta parcial, conservar nota/entrega/token anteriores; vazio confirmado limpa só seção bem-sucedida; falhas.tokens visível; avisos de correção legada preservados.

Validação RN-79/RN-80 (27/10/2026): **902 testes em 198 arquivos** aprovados (875 preservados e 27 novos); lint dos arquivos alterados sem erros/avisos; build de produção aprovado com certificados do sistema (`NODE_USE_SYSTEM_CA=1`). Rodada simultânea anterior foi interrompida após timeouts; os dois casos passaram isoladamente e as suítes completas posteriores passaram sem alterar testes/limites. Prévia sintética 1440/390 px, foco/Escape e relatório PDF de 42 matrículas/3 páginas conferidos. Nenhum dado real foi escrito.

## RN-81 — Recuperação semestral (cobertura parcial; revisão independente pendente)
Criar arquivos novos; não editar nem remover testes preexistentes. Os itens abaixo são requisitos de testes, não evidência de aprovação.

- [x] **R81-01 — Pontos:** uma atividade de 10; duas de 4+6 com notas 3+5 resultam em 8; três parcelas; zero corrigido; centésimos sem erro de ponto flutuante. Rejeitar NaN/infinito/negativo, nota acima da parcela, máximo nulo/zero e orçamento acima de 10. Total máximo abaixo de 10 impede finalizar, sem reescalonar.
- [x] **R81-02 — Completude:** ausência, entrega não corrigida, erro ou nota vazia deixam aluno pendente. Revisada válida prevalece sobre final; revisão inválida bloqueia, sem retornar silenciosamente à nota antiga. Recorte de alunos e adaptações individuais não mistura conjuntos nem conta duas entregas da mesma atividade.
- [x] **R81-03 — Escopo:** mesmo nome em turmas/contas distintas, IDs de aluno distintos, semestre oposto, ano diferente e legado explícito. Servidor deriva contexto autorizado, recusa adulteração de semestre/destinatário e mantém gabarito/rubrica privados. Destinatário não selecionado não acessa por URL/token nem recebe atividade na listagem.
- [x] **R81-04 — Preservação:** simular lançamento em rec1/rec2; alterar somente campo alvo, sem mutar entrada. Preservar bimestres, critérios, recuperações manuais, outros alunos/semestres/turmas. Ação regular global e por bimestre ignora recuperação. Repetição não duplica nota/histórico; substituição diferente exige decisão explícita.
- [ ] **R81-05 — Persistência (parcial):** teste de integração de versão concorrente, prévia desatualizada, falha/retry, troca de conta/contexto e recarga após sucesso. Conferência perdida não escreve. Documento canônico usa revisão válida e não sobrescreve alteração concorrente. Composição/escala/destinatários com entrega ficam protegidos também no caminho de gravação, não apenas na tela.
- [ ] **R81-06 — Resultados (parcial):** fórmula existente preservada; recuperação inferior não piora resultado; semestre incompleto permanece em andamento; limites 25/50, zero e ausência distintos. Mapa, Portal, Analytics, Ficha/PDF usam os mesmos resultados publicados e não acrescentam recuperação diretamente ao total.
- [ ] **R81-07 — Interface (parcial):** criar conjunto com 10 ou 4+6, impedir excedente e finalização incompleta, corrigir IA/manual, prévia, confirmar apenas turma/semestre atual, mostrar erro e repetir. Conferir 390/1440 px, teclado, foco e rótulos; não confundir com sincronização regular.
- [ ] **R81-08 — Histórico/feedback (parcial):** Portal e relatório individual apresentam atividade, semestre, parcelas e devolutiva autorizados, inclusive histórico arquivado conforme contrato existente. Correção não publica boletim automaticamente; publicação parcial preserva outro semestre e dados dos colegas. Backups antigos continuam válidos e novos metadados sobrevivem ao exportar/restaurar.

Evidência de 27/10/2026 (não substitui revisão independente):

- R81-01/02/04: `tests/unit/recuperacao_semestral.test.js` e `tests/unit/sincronizacao_regular_exclui_recuperacao.test.js` (25 testes) — centésimos, 4+6=8, zero válido, pendências, exclusão da sincronização global e recortada.
- R81-03/07 (acesso): `tests/integration/recuperacao_semestral_acesso.test.js` (6) — destinatário, colega bloqueado, token revogado, adulteração de bimestre/finalidade/conjunto/semestre, projeção sem rubrica/gabarito/colegas.
- R81-04/05 (lançamento): `tests/integration/recuperacao_semestral_lancamento.test.js` (9) — prévia sem gravar, rec1/rec2, conflito de Diário, entrega alterada, repetição idempotente, seleção vazia explícita, substituição manual confirmada e preservação de bimestres.
- R81-06/08 (Portal/relatório): `tests/integration/recuperacao_semestral_portal_relatorio.test.js` (6) — filtro por destinatário, fórmula 25/50 e ficha individual.
- R81-08 (backup): `tests/integration/recuperacao_semestral_backup.test.js` (6) — proveniência preservada, backup antigo sem histórico, mesclagem/substituição.
- R81-07 (UI): `tests/unit/components/atividades/AtividadeFormRecuperacao.test.jsx` (3) — sem bimestre falso, limite de pontos e payload por destinatário; `tests/unit/components/atividades/RecuperacaoSemestral.test.jsx` (3) — criação do conjunto, bloqueio até fechar 10 pontos e conferência que não grava antes do lançamento.

Total da RN-81: **58 testes novos**; suíte completa de 27/10/2026: **960 testes em 206 arquivos** aprovados; lint do escopo sem erros (2 avisos preexistentes de `<img>` em `AtividadeForm.jsx`); build de produção exit 0 com `NODE_USE_SYSTEM_CA=1`.

Pendências reais: troca de conta/contexto durante promessa e recarga após sucesso (R81-05); Analytics e exportação PDF (R81-06); homologação visual 390/1440 px, teclado, foco e leitor de tela (R81-07); publicação no Portal e devolutiva em relatório exportado (R81-08). Nenhuma pendência acima foi marcada como aprovada.

### Revisão independente de `7e7b3d0` — 27/10/2026

A execução repetiu os **960 testes/206 arquivos aprovados**, porém os sete testes novos `REV-R81-01..07` reproduziram falhas de ano, snapshot de parcelas, idempotência após edição manual, validação de semestre/destinatários, abertura de correção e estado local ao trocar conta. Os aceites R81-03/04 não estão integralmente atendidos apesar das marcações da entrega inicial. Detalhes e limites da reprodução: `docs/analises/2026-10-27-revisao-recuperacao-semestral.md`.

Novos arquivos: `tests/integration/recuperacao_semestral_revisao.test.js` (5 falhas) e `tests/unit/components/atividades/RecuperacaoSemestralRevisao.test.jsx` (2 falhas). Código de produção e testes preexistentes preservados. Lint de produção: 0 erros e 2 avisos. Build da revisão: exit 1 na resolução de fontes Google/Turbopack; causa não atribuída à implementação. Não liberar publicação antes das correções e nova validação.

#### Correções da revisão — 27/10/2026

- Os sete testes da revisão passaram sem alteração: `recuperacao_semestral_revisao.test.js` (5) e `RecuperacaoSemestralRevisao.test.jsx` (2).
- Novos testes: `tests/integration/recuperacao_semestral_correcoes.test.js` (7, REV-R81-08..14) cobrem ano derivado/legado, ano divergente, composição canônica, destinatários, escala, histórico cumulativo e repetição idempotente; `tests/unit/recuperacao_adaptada_periodo.test.js` (5, REV-R81-15/16) cobre recuperação adaptada no Portal e rótulo de período em devolutivas; `tests/integration/recuperacao_conjuntos_seguros.test.js` (5, REV-R81-17..20) cobre criação/edição transacional, locks de unicidade e versão concorrente.
- Evidência final desta rodada: **984 testes em 211 arquivos** aprovados; lint dos arquivos alterados sem erros (2 avisos preexistentes de `<img>` em `AtividadeForm.jsx`); build de produção exit 0 com `NODE_USE_SYSTEM_CA=1`. Nenhuma fonte Google ou configuração de build foi alterada.
- Riscos residuais declarados: a unicidade de conjuntos legados sem lock é conferida antes da transação (a transação garante apenas locks novos); a composição em `firebase-atividades` usa re-leitura de versão + bloqueio após entregas, não `runTransaction`, porque o mock de `atividades_ciclo_seguro.test.js` não suporta a assinatura; entregas antigas sem `turmaId`/contexto são tratadas como legado.
- Continua pendente e não aprovado: R81-05 (homologação de concorrência real e recarga em sessão autenticada), R81-06 (Analytics e PDF real), R81-07 (390/1440 px, teclado, foco e leitor de tela) e R81-08 (publicação funcional no Portal). Nova revisão independente é necessária antes de liberar.

### Segunda revisão independente — 28/10/2026

Commit `51abb4f`: **984 testes/211 arquivos aprovados**, build de produção exit 0 e lint do escopo sem erros (2 avisos de imagem). Os sete testes da primeira revisão passaram. Porém, o arquivo novo `tests/integration/recuperacao_concorrencia_revisao.test.js` reproduziu **4 falhas** (`REV2-R81-01..04`): orçamento consumido concorrentemente, parcela nova após entrega, destinatários editados após entrega e cancelamento antigo removendo reserva de conjunto novo. Esses aceites de R81-05 continuam reprovados. Relatório/prompt: `docs/analises/2026-10-28-segunda-revisao-recuperacao-semestral.md`. Nenhum teste anterior ou código de produção foi alterado nesta revisão; não publicar antes de corrigir e validar novamente.

#### Correções da segunda revisão — 28/10/2026

- Os quatro testes de reprodução `REV2-R81-01..04` passaram **sem edição**: orçamento concorrente, parcela após entrega, destinatários após entrega e cancelamento que preserva a reserva do conjunto novo.
- Novos testes, sem alterar os anteriores:
  - `tests/integration/recuperacao_congelamento_ordem.test.js` (4): entrega antes da edição, edição antes da entrega, entrega injetada entre leitura e commit (retry otimista) e edição concorrente da mesma escala recusada por `RECUPERACAO_CONJUNTO_OBSOLETO`.
  - `tests/integration/recuperacao_locks_contexto.test.js` (6): remoção de destinatário sem apagar lock alheio, mudança de contexto movendo reservas, contexto após entrega recusado, contexto com atividades recusado, lock alheio na chave antiga preservado e cancelamento após migração.
  - `tests/integration/recuperacao_congelamento_entrega.test.js` (4): entrega marca `congelado` no conjunto na mesma transação, entrega regular não toca no conjunto, conjunto cancelado recusa entrega e aluno removido do conjunto não entrega.
- A rota de entrega grava o marcador; a criação/edição transacional lê o mesmo documento. A consulta de entregas legadas fora da transação cobre apenas dados anteriores ao marcador; não é usada como única barreira.
- Evidência final desta rodada: **1002 testes em 215 arquivos** aprovados (`cd frontend && npm test`); lint dos arquivos alterados com exit 0; build de produção exit 0 com `NODE_USE_SYSTEM_CA=1`. Nenhuma fonte Google, configuração de build, cobrança ou dado real foi alterado.
- Riscos residuais: entregas gravadas por versões anteriores durante a janela de implantação dependem da consulta legada; concorrência em Firestore real, homologação visual 390/1440 px, teclado/foco/leitor de tela, PDF real e publicação funcional no Portal continuam pendentes. A publicação permanece retida até nova revisão independente.

### Terceira revisão independente — 28/10/2026

Commit `67c6a1b`: **1.002 testes/215 arquivos aprovados**, build exit 0 e lint do escopo sem erros (2 avisos preexistentes). Os quatro bloqueios anteriores foram resolvidos. Novo teste `tests/integration/recuperacao_rascunho_entrega.test.js` (`REV3-R81-01`) falha: criação de parcela de 4 pontos libera entrega e congela conjunto ainda incompleto, impedindo adicionar os 6 pontos restantes. Exigir montagem/liberação consistente e testar 4+6 completo antes da publicação. Relatório/prompt em `docs/analises/2026-10-28-terceira-revisao-recuperacao-semestral.md`. Produção e testes anteriores preservados na revisão; nenhuma publicação executada.

#### Correções da terceira revisão — 28/10/2026

- O teste de reprodução `recuperacao_rascunho_entrega.test.js` (`REV3-R81-01`) passou sem edição: a primeira parcela de 4 pontos fica em `rascunho`, a entrega é recusada e o conjunto não congela.
- Novos testes, sem alterar os anteriores:
  - `tests/unit/recuperacao_montagem_liberacao.test.js` (6): legado sem `escalas`, soma persistida em centésimos, conjunto incompleto, conjunto pronto com 10, `liberado: true` explícito, cancelamento e escala inválida.
  - `tests/integration/recuperacao_montagem_liberacao.test.js` (4): fluxo real 4+6 com bloqueio na montagem, liberação das duas parcelas ao fechar 10, entrega que congela, edição posterior recusada e prévia/lançamento somando 6; atividade única de 10; parcela adaptada com subconjunto de destinatários; gate do conjunto recusando parcela ativa de montagem mesmo com token válido.
  - `tests/unit/components/atividades/RecuperacaoMontagem.test.jsx` (5): “Montagem: 4,00 de 10 pontos”, ausência de anúncio de disponibilidade, liberação somente com 10, mensagem após salvar parcela incompleta/completa e cancelamento com confirmação.
- Evidência final desta rodada: **1018 testes em 219 arquivos** aprovados (`cd frontend && npm test`); lint do escopo de produção sem erros; build de produção exit 0 com `NODE_USE_SYSTEM_CA=1`. Nenhuma nota, fórmula, cobrança, imagem ou dado real foi alterado.
- Riscos residuais: concorrência em Firestore real, homologação visual 390/1440 px, teclado/foco/leitor de tela, PDF real e publicação funcional no Portal continuam pendentes. A publicação permanece retida até nova revisão independente.

### Validação independente final de `75f5dd6` — 28/10/2026

Execução independente: **1.018 testes/219 arquivos aprovados**, lint de produção exit 0 (2 avisos preexistentes de imagem) e build exit 0. Reproduções anteriores passaram sem editar testes. Montagem 4+6, atividade única 10, recuperação adaptada e liberação/congelamento conferidos no código e nos testes. Revisão técnica dos bloqueios aprovada; homologação real/visual/PDF permanece pendente, sem declarar esses aceites concluídos. Relatório: `docs/analises/2026-10-28-revisao-final-recuperacao-semestral.md`. O código `75f5dd6` já estava no remoto ao início da revisão; deploy não foi confirmado.

## Homologação real — 28/10/2026

Deploy Vercel e fluxo real com dados sintéticos confirmados: montagem 4+6, entrega, correção manual 3+5=8, lançamento rec1, publicação parcial e feedback no Portal/PDF. S1 20→32, S2=25, anual 45→57; repetição idempotente (revisão 4→4), aluno pendente e turma de controle preservados. Dados temporários removidos. Portal conferido em 390/1440 px e foco por Tab; leitor de tela, IA real, estresse concorrente e Analytics manual não verificados.

Homologação PDF/visual parcial: classificação bimestral divergente no boletim, sobreposição da turma na ficha, 100% de frequência sem registros, prazo ISO não interpretado no cartão e ações cortadas no professor em 390 px. As cinco correções foram implementadas e verificadas localmente em 28/10/2026 (1.081 testes); a homologação em produção dessas correções continua pendente. Relatório, evidências e prompt DeepSeek: `docs/analises/2026-10-28-homologacao-real-recuperacao-semestral.md`. Na rodada de homologação, nenhum código/teste foi alterado; os 1.018 testes/lint/build referem-se à revisão técnica anterior.

### Correções de homologação RN-81 — 28/10/2026 (RED obrigatório antes da produção)

- [x] **H81-01 — Boletim por bimestre:** `tests/integration/boletim_faixa_bimestral.test.js`. Nota 5 com mínimo 5 → azul/“Na média”; mínimo customizado 7 → 6,5 vermelho e 7 azul; `>= 8` verde/“Excelente”; zero real vermelho; `null`/`undefined`/vazio → “Em aberto”; metas 25/25/50 e totais 32/25/57 preservados. Cores verificadas no momento de cada `text`, não por busca de string no código.
- [x] **H81-02 — Ficha sem sobreposição:** `tests/unit/ficha_aluno_export_layout.test.js`. Nome de aluno, turma, disciplina e professor longos passam por quebra de linha; todas as linhas ficam dentro da margem, sem sobreposição vertical, e a seção seguinte começa abaixo do bloco; documento com ocorrências pagina sem texto fora da página.
- [x] **H81-03 — Frequência sem base e zero real:** `tests/unit/ficha_aluno_frequencia_estado.test.js`. Domínio: sem base → `disponivel: false`/`semRegistros: true` e alerta de indisponibilidade; registros reais → presença 100% regular e zero real 0% crítico. Exportação: sem base não contém “100%” nem “Frequência regular”; zero real contém “0% Presença” e alerta do Art. 24.
- [x] **H81-04 — Prazo ISO/Timestamp/Date:** `tests/unit/data_entrega_formatacao.test.js` e `tests/unit/components/atividades/RecuperacaoPrazo.test.jsx`. ISO, Timestamp (`toDate`, `seconds`, `_seconds`), epoch e `Date` produzem o mesmo prazo; inválido/ausente retorna “data não informada”; o cartão do professor deixa de mostrar ausência para ISO.
- [x] **H81-05 — Ações do topo:** `tests/unit/components/atividades/AcoesTopoAtividades.test.jsx`. Todas as ações do topo renderizam com nome acessível, permanecem habilitadas e alcançáveis por Tab; o contêiner usa quebra de linha, não rolagem horizontal que esconda controles. Capturas reais em 390 e 1440 px complementam o teste de DOM.

### Correções da revisão independente — 29/10/2026

- [x] **REV-H81-01 — Emissão do boletim:** `tests/integration/relatorios_pdf_revisao.test.js` e `tests/integration/relatorios_pdf_cabecalho.test.js`. A emissão fica com 4 mm de folga acima da faixa rosa, calculada a partir da última linha; a tabela de notas começa abaixo da faixa. Cabeçalhos curto e longo verificados, com aluno/turma medidos em normal 10.
- [x] **REV-H81-02 — Identificação medida com a fonte impressa:** `tests/integration/relatorios_pdf_revisao.test.js` e `tests/integration/relatorios_pdf_cabecalho.test.js`. Estudante é medido e desenhado em bold 9,5; turma, disciplina, matrícula e professor em normal 8,5. Nenhuma linha ultrapassa a margem de 196,6 mm; alturas e seção seguinte acompanham o bloco. O cabeçalho da ficha também mede o professor em normal 8,5 e mantém a emissão acima da faixa.
- [x] **Evidências:** três PDFs sintéticos renderizados em todas as páginas — boletim, ficha sem registros e ficha com zero real de presença — com feedback regular no 1º bimestre e recuperação semestral (`finalidade: recuperacao_semestral`, `semestre: 1`), preservando S1 32, S2 25, anual 57 e metas 25/25/50. Suíte completa em 29/10/2026: **1.087 testes/236 arquivos aprovados**.

## RN-82 — Cópia de recuperação (novos testes obrigatórios, ainda não executados)

- [ ] R82-01: projeção pura por campos permitidos, deep clone de questões/apoio/imagens; metadados sentinela aninhados não vazam; gabarito mantém referência às alternativas. Origem integralmente imutável.
- [ ] R82-02: nova atividade usa novo ID estável, contexto/destinatários do destino e prazo confirmado; edição original e criação normal preservadas. Abrir/cancelar modal não grava atividade.
- [ ] R82-03: recusar conta alheia, mesma turma, destino cancelado/congelado/obsoleto, aluno fora do conjunto/turma, ano incompatível, conteúdo/figura não suportados. Testar boundary de persistência, não só UI.
- [ ] R82-04: origem respondida continua intacta; salvar gera apenas atividade e tokens novos no destino. Tokens da origem não acessam a cópia e alunos da origem não recebem acesso por herança. Diário, entregas e boletins sem escrita.
- [ ] R82-05: saldo insuficiente, duas cópias concorrentes e entrega concorrente no destino respeitam transação RN-81. 4/10 oculta, 4+6 libera, >10 recusado sem gravação parcial.
- [ ] R82-06: falha/retry e duplo clique não duplicam ID, orçamento ou tokens; troca de conta/conjunto durante promessa ignora resultado atrasado; erro mantém conteúdo revisável.
- [ ] R82-07: modal mostra origem/destino, novo prazo, saldo e aviso de liberação ao fechar 10; navegação teclado/foco e controles em 390/1440 px. Criar conjunto explicitamente e depois cancelar cópia não apaga conjunto.

Arquivos novos sugeridos: `tests/unit/copiar_recuperacao.test.js`, `tests/integration/copiar_recuperacao.test.js`, `tests/unit/components/atividades/CopiarRecuperacao.test.jsx`. RED obrigatório antes de produção; testes anteriores intocáveis. Não declarar esses aceites concluídos pelo plano.

### Revisão independente RN-82 — reproduções adicionais

Novo arquivo local `tests/unit/components/atividades/CopiarRecuperacaoRevisao.test.jsx`: três falhas confirmadas, sem editar testes recebidos. REV-R82-01 exige nova conferência após mudança do semestre/versão; REV-R82-02 exige que retry após commit de 6+4 alcance idempotência apesar de saldo zero; REV-R82-03 exige abertura da revisão para ajustar origem de 4 ao saldo 3. Suíte recebida antes dessas reproduções: 1.045/223 aprovados; não declarar suíte atual totalmente aprovada. Relatório: `docs/analises/2026-10-28-revisao-copia-recuperacao.md`.

### RN-82 — Complementos da correção autorizada neste chat
- [ ] Conferir prazo digitado antes de abrir revisão; aceitar data/hora local legível e rejeitar datas impossíveis, sem substituir prazo inválido por padrão.
- [ ] Com saldo 3, abrir revisão de origem 4; recusar 4 ao salvar e aceitar somente após reduzir questões para 3.
- [ ] Ao repetir cópia já gravada, reconhecer apenas ID/contexto/conteúdo iguais, sem aceitar outra nota ou outro prazo; preservar versão conferida para nova criação.
- [ ] No formulário de cópia, semestre permanece vinculado ao destino e o prazo usa seletor local de data/hora. Aviso de liberação acompanha a pontuação revisada, inclusive quando reduzida para fechar o saldo.

### RN-82 — Resultado final da correção neste chat

REV-R82-01..03 passaram sem edição. Novos `CopiarRecuperacaoAjustes.test.jsx` (5), `CopiarRecuperacaoContexto.test.jsx` (3), `CopiarRecuperacaoTeclado.test.jsx` (2) e `copiar_recuperacao_projecao_segura.test.js` (2) aprovados; ciclos RED→GREEN registrados em logs locais. Quatro arquivos da entrega inicial preservados. **1.060 testes em 228 arquivos**, lint sem erros e build exit 0 após a última alteração de produção. R82-01..05 cobertos nos testes sintéticos; R82-06/07 cobertos nos cenários descritos, sem alegação de homologação de conta/rede/concorrência real ou leitor de tela. Interface 390/1440 e foco conferidos em navegador local com repositório em memória; guia e evidências em `docs/analises/2026-10-28-correcao-copia-recuperacao.md`. Checklist original registra requisitos, não autorização para inventar evidência de produção.

### Aprovação independente das correções H81 — 29/10/2026

Execução própria após a segunda entrega: **1.087 testes/236 arquivos**, lint sem erros/avisos e build exit 0. `relatorios_pdf_revisao.test.js` passa sem edição; demais testes recebidos preservados. Três PDFs reais regenerados com dados sintéticos e renderizados independentemente com Poppler; margens, emissão, ausência de frequência, presença zero e feedback do 1º semestre conferidos. Limites: sem nova sessão de produção/navegador ou leitor de tela. Detalhes em `docs/analises/2026-10-29-validacao-final-correcoes-recuperacao.md`.

## RN-83 — Logout da página de Atividades (RED obrigatório antes da produção)

Arquivo novo: `tests/unit/components/atividades/LogoutAtividades.test.jsx`. Teste existente `AcoesTopoAtividades.test.jsx` não deve ser alterado.

- [x] **R83-01 — Sair encerra a sessão:** clicar em Sair chama o `logout` do contexto uma vez e, somente após a promessa resolver, navega para `/`. Não basta `router.push('/')`.
- [x] **R83-02 — Proteção de alterações não salvas:** com `confirmarTrocaContexto()` retornando `false` (salvando, rascunho pendente ou cancelamento), o `logout` não é chamado, não há navegação e o rascunho permanece na tela; a confirmação ocorre antes do encerramento.
- [x] **R83-03 — Falha visível:** quando o `logout` rejeita, a página exibe `role="alert"` com mensagem de erro, não navega para `/` e não mostra estado de sucesso. A mensagem não pode ser apenas um `console.error`.
- [x] **R83-04 — Retry e saída explícita:** após a falha, **Tentar novamente** chama o `logout` de novo; se resolver, navega para `/`. **Ir para o Hub** oferece saída sem afirmar que a sessão foi encerrada.
- [x] **R83-05 — Sem limpeza duplicada:** a página usa exclusivamente o `logout` do contexto; não chama `api.clearTokens`, `localStorage.clear` ou `sessionStorage.clear` diretamente.
- [x] **Evidência de execução:** RED inicial com **6 falhas/6 testes** no arquivo novo; GREEN com **6/6**. Suíte completa em 29/10/2026: **1.093 testes/237 arquivos aprovados**; lint de `frontend/src/app/atividades/page.js` exit 0; build de produção exit 0 (37 rotas). Nenhum teste existente alterado. Sem commit/push nesta rodada; entrega para revisão.

Teste simula o contexto real: `logout` limpa o usuário antes de resolver/rejeitar, para garantir que a tela de erro não seja perdida pelo redirecionamento do guard de autenticação.

### REV-R83-01 — Proteção do estado canônico da fila no logout de Atividades

Arquivos preservados sem alteração: `tests/unit/components/atividades/LogoutAtividades.test.jsx` e `tests/unit/components/atividades/LogoutAtividadesPersistenciaRevisao.test.jsx`.
Arquivo novo complementar: `tests/unit/components/atividades/LogoutAtividadesFilaPersistencia.test.jsx`.

- [x] **REV-R83-01 (4 cenários da revisão):** com `confirmarTrocaContexto` real e sem formulário aberto, estados `salvando`, `pendente`, `falha` e `conflito` não chamam `logout` nem `router.replace` quando o salvamento falha ou o usuário recusa o descarte.
- [x] **R83-06 — Salvamento em curso que conclui:** em `salvando`, clicar em Sair aguarda `aguardarSalvamento()` antes de chamar `logout` e só navega para `/` após ambos resolverem.
- [x] **R83-07 — Salvamento em curso que falha e retry:** quando `aguardarSalvamento()` rejeita antes do `logout`, a sessão permanece ativa com o conteúdo na tela, `logout` não é chamado, `role="alert"` distingue a falha de salvamento da falha de encerramento de sessão e **Tentar novamente** conclui a saída quando o salvamento passa.
- [x] **R83-08 — Decisão explícita de recusa ou descarte em `pendente`/`falha`/`conflito`:** recusar mantém sessão e conteúdo sem chamar `logout`; confirmar explicitamente o descarte chama `logout` e navega para `/` após concluir.
- [x] **REV2-R83-01 / R83-09..10 — Proteção de edição surgida durante `aguardarSalvamento()` e prevenção de cliques duplicados:** arquivos preservados sem edição (`LogoutAtividades.test.jsx`, `LogoutAtividadesPersistenciaRevisao.test.jsx`, `LogoutAtividadesFilaPersistencia.test.jsx`, `LogoutAtividadesEdicaoDuranteEspera.test.jsx`) e arquivo complementar `LogoutAtividadesTransicaoSegura.test.jsx`. Rascunho aberto durante a espera passa pelo guard antes de encerrar; recusa mantém sessão e rascunho; cliques repetidos não duplicam espera nem `logout`.

## Agentes Pedagógicos — histórico e API (AG-01..04, 01/11/2026)

Spec: `specs/AGENTES_HISTORICO_API_SPEC.md`. Testes de revisão preservados sem edição: `AgentesHistoricoRevisao.test.jsx` e `agentes_api_revisao.test.js`. Arquivos novos: `AgentesHistoricoRobustez.test.jsx`, `AgentesHistoricoAviso.test.jsx` e `agentes_api_validacao.test.js`.

- [x] **AG-01b — Troca de agente com resposta pendente:** `AgentesHistoricoRobustez.test.jsx`. O destino mantém seu histórico; a resposta do agente anterior não é anexada nem gravada no destino; a origem preserva a mensagem já enviada; o carregamento da nova conversa é liberado.
- [x] **AG-02b — Resposta antiga após limpar e novo envio:** `AgentesHistoricoRobustez.test.jsx`. Limpar zera lista e carregamento, permite novo envio e descarta a resposta do token anterior, mesmo resolvida depois da nova.
- [x] **AG-03b..f — Histórico inválido, backup, quota e isolamento:** `AgentesHistoricoRobustez.test.jsx`. JSON malformado e papéis inválidos geram backup bruto e aviso; falha de backup preserva a chave principal; quota mantém mensagens em memória e aviso; envio em um agente não altera a chave do outro.
- [x] **AG-03g — Aviso no ChatWindow:** `AgentesHistoricoAviso.test.jsx`. Aviso neutro com `role="status"` e botão acessível para fechar.
- [x] **AG-04b..h — Contrato da API:** `agentes_api_validacao.test.js`. `system`/`developer`, conteúdo vazio/não string, campos extras, 51 mensagens, mensagem acima de 32.000 caracteres, corpo acima de 256 KiB, JSON inválido e corpo não objeto são recusados antes do provedor; conversa válida continua encaminhada.
- [x] **Evidência:** execução direcionada **20/20** nos cinco arquivos de agentes (novos + revisão) e **33/33** no conjunto de agentes/configuração; suíte completa **1.133 aprovados / 1.134**. A única falha é `LogoutAtividadesRascunhoAlteradoRevisao.test.jsx` (REV3-R83-01), isolada em arquivo do trabalho de logout/Atividades não tocado nesta correção. Lint dos arquivos alterados sem erros. Sem build, chamada paga, commit, push ou deploy. O selo de provedor continua pendente de decisão RN-13 × RN-27.

### Revisão independente da entrega — 03/11/2026

Arquivo novo de revisão: `tests/unit/components/agentes/AgentesHistoricoRevisaoIndependente.test.jsx`. Relatório: `docs/analises/2026-11-03-revisao-entrega-agentes.md`.
Arquivo complementar da correção: `tests/unit/components/agentes/AgentesHistoricoDesmontagemRetry.test.jsx`.

- [x] **AG-01..AG-04 — quatro cenários nomeados:** continuam aprovados nos testes direcionados (20/20 sem a revisão independente).
- [x] **REV-AG-01 — resposta atrasada após desmontagem/saída:** corrigido em `useAgentChat.js` (controle de montagem compatível com `StrictMode`, incremento de versão e abort local no cleanup de unmount, bloqueio de `persistirHistorico` fora da sessão/versão ativa). Depois de desmontar o hook e remover `agente_history_ensino-medio`, a resposta pendente é descartada e a chave permanece `null`.
- [x] **AG-02c..e — abort na desmontagem (`StrictMode`) e repetição após falha sem duplicar pergunta:** `AgentesHistoricoDesmontagemRetry.test.jsx`. Desmontar aborta `AbortSignal` local sem recriar chave apagada; `retryLastMessage` e botão **Tentar novamente** no `ChatWindow` reenviam a pergunta pendente preservando o histórico anterior sem duplicar a mensagem do professor.
- [x] **Evidência pós-correção (03/11/2026):** RED inicial **4 falhas / 4 testes** (`REV-AG-01` + `AG-02c..e`); GREEN **24/24** nos sete arquivos direcionados de revisão/validação e **38/38** nos nove arquivos de agentes/configuração; suíte completa **1.137 aprovados / 1 falha alheia / 1.138** (`LogoutAtividadesRascunhoAlteradoRevisao.test.jsx` — REV3-R83-01, fora do escopo); lint exit 0. Sem chamada paga, commit, push ou deploy.


## Paleta petróleo e sálvia — PV-01..15 (04/11/2026)

Contrato: `PALETA_PETROLEO_SALVIA_SPEC.md`. Novos arquivos `paleta_petroleo_salvia.test.js`, `paleta_complemento.test.js`, `paleta_notas_preservadas.test.js`, `paleta_superficies_escuras.test.js`: tokens, cinco pares de contraste, inventário de marca, estados de conexão/planos/PDF, preservação das faixas críticas de Analytics e legibilidade da marca no fundo escuro. RED/GREEN próprio documentado para os seis testes complementares.

Com autorização expressa do usuário, apenas valores/nomes ligados às cores de marca foram atualizados em `padrao_visual_redacao.test.js`, `relatorios_pdf_cabecalho.test.js`, `relatorios_pdf_revisao.test.js`; asserções de notas, dados, fontes, margens e paginação preservadas. Suíte publicável e evidências em `docs/analises/2026-11-04-paleta-petroleo-salvia.md`. Logout local RN-83 não integra esta aprovação.

## Paleta "Arte em jogo" (roxo festival) — AJ-01..03 (05/11/2026)

Contrato: `PALETA_ARTE_EM_JOGO_SPEC.md` (substituição da paleta petróleo/sálvia para todo o site). Novo
arquivo `tests/unit/paleta_arte_em_jogo.test.js`: **AJ-01** contrato de tokens em
`frontend/src/app/globals.css` (roxo #6315D9, profundo #25104A, fundo #FFFDF7, suave #F3EDFF,
bordas #E2D9F7, textos #5B4B86/#6E5F94 e destaques ciano/amarelo/rosa/lima);
**AJ-02** ausência dos hexes puros da marca petróleo em produção, com exclusões declaradas
(módulo Revisão, paleta de disciplinas do Horário, cores de nota e rosas de desempenho);
**AJ-03** preservação literal das cores de nota (`coresNota.js`, `analise.js`, `#f60c49`) e
cálculo independente de contraste WCAG para os pares de texto da nova paleta. RED executado
antes da implementação. Na revisão, com autorização expressa, foram ajustadas apenas as
expectativas de cores da marca e as exceções precisas para a nota final da redação e a
média ativa. Verificações de notas, dados, fontes, margens e paginação permanecem.


## Hub — sequência dos módulos (04/11/2026)

`HUB-ORDEM-01`, contrato em `HUB_ORDEM_SPEC.md`: `tests/unit/hub_ordem_modulos.test.js` garante a sequência pedida de todos os nove módulos no catálogo que o Dashboard renderiza, incluindo os bloqueados. IDs, nomes oficiais, ícones, descrições, caminhos, acesso, estrutura e cores permanecem.

## RN-83 — Revisão final da proteção de rascunhos (04/11/2026)

REV3-R83-01 reproduzido: uma confirmação anterior deixa de ser válida se um campo filho do formulário mudar durante `aguardarSalvamento()`. Preservar os seis arquivos recebidos de logout. Novo `LogoutAtividadesControles.test.jsx`: mudança em checkbox, seleção múltipla ou editor rico exige nova confirmação; recusa preserva sessão/conteúdo; formulário inalterado não gera pergunta duplicada. A comparação considera valores atuais dos descendentes, seleção/checked e conteúdo editável, sem armazenar nem registrar conteúdo dos rascunhos.

## Caderneta PDF — CAB-01..06 (04/11/2026)

Contrato: `CABECALHO_CADERNETA_SPEC.md`. Novo teste: `tests/integration/caderneta_cabecalho.test.js` (6 cenários). Medido com jsPDF real e fonte impressa: metadados completos sem colisão, margens de 12 mm, faixa/tabela com folga (4 mm e 6 mm), cabeçalho dinâmico, paginação/assinaturas com 45 alunos, notas/ausência/zero preservados e turma vazia sem mutação. RED inicial observado com 3 falhas geométricas (colisão horizontal de 32,48 mm, extravasamento em 594,52 mm e início fixo da tabela em y=38); GREEN com 6/6 aprovados. Regressões PDF: 25/25 em 6 arquivos; suíte completa: **1.176 testes em 259 arquivos aprovados** (1.170 preexistentes intocados + 6 novos); lint de `caderneta-export.js` exit 0; build de produção exit 0. Três PDFs reais sintéticos renderizados e inspecionados (6 páginas PNG) em `docs/evidencias/2026-11-04-caderneta-cabecalho/`. Revisão pendente neste chat.


CAB-REV-01 — revisão própria e autorização: o usuário autorizou exclusivamente corrigir a criação do relógio no teste novo para horário civil local (`new Date(2026, 10, 4, 14, 35, 0)`). Nenhuma asserção alterada. Validação após ajuste: **6/6 em UTC** e **1.176 testes/259 arquivos em America/Belem**, todos aprovados. Build/lint da implementação de produção aprovados na revisão. Detalhes: `docs/analises/2026-11-04-revisao-antigravity-caderneta.md`.

## Revisão ao Vivo — RV-01..11 (04/11/2026)

RV-REV-02: novos `tests/unit/components/revisao/RevisaoPreparacaoIndependente.test.jsx` e `tests/contract/revisao_edicao_regional.test.js` cobrem dados desconhecidos/duplicados, duração sem truncamento, fontes oficiais, conteúdo mínimo, confirmações estritas e classificação regional de 2025. Testes recebidos desta segunda execução permanecem intactos. RED antes das correções.

RV-REV-01: regressões novas em `tests/unit/components/revisao/RevisaoEntregaRevisao.test.jsx` (imagens por arquivo/ID, atraso de callbacks, nova sincronização após zero, conexão desconhecida e pontuação não inventada) e `tests/contract/revisao_acervo_revisao.test.js` (modalidade compartilhada e dia de Linguagens). Arquivos entregues pelos dois agentes devem permanecer byte a byte preservados.

Revisão independente concluída: 15 regressões complementares, suíte de 1.221 testes/265 arquivos aprovada, lint dos componentes e build exit 0. Usuário autorizou exclusivamente alterar o limite impresso 90→180 no teste do acervo; comparação reversa confirma que as demais verificações recebidas ficaram intactas. Evidência em `docs/analises/2026-11-04-revisao-entregas-aulao.md`. Módulo ao vivo e capacidade continuam pendentes. Próxima frente visual: novos `RevisaoPreparacao.test.jsx` e `RevisaoConferencia.test.jsx` para seleção ordenada/validações/filtros e aprovação docente explícita; ainda não executados.

Contrato: `REVISAO_AO_VIVO_SPEC.md`, seção 6. Testes ainda não executados nem implementados nesta etapa de planejamento. Acervo: novo `tests/contract/revisao_acervo.test.js` (RV-01/02). UI: novos `tests/unit/components/revisao/RevisaoFluxo.test.jsx`, `RevisaoAluno.test.jsx`, `RevisaoProjecao.test.jsx` (RV-03/04/05/10). Domínio/integração/contratos: novos `tests/unit/revisao_*.test.js`, `tests/integration/revisao_service.test.js`, `revisao_concorrencia.test.js`, `tests/contract/revisao_api.test.js` (RV-06/07/08). RV-09 exige ensaio de capacidade do transporte real, não mocks; RV-11 exige regressões completas antes da publicação funcional. TDD e preservação de todos os testes existentes obrigatórios. Nenhuma capacidade, completude do acervo ou funcionamento ao vivo declarados por este plano.

RV-REV-02 — resultado independente: 13 regressões RED→GREEN; 1.254 testes em 269 arquivos aprovados em cópia isolada da entrega (2 workers), lint dos componentes/domínio e build webpack exit 0. Dois testes externos de preparação/conferência preservados. Acervo com 48 questões em rascunho; correção regional D3 sem renomear IDs. O visual vibrante concorrente e o backend ao vivo não integram esta aprovação. Evidências em `docs/analises/2026-11-04-revisao-segunda-entrega-aulao.md`.

RV-REV-03: testes independentes `RevisaoVisualIndependente.test.jsx` e `revisao_visual_contraste_independente.test.js`: exports padrão preservados, código de sala não inventado, destaque por posição incluindo empates, movimento reduzido abrangente e contraste com transparências/hover. Quatro regressões de componente e uma de contraste reproduzidas RED antes das correções; testes recebidos preservados. Verificação de largura em navegador inclui nomes longos.

### Manutenção — lint e inicialização de componentes (05/11/2026)

- LINT-01: os sete arquivos com erros históricos aprovam as regras existentes do ESLint, sem desativar regras ou adicionar supressões.
- LINT-02: formulários de questão/IA recebem a configuração atual antes de exibir campos; trocar a origem ou reabrir reinicia os campos previstos, sem perder edição por mera renderização do pai.
- LINT-03: seletor de turma acompanha a seleção externa e recebe turmas carregadas depois; lista e importação permanecem associadas à turma atual.
- LINT-04: banco PEI preserva o rascunho manual ao fechar/reabrir; respostas atrasadas de outra conta ou repositório não substituem os alunos atuais.
- LINT-05: inicialização do perfil aguarda dados externos, encerra carregamento em falha e ignora respostas após desmontagem/logout/troca de sessão; nenhuma alteração na política de planos, permissões ou notas.
- LINT-06: restauração dos vínculos do aluno e detecção de voz respeitam hidratação; conteúdo inválido no armazenamento não quebra a página.

### Revisão ao Vivo — integração (RV-INT, 05/11/2026)

- RV-INT-01: transições válidas, revisão e rodada esperadas, prazo servidor, empate sem bônus.
- RV-INT-02: professor proprietário; aluno com cookie, vínculo/cadastro atual e roster; revogação e CSRF negados.
- RV-INT-03: nenhuma questão futura/gabarito antecipado/identidade sensível nos DTOs; catálogo/imagens privados, caminhos inválidos negados.
- RV-INT-04: recibo idempotente e resposta imutável; rajadas não duplicam pontos; resposta tardia e contexto antigo sem efeito.
- RV-INT-05: SSE libera listeners/timers no cancelamento, reconecta e retoma recibo; controlador invalida requisições antigas e retry preserva alternativa.
- RV-INT-06: revisão docente vinculada ao hash, quatro confirmações, dados corrigidos congelados; rascunhos não são elegíveis.
- RV-INT-07: acesso pelo Hub/Portal, fluxos completos e projeção; ensaio isolado progressivo em duas instâncias com métricas e limites explícitos.

RV-INT-03/06 complementares: `revisao_imagem_congelada.test.js` e `revisao_http_imagem_congelada.test.js` reproduzem RED antes da proteção de hash/fase final; `revisao_fluxo_http.test.js` combina autenticação/sessão HMAC, serviço, handler e recibo SSE no fluxo pedagógico completo. Inspeção do manifesto NFT de produção deve confirmar acervo integral privado e ausência de `.env`, chave administrativa, arquivos de documentação/configuração e acervo nos chunks clientes. Ensaio real Firestore isolado: adaptador, capacidade/idempotência e níveis progressivos de 25/50/100 participantes, sem escritas de produção.

RV-RUNTIME-01: carregar o SDK Firebase Auth real em processo isolado reproduz ERR_REQUIRE_ESM com require(esm) desabilitado e passa com a opção oficial habilitada. Smoke de produção deve receber 401 JSON privado para catálogo sem sessão ou token inválido, em vez de HTML 500 anterior ao handler.

### Revisão temática — RT (05/11/2026, planejamento aprovado)

Contrato: `REVISAO_TEMATICA_SPEC.md`. RT-T01/02: novo `tests/contract/revisao_tematico_acervo.test.js`; RT-T03/04/05/06: novos `TematicoPreparacao.test.jsx` e `tests/unit/revisao_tematico.test.js`; RT-T07/11/12: novos `revisao_tematico_servidor.test.js` e `revisao_tematico_servico.test.js`; RT-T08/09/10: novos `TematicoApresentacao.test.jsx`, `TematicoConferencia.test.jsx` e testes de integração dos controladores. Os arquivos estão planejados, não implementados nem aprovados nesta etapa. Preservar todos os testes atuais; fonte de verdade e IDs explícitos impedem classificar por substring ou selecionar questões externas. Cada entrega exige RED→GREEN; revisão pedagógica não é comprovada apenas por esquema, contagem ou teste de extensão do texto.

RT — revisão/integracão: regressões novas `TematicoRevisaoIndependente`, `TematicoIntegracao`, `TematicoPodio`, `revisao_tematico_cobertura_independente`, `revisao_tematico_integridade`, `revisao_tematico_cobertura_api`; serviço/HTTP/servidor/domínio nos arquivos temáticos correspondentes. `revisao_tematico_firestore` executa em emulador local e usa somente material sintético: aula completa antes das perguntas, dois clientes, CAS, prazo individual e recibo persistido. Não modificar testes recebidos para aprovar entrega.

RT-VIS-01 (planejado): novo `tests/contract/revisao_tematico_exemplos_visuais.test.js`, RED nas aulas hoje sem recursos, depois validação das 34 aulas com exemplos visuais comentados, recursos locais existentes/seguros, MIME, referências/alt/créditos/fontes e status rascunho. Somente conferência editorial/visual real avalia adequação e precisão; regex/comprimento não provam qualidade. Pacote ainda pendente, nenhum teste atual alterado.

RT-VIS-02: novos `tests/contract/revisao_exemplos_atribuicao.test.js` e `tests/unit/components/revisao/ExemplosAtribuicao.test.jsx` reproduzem perda de crédito/links no DTO, legenda histórica incorreta e ausência de atribuição/ampliação no bloco. RED observado antes das correções; testes recebidos preservados. Não confundir domínio público da escultura com licença da fotografia.

RT-VIS-03: `tests/contract/revisao_bundle_privacidade.test.js` distingue palavras genéricas legítimas da interface de IDs reais de questões e corpos privados de aulas, inclusive strings escapadas. Substitui o falso positivo por nome de aula na checagem de pacote, sem retirar o rastreamento de arquivos locais/credenciais ou de acervo privado.

RT-IMG-LOAD-01 (05/11/2026): regressão de conferência das 34 aulas deve renderizar as 38 imagens pelas URLs autorizadas, sem placeholder quando há referência válida. RT-IMG-LOAD-02: obter aula autenticada, receber cookie de mídia assinado e ler as imagens originais pela rota protegida com MIME/bytes válidos; sem cookie, negar. Reprodução motivada por capturas reais: ConferirConteudoTematico não repassava `conteudo.imagens` ao bloco.

### Edição de sala do Aulão — ED-01..04 (concluído em 05/11/2026)

Contrato em `REVISAO_EDICAO_SALA_SPEC.md`. Implementação e testes automatizados:
- `tests/integration/revisao_edicao_sala.test.js`:
  - **ED-01:** formulário com valores reais; editar e reabrir com mesmo código, link, id, dono e criação; nova configuração refletida na publicação de espera sem expor respostas nem gabarito; incremento único de revisão (`revisao: 2`).
  - **ED-02:** proprietário apenas; aluno e outro docente rejeitados com 403; nenhum material privado exposto (sem gabarito, sem explicações, sem nomes de participantes).
  - **ED-03:** início concorrente (409 após início da sala), versão antiga/desatualizada (409) e troca de turmas após entrada de participantes bloqueada (409); alteração de título e tempos na espera com participantes permitida.
  - **ED-04:** rejeição com 422 para questões incompatíveis/fora do tema, tempos inválidos e turma arquivada; preservação integral de salas legadas v1 sem migração forçada e preservação do material congelado que não mudou.
- `tests/contract/revisao_edicao_http.test.js`:
  - Contrato HTTP de `GET /api/revisao/salas/{codigo}/edicao` e `POST /api/revisao/salas/{codigo}/edicao` com despacho seguro para `service.obterEdicao` e `service.editar`, bloqueio de acesso a alunos (403) e validação de métodos.
- `tests/unit/components/revisao/RevisaoEdicaoSala.test.jsx`:
  - Interface em `IntegracaoPreparacao`: botão "Editar sala" visível apenas para salas em espera, carregamento de dados com pré-preenchimento do formulário de preparação, salvamento e redirecionamento, e tratamento de conflito 409 com preservação do rascunho e botão de recarga sem sobrescrita automática.
- **ED-05:** adicionar, manter e remover questões na mesma edição, com a restrição do Firestore de que leituras precedem escritas.
- **ED-06:** alterar o tempo padrão preserva tempos individuais e atualiza as questões que herdam o padrão.

### Controles do aulão
- Verificar início só com questões, troca de assunto, ajuste de prazo expirado com resposta preservada, reinício transacional e rejeição de recibo antigo em `tests/integration/revisao_controles_sala.test.js`.
- Verificar envio das ações e confirmação de reinício no telão em `tests/unit/components/revisao/ControlesSala.test.jsx`.


### Aula Gamificada — Imersão Audiovisual e Variedade de Cenas (`specs/AULA_GAMIFICADA_IMERSAO_SPEC.md`)
Arquivo: `tests/unit/components/aula-gamificada/ImersaoAudiovisual.test.jsx`
- [x] **IMERSAO-01 (Catálogo e integridade de mídia):** Todos os 7 jogos (`herois`, `tabuleiro`, `quiz`, `memoria`, `associacao`, `ordenacao`, `equipes`) possuem cobertura completa de cenas sem placeholders, com alternativa estática e todos os arquivos locais existentes em `frontend/public/aula-gamificada/`. Heróis contempla >=3 acertos, >=3 erros, >=2 novas tentativas e >=2 celebrações finais; os outros 6 jogos contemplam >=2 acertos, >=2 erros/retentativas, >=2 vitórias/finalizações, >=1 espera e >=1 desafio.
- [x] **IMERSAO-02 (Seleção sem repetição consecutiva e estabilidade):** `selecionarCenaSemRepeticao` devolve sempre a mesma cena para o mesmo `eventoId` (rerender/recibo duplicado/reconexão), evita repetir consecutivamente a mesma cena quando há alternativas, e nunca promove erro/nova tentativa a vitória.
- [x] **IMERSAO-03 (Motor de áudio, desbloqueio e preferências):** Gerenciador único inicia com música e efeitos habilitados nas salas reais, desbloqueia por gesto real, trata rejeição de autoplay exibindo `"Toque para ativar o som"` honestamente, persiste mute/volume em `localStorage` sem religar preferência silenciada, suspende em aba oculta (`visibilitychange`), libera recursos no `unmount` e evita disparo repetido no polling.
- [x] **IMERSAO-04 (Palco Heróis e acessibilidade):** Palco de Heróis ampliado em breakpoints desktop/telão e celular com `object-contain`, alternativa estática quando `reduzirAnimacao` ou `prefers-reduced-motion` está ativo, e preservação da imagem didática da questão sem antecipar gabarito.
- [x] **IMERSAO-05 (Integração real dos 7 jogos):** `SalaAlunoView`, `SalaDocenteView` e `AcessoAlunoView` integram o `ProvedorAudiovisualSala` com um único controlador de áudio por página/aparelho, áudio ligado por padrão e sem quebrar o comportamento isolado legado de `HeroisTabuleiroUI.test.jsx`.


### Aula Gamificada — Capas no Catálogo e Formatos de Disputa (`specs/AULA_GAMIFICADA_CATALOGO_DISPUTAS_SPEC.md`)
Arquivos: `tests/unit/aula_gamificada_disputas.test.js`, `tests/unit/components/aula-gamificada/CatalogoDisputasUI.test.jsx`
- [x] **DISPUTA-01 (Matriz de compatibilidade e legado):** Validação no domínio, serviço e catálogo HTTP de `formatoParticipacao` (`individual`, `duelo`, `grupos`) e `modoRespostaGrupo` (`individual`, `compartilhada`) para todos os 7 jogos; salas legadas sem os campos preservam comportamento original.
- [x] **DISPUTA-02 (Duelo 1×1):** Exige exatamente 2 alunos distintos com IDs SHA-256 de produção; nega acesso a terceiro aluno (`403`); não marca os demais alunos da turma como ausentes com zero; Tabuleiro em duelo cria dois peões individuais.
- [x] **DISPUTA-03 (Grupos — resposta individual vs compartilhada):** Em `compartilhada`, somente o representante autorizado envia (`403` para outro integrante); alteração auditável de representante pelo professor preserva tentativas, prazo e pontuação; Heróis limita a 2 tentativas do grupo; Tabuleiro avança pela regra da rodada sem maioria; Memória reflete progresso compartilhado sem vazar cartas fechadas; reenvio idempotente/concorrente não duplica tentativas.
- [x] **DISPUTA-04 (Avaliação coletiva vs individual e exportação):** Em resposta compartilhada avaliativa, exige `criterioColetivo` (`somente_relatorio` ou `atribuir_presentes`); confirmação explícita de presença pelo professor; ausentes não herdam nota; relatório e CSV identificam origem coletiva.
- [x] **DISPUTA-05 (Catálogo e Preparar Sala UI):** 7 capas SVG 16:9 distintas em `public/aula-gamificada/catalogo/`, miniaturas no seletor de `PrepararSala`, badges de disputa, seletor de duelo/grupos/representante/critério coletivo e preservação de `Preparar sala`, `Gerar IA` e `Manual`.
- **RECONCILIACAO-UI:** `tests/regression/aula_gamificada_reconciliacao_interface.test.jsx` cobre o fluxo real relatório → prévia → confirmação → cliente HTTP: retirada de nota anterior somente com autorização explícita e revisão do Diário, aviso de pendências remanescentes e autorização renovada a cada prévia.
- **CAPAS-REALISTAS-01:** `tests/unit/aula_gamificada_capas_realistas.test.js` verifica as sete capas: imagem raster incorporada e decodificável, resolução mínima de 600×320, proporção 16:9, arquivo inferior a 500 KB e ausência de dependência externa. Mantém as URLs e os testes existentes do catálogo.

### Natação e Acerte ou Perde (`specs/AULA_GAMIFICADA_NATACAO_ACERTE_SPEC.md`)
- **NAT-01:** progresso proporcional por equipe, individual/duelo, cinco trechos, empate e consolidação única ao revelar; sem vazamento antes do feedback.
- **ACERTE-01:** múltipla escolha e resposta aberta, gabarito privado, julgamento docente auditável, pendências bloqueiam finalização, bônus não altera aproveitamento/nota.
- **NAT-ACERTE-UI:** nove jogos com capas, fluxo manual/IA, tela de aluno/telão, controle de tempo e acessibilidade.
- **NAT-ACERTE-REVISAO:** regressões cobrem progresso versus pontos em grupos, três avanços de 1/3, empate de 0.1+0.2 versus 0.3, pontos do recibo somente após revelação, modelo no telão somente após revelar e transações com leitura antes de escrita.

### Revisão autônoma / plataforma 2D (`specs/REVISAO_AUTONOMA_PLATAFORMA_SPEC.md`)
- **LIVRE-01:** física determinística com movimento, salto, colisão e respawn, independente de notas e pontuação de aprendizagem.
- **LIVRE-02:** publicação explícita por turma; vínculo ativo, isolamento por login e nenhum gabarito futuro no catálogo/sessão.
- **LIVRE-03:** resposta/avanço idempotentes e versionados, snapshot privado, retomada do feedback e histórico limitado, revisão dos erros.
- **LIVRE-04:** HTTP autenticado/mesma origem, UI com teclado/toque e modo acessível; salas e Diário preservados.

### Revisão autônoma V2 — desafios no percurso (`specs/REVISAO_AUTONOMA_V2_CONTRATO.md`)
- **LIVRE-V2-01 (unit/domínio):** percurso 4.500–6.500 px, estrelas alcançáveis por bot físico, checkpoints distribuídos; opções de configuração conforme disponibilidade; V1 intacto.
- **LIVRE-V2-02 (integration):** perguntas por estrela e portal, ordem livre, pontos 100 uma vez, erro sem bônus, confirmação, portal bloqueado/liberado, retomada, configuração insuficiente, V1 compatível.
- **LIVRE-V2-03 (integration):** requestId com payload diferente, concorrência por revisão, isolamento entre alunos, privacidade de gabaritos futuros, retirada de liberação, nenhuma escrita em notas, limite de bytes.
- **LIVRE-V2-04 (componentes):** controles separados e multitoque, teclado em campos, fullscreen/orientation negados, pausa, overlay, chave do Canvas por fase.
- **LIVRE-V2-05 (áudio/feedback):** um controlador por aparelho, autoplay bloqueado, mute preservado, idempotência do feedback, nove modalidades + autônomo sem décima modalidade.

- **AUDIO-MOBILE-01:** iPhone `interrupted` retoma no gesto; falha permanece visível; reprodução de mídia começa antes de aguardar `resume`; interrupções posteriores reexibem ativação. Regressão: `tests/unit/audio_mobile_desbloqueio.test.js`.

- **PDF-CICLO-01:** extração digital/escaneada libera `PDFDocumentLoadingTask` (API PDF.js 6); sucesso não se perde na limpeza; falha de carregamento ou de extração também libera tarefa. Regressão: `tests/unit/pdf_extracao_ciclo_vida.test.js`.

- **LIVRE-SELECAO-01:** rótulo Arte preserva valor legado; conteúdo único e dificuldade independente, níveis disponíveis, quantidade/configuração por seleção, origem explícita entre professores, reset e invalidação após atualização de catálogo. Testes: `SelecaoConteudo.test.jsx`. Ajuste apenas dos seletores antigos autorizado pelo usuário em 24/11/2026.

### Aula Gamificada unificada
- **GAME-UNICO-01:** uma entrada por público, três áreas, rotas de atalhos preservadas.
- **GAME-SOLO-01:** nove modalidades criam sessões schema 3 com conteúdo compatível; pares/ordenação liberados explicitamente, abertas recusadas; V1/V2 inalterados.
- **GAME-SOLO-02:** ações corrigidas no servidor, estados por modalidade, feedback/retomada/histórico e conclusão sem comandos docentes.
- **GAME-SOLO-03:** gabaritos/faces/futuros privados, vínculo revalidado, isolamento, idempotência de ações, conflito e rejeição de envio malformado sem escrita em notas.
- **GAME-SALA-01:** plataforma em sala apresenta percurso e portal para a questão corrente, respeita fase/comandos/revisão/permissões de Quiz; nove modalidades antigas intactas.

- **AVENTURA-AVATAR-01:** seis fases/24 questões com validação de disponibilidade; primeira estrela visível no layout novo e layout antigo preservado; oito avatares originais locais, seleção/snapshot/retomada, rejeição de ID inválido, renderer sem mudar física. Autorizada em 24/11/2026 somente adaptação de expectativas antigas dos limites/configurações.

## Slides explicativos da Revisão interativa
Mapeamento SLIDE-01–04: `REVISAO_SLIDES_EXPLICATIVOS_SPEC.md`. Novos testes de manifesto/mídias, domínio e integração de etapas sincronizadas e componentes de apresentação.

- SLIDE-V2: curadoria por 304 blocos, música regional sem imagem/observações incongruentes, conexões próprias e texto animado acessível, sincronização/reduced motion preservados.

## Resgate do Rio — investigação 2D (2026-11-25)
- `tests/integration/resgate_rio_backend.test.js`: experiência Quiz válida, mínimo de questões, projeção sala/solo, checkpoint/histórico e pontuação existente; sem gabaritos futuros.
- `tests/unit/dominio/resgate/expedicao.test.js`: três missões, interação próxima, inventário sem duplicação ou pontos e travessia pela ponte.
- `tests/unit/components/aula-gamificada/ResgateRio.test.jsx`: pistas liberam desafio, alternativa acessível, checkpoint e feedback confirmado.

## Planejamento vinculado à Aula Gamificada (2026-11-25)
- `tests/integration/planejamento_aula_game.test.js`: persistência privada, autorização docente, turmas/questões próprias, revisão/idempotência, limite100, snapshots imutáveis e projeção sem vazamento ao aluno.
- `tests/unit/components/aula-gamificada/PlanejarAula.test.jsx`: reabrir/salvar, bloquear continuação com edições não salvas, descartar rascunho e remover turmas indisponíveis.
- `tests/unit/components/aula-gamificada/PlanejamentoVinculoUI.test.jsx`: prefill do gerador, preparação com planoId/revisão e roteiro por questão.

## Módulo Planejamento independente (2026-11-25)
- `tests/integration/modulo_planejamento_regular.test.js`: regular sem jogo, períodos sem minutos fictícios, contexto/limites, legado e barreira regular→sala; Quiz avulso preservado.
- `tests/unit/components/planejamento/Modelos.test.js`: integridade100/10, modelos por escala e separação regular/gamificado.
- `tests/unit/components/planejamento/ModuloPlanejamento.test.jsx`: salvamento semestral, biblioteca, acesso docente e jogo avulso.
- `tests/unit/components/planejamento/EntradaJogoPrivada.test.jsx`: URL autorizada, plano alheio/regular recusado e troca de conta durante carregamento.

## Reaproveitar regular como gamificado (2026-11-25)
- `tests/unit/dominio/reutilizar_plano.test.js` e `reutilizar_plano_duracao_minima.test.js`: cópia completa/parcial, contexto/textos, formatos, minutos inteiros/soma e ausência de identidade compartilhada.
- `tests/integration/reutilizar_planejamento.test.js`: origem privada/verificada, revisão, original imutável, edição independente e repetição após alteração da fonte.
- `tests/unit/components/planejamento/ReutilizarPlanejamento.test.jsx`: seleção, confirmação, falha incerta e pedido estável.
- `ModuloReaproveitamento.test.jsx` e `GeradorPlanoExtenso.test.jsx`: navegação e reabertura da cópia, original listado, conteúdo integral e recorte compatível com geração.

## Cards do Hub — Planejamento (2026-11-25)
- `tests/unit/components/dashboard/OrdemCardsPlanejamento.test.jsx`: renderiza grade com Planejamento, Diário e Horário nos três primeiros lugares, mesmo card, navegação e banner de Aula Gamificada preservados.

## Abrangência × duração no Planejamento (2026-11-25)
- `tests/unit/components/planejamento/AbrangenciaDuracao.test.js`: tabelas de duração por abrangência, `criarRascunho` nas duas abrangências (inclusive quinzena e mês), derivação de leitura do legado, rejeição de duração incompatível e manutenção de `abrangencia` ausente em plano antigo.
- `tests/integration/planejamento_abrangencia_duracao.test.js`: persistência de planejamento da disciplina e de plano de conteúdo em todas as durações, regular/gamificado independentes, legado sem reclassificação automática, recusa de planejamento da disciplina na criação de sala.
- `tests/unit/dominio/derivar_plano_conteudo.test.js`: derivação de recorte, preservação de contexto e turmas, origem `finalidade: conteudo`, minutos somados na aula derivada, recusa de fonte que não é planejamento da disciplina.
- `tests/integration/planejamento_abrangencia_duracao.test.js`: também cobre origem verificada, original imutável, metadados preenchidos pelo servidor e recusa de conversão do derivado em planejamento.
- `tests/unit/components/planejamento/DerivarPlanoConteudo.test.jsx`: seleção do planejamento, recorte, duração/tipo e criação do novo plano.
- `tests/unit/components/planejamento/DuasOpcoesUI.test.jsx`: tela inicial separa as duas abrangências, inicia cada uma e mantém jogo avulso e gamificação do regular.

### Revisão da entrega de abrangência e duração (25/11/2026)
- Novas regressões: currículo por período persiste/imprime; derivação utiliza apenas conteúdos/objetivos selecionados; gamificação preserva abrangência e novas durações; legado continua executável; origem privada, revisão, idempotência e imutabilidade preservadas.
- Interface: editar conteúdos distintos por período, reabrir sem perdas, impedir link direto de planejamento da disciplina para jogo e preservar seleção de tipo da etapa derivada.

- `RevisaoAbrangencia.test.jsx`, `EntradaDisciplina.test.jsx` e `planejamento_revisao_abrangencia.test.js`: oito regressões reproduzidas antes das correções, campos curriculares, legado, gamificação, entrada direta, privacidade, revisão concorrente, imutabilidade e repetição idempotente.

## Planejamento anual integrado (25/11/2026)
Mapeamento: `PLANEJAMENTO_ANUAL_INTEGRADO_SPEC.md`. Testes novos cobrem catálogo de conteúdos anuais, aplicação do recorte, raiz e revisão privadas, obrigatoriedade para novos planos menores, preservação na derivação/gamificação, legado, UI de seleção e jogo avulso. Usuário autorizou adaptar somente testes que iniciavam planos menores sem origem anual.

## Importação do planejamento anual (25/11/2026)
Contrato em `IMPORTACAO_PLANEJAMENTO_ANUAL_SPEC.md`. Novos testes: `importacao_anual_ia.test.js` (limites, literalidade, quatro períodos, metadados descartados), `importacao_anual_http.test.js` (docente/origem/BYOK/provedor/modelo/no-store e nenhuma persistência), `ImportarAnualIA.test.jsx` (leitura, revisão explícita, conexão e resposta tardia por conta), `ImportacaoAnualModulo.test.jsx` (rascunho protegido, descarte e salvamento explícito). Testes anteriores preservados.

- `PlanoConfirmadoInicial.test.jsx` (26/11): versão recém-confirmada abre sem GET redundante; edição posterior mantém controle de revisão.
# Estúdio Pedagógico (26/11/2026)

Contrato: `ESTUDIO_PEDAGOGICO_SPEC.md`. Testes novos em `tests/unit/recursos-visuais/` e `tests/integration/recursos_visuais.test.js`: cena/limites/modelos, round-trip com imagens, contas isoladas, vínculo privado, revisão concorrente, repetição, Storage indisponível, duplicação, exclusão, origem HTTP e rascunho da interface. Nenhum teste anterior alterado.
# Estúdio de Apresentações — Gemini gratuito (26/11/2026)

Contrato `PRESENTATION_STUDIO_SPEC.md`. Novos testes em `tests/unit/apresentacoes/` (domínio, gateway, HTTP/aplicação, IndexedDB e exportações) e `tests/unit/components/Apresentacoes*.test.jsx`: schema tipado/limites, roteiro, edição, import/export, IA sem fallback, credencial não persistida, autenticação/origem/limites, plano privado, falha/cota e rascunho, revisão local/UID, player/etapas/notas e voz. Testes antigos preservados. Validação final: suíte completa, lint, build e capturas sintéticas; manter local.

Complemento de usabilidade: `ApresentacoesFormulario.test.jsx` cobre PDF visível/nome/status/texto, falha sem material anterior, séries e sugestões locais aditivas. `apresentacoes/formulario.test.js` cobre sugestões puras/adequação da série; `apresentacoes/modelos_mensagens.test.js` cobre modelo manual, bloqueio de modelos fora do catálogo e HTTP sanitizado sem credenciais/fallback. Não alterar seletores dos testes existentes.

Material extenso: testes novos `apresentacoes/material_extenso.test.js` e `components/ApresentacoesMaterialExtenso.test.jsx`: divisão local sem perder caracteres, limites Unicode, escolha explícita de parte, preservação de edição, revisão renovada e pedido contendo somente o trecho selecionado. Sem alterar testes existentes nem ampliar orçamento de IA.

Diagnóstico de geração: novo `apresentacoes/timeout.test.js` cobre Flash-Lite padrão, preservação de escolha explícita, distinção de timeout/rede/cancelamento e ausência de retry/segredos.

Diagnóstico HTTP 400: ler no máximo 16 KiB da resposta de erro e traduzir somente causas reconhecidas (schema, parâmetro, chave ou região) para mensagens fixas. Nunca devolver texto bruto, chave ou material; sem repetição automática.

HTTP 400: `apresentacoes/diagnostico400.test.js` cobre tradução fixa, sigilo, leitura limitada e chamada única; `apresentacoes/schema_compacto.test.js` verifica remoção de restrições combinatórias do transporte e preservação do schema de domínio. Validação real também confirmou seis slides gerados/salvos no navegador.

## Segurança V3 — correções antes da integração curricular
Contrato `SEGURANCA_V3_SPEC.md`. Novo teste `contract/seguranca_dependencias_v3.test.js`: valida versões resolvidas corrigidas de Next/PDF.js/DOMPurify/Tiptap/Sharp/Zod/gRPC/PostCSS, alinhamento Next/lint, exclusão de happy-dom sem uso e distribuição oficial de SheetJS. Preservar regressões existentes; validar suite e build após atualização.

Segurança V3 — `integration/boletim_isolamento_notas_v3.test.js`: documento legado contendo colegas nunca sai integral no boletim; preservar zeros, configuração, atividades e recuperação própria. Testes novos de projeção cobrem não mutação e ausência de nota própria.

Segurança V3 — `integration/publicacao_autenticacao_v3.test.js`: Bearer ausente/inválido/expirado/revogado e UID forjado falham antes de I/O; Firebase verifica revogação; nenhum erro privado exposto.

Segurança V3 — revisão independente: `integration/sincronizacao_notas_privadas_v3.test.js` reproduz merge recursivo de documento legado e exige substituição atômica de bimestres sem colegas. Usuário autorizou somente adaptar os dois imports internos de Sharp à entrada pública (`revisao_slides_visuais` e `imagens_adaptadas_v2`); todas as verificações preservadas.

Segurança V3 — autorização recebida: adaptar somente autenticação simulada de `diario_publicacao_recorte.test.js` e `publicacao_aprovacao_semestral.test.js`. Firebase Admin simulado aceita exclusivamente o token sintético e retorna UID do professor da fixture; todas as verificações de notas, máscaras, períodos e recuperação permanecem. Testes dedicados continuam recusando tokens inválidos/revogados e UID divergente.

Segurança V3 2A: novos testes de caminho privado e composição de notas legadas/novas no Portal, prevalência de zero, documento anual completo, sem fallback em erro privado e sem I/O para vínculo inválido; emulador isolado testa GET/list/create/update/delete entre duas contas e prefixos semelhantes. Escritores cobertos pelo contrato de caminhos e regressões de publicação/sincronização preservadas.

Segurança 2A — `notas_escritores_parciais_v3.test.js` reproduz os dois achados independentes: sincronização individual preserva período não enviado; primeiro simulado privado mantém atividades/configuração/notas do Diário. `diario_notas_limpeza_privada_v3` cobre remoção explícita sem ressurreição de períodos e recuperação. Autorização restrita recebida para o simulador de máscaras; verificações antigas permanecem.

Segurança 2B: novos testes do serviço de registro com store transacional em memória, identidade imutável, conflito sem nome alheio, roster privado obrigatório, UID/caminho, concorrência, homônimos, vínculo/contexto preservados e limpeza própria. Transporte HTTP: Bearer docente/revogação/origem/limites/no-store; cliente: troca de conta/cancelamento e nenhum acesso global SDK. Emulador: identidade sem enumeração/escrita SDK, leitura com vínculo próprio, vínculos sem transferência/UID forjado, notas privadas mantidas.

Registro 2B: `registro_indice_privado_v3` reproduz interferência com501 documentos forjados; `registro_paginacao_revogacao_v3` cobre600 acessos/listagem/limpeza e revogação de turma/aluno legado sem IDs; `registro_contexto_redacao_v3` impede desativar proteção pelo corpo; `registro_firestore_transacao_v3` valida concorrência e índice no emulador real (executado separadamente com host local explícito). `logins_firestore_isolamento_v3.mjs` e `indice_acesso_firestore_v3.mjs` cobrem regras reais; nenhum teste antigo de regras alterado. Simuladores autorizados dos fluxos de publicação e redação adaptados; asserções preservadas.

## AU — Assistência compartilhada de IA (26/11/2026)
- AU-01/02/05: patches allowlist, limites do domínio, aplicação seletiva e descarte por mudança de conta/contexto/campo; teste novo `tests/unit/assistencia_ia_piloto.test.js`.
- AU-03/04/06/12: projeção mínima, autenticação docente, origem e corpo limitados, gate contratual fechado antes do provedor, saída estruturada sem retry; `tests/integration/assistencia_ia_http.test.js`.
- AU-07: configuração ativa por conta/sessão, sem reutilização global/remota automática, sem nova persistência de segredo no Firestore; `tests/unit/ai_config_conta_v3.test.js` e testes DOM de troca de sessão.
- AU-09/10: prévia acessível, aplicar seletivamente no rascunho e preservar edição concorrente; `tests/unit/components/planejamento/AssistenciaPlano.test.jsx`.
- Gate IA-03 impede chamada real desta nova capacidade. Testes usam identidade/gateway injetados; não demonstram validação contratual nem disponibilidade real do modelo.
- AU-07 complementar: `tests/unit/sessao_ia_cliente_v3.test.js` testa principal explícito e namespaces Firebase/Django; `tests/unit/components/ModalIAContaV3.test.jsx` testa draft, retorno tardio e reabertura do modal.
- Adaptação autorizada em 27/11/2026: somente o cenário de obtenção implícita BYOK em `redacao_extracao_imagem.test.js` passa a simular sessão e conta confirmada. Cinco verificações originais de transcrição/headers/media type e todo o restante do arquivo preservados; 16 testes aprovados. Não reintroduzir chave global.

### AU — Evolução do Piloto: Destinos, Travas, Confirmação e Preenchimento de Vazios (27/11/2026)
- [x] **AU-13 (Domínio — Destinos e travas):** `listarDestinosAssistencia` e `obterDestinosVazios` enumeram estritamente os três destinos suportados (`objetivo`, `orientacao` por etapa existente, `avaliacao`), identificando status vazio/preenchido e respeitando travas (`travas`). Destino travado rejeita geração e aplicação em `aplicarSugestao`. Testes em `tests/unit/assistencia_ia_travas.test.js`.
- [x] **AU-14 (Domínio e UI — Confirmação de substituição):** Destino com conteúdo prévio exige confirmação explícita de substituição para ser sobrescrito (`confirmarSubstituicao: false` rejeita aplicação de sugestão com erro amigável); destino vazio aplica diretamente sem barreira desnecessária. Testes em `tests/unit/assistencia_ia_travas.test.js`.
- [x] **AU-15 (UI e Acessibilidade — Seleção, travas e confirmação visual):** Painel do piloto (`AssistenciaPlano.jsx`) exibe seleção clara dos três destinos, badges de preenchido/vazio e travado/destravado, alternador de trava de campo, aviso visual e controle de confirmação quando preenchido, e preserva teclado, foco e leitores de tela sem animações forçadas. Testes em `tests/unit/components/planejamento/AssistenciaPlanoEvolucao.test.jsx`.
- [x] **AU-16 (UI e Fluxo — Preenchimento de vazios com orçamento explícito):** Modo de preenchimento de vazios lista apenas destinos vazios e destravados, requer seleção docente e informa orçamento explícito (1 chamada por destino); falha do gate (503) ou erro de rede preserva integralmente o rascunho manual sem simular respostas fictícias. Testes em `tests/unit/components/planejamento/AssistenciaPlanoEvolucao.test.jsx`.
- [x] **AU-17 (UI e Integração Real — Fila integrada com editor real):** No editor real com `onAplicar={setPlano}`, aplicar uma proposta preserva os itens restantes válidos da fila; distingue atualização local por aceite de edição externa (que invalida fila/retorno); invalida propostas dependentes se o objetivo for alterado e explica a necessidade de nova geração sem disparar chamadas automáticas; garante múltiplos aceites sequenciais e isolamento por conta. Testes em `tests/unit/components/planejamento/AssistenciaPlanoFilaIntegrada.test.jsx`.
- [x] **AU-18 (UI e Concorrência — Bloqueio de aceite durante carregamento da fila):** Enquanto `ocupado` for verdadeiro, botões de aplicação (prévia única e itens da fila) e os handlers `aplicar`/`aplicarItemFila` permanecem estritamente bloqueados contra mutações prematuras; ao concluir a última consulta pendente, o estado `ocupado` é encerrado liberando os aceites sequenciais sem travar o painel em "Consultando"; falhas parciais (ex.: 503) encerram `ocupado`, exibem erro e liberam a aplicação da prévia válida já obtida. Testes em `tests/unit/components/planejamento/AssistenciaPlanoFilaOcupada.test.jsx`.

### IA-03 B2.2 — Arquivos antes de OCR (validado localmente nos dois módulos — 28/11/2026)

- Fonte: `IA_ARQUIVOS_REVISAO_B2_2_SPEC.md`. Implementado e revisado nos uploads de redação/motivador/adaptações; correções de falha de tarja e modo documental do motivador revalidadas. Testes legados adaptados com autorização específica; preservar demais consumidores legados.
- Zero OCR antes de confirmação; cobertura integrada aos pixels reais; PDF digital curto local, PDF misto em ordem; limites/recursos; confirmação por página e transporte revisado validado antes do provedor.
- Troca de conta/arquivo, cancelamento, duplo clique e erro sem envio/aplicação obsoletos; B1/B2.1 e originais preservados. Prova de raster real obrigatória, além de mocks.
- Consumidores legados e ativação global de revisão em `/api/corrigir` permanecem decisões separadas.
- Validação final após autorização dos dois cenários antigos de upload: 2520 testes aprovados, 11 ignorados, zero falhas (exit 0). Somente uma expectativa de extrator substituída, de forma autorizada; demais cadeias de asserções preservadas conforme verificador AST em `docs/evidencias/2026-11-28-ia03-b2-2-fixtures/`.

### IA-03 B2 — Conteúdo externo revisado (B2.1/B2.2 validados no escopo local — 28/11/2026)

- [x] **Domínio puro B2.1 (`tests/unit/ia_revisao_conteudo_b2.test.js`, 4 testes):** `revisaoConteudoIA.js` implementa serialização JSON canônica independente de ordem de chaves, impressão digital determinística SHA-256 UTF-8 pura (idêntica a `node:crypto`), projeção fechada de cópia externa e opções para redação e adaptações (acoplada aos apoios funcionais B1 e isolando campo inativo de `modo`), confirmação inicialmente desmarcada, invalidação por edição de campo/opção/contexto/conta, preservação imutável da fonte original, alerta local informativo não bloqueante e prova explícita de que a declaração comprova correspondência ao snapshot (`garanteAnonimizacao: false`), nunca anonimato automático.
- [x] **Prévia, concorrência e integração nas páginas (`tests/unit/components/RevisaoConteudoIAB2.test.jsx`, 3 testes; `tests/unit/components/RevisaoConteudoB2Independente.test.jsx`, 2 testes; `tests/unit/components/RevisaoConteudoB2Concorrencia.test.jsx`, 2 testes):** `PainelRevisaoConteudoIA.jsx` integrado em `/redacao` e `/adaptacoes`: abrir/editar/cancelar com zero chamadas externas, confirmação inicial desmarcada, invalidação ao editar campo ou opção preservando cópia em memória, fechamento e liberação imediata do bloqueio `gerando`/`progressoMsg` ao trocar modo, aluno/turma, arquivo, atividade/aba ou conta com pedido em voo, propriedade por token (`operacaoEmVooRef === opAtual`) garantindo que resposta tardia da operação #1 seja descartada e **não** destrave nem sobrescreva uma nova operação #2 em andamento, bloqueio síncrono contra duplo clique, preservação de fonte e cópia em falha sem retry automático, cópia revisada apenas em memória e texto original preservado no histórico salvo. Correção manual permanece independente.
- [x] **Fronteira HTTP (`tests/integration/ia_revisao_conteudo_http_b2.test.js`, 4 testes):** `POST /api/adaptacoes/gerar` exige declaração `revisaoConteudo` válida por padrão (`exigirRevisaoConteudo: true`), rejeitando pré-provedor (`400`, `private, no-store`, sem ecoar conteúdo) ausência de revisão e divergência entre snapshot confirmado A e payload enviado B, mantendo `401` sem sessão. Em `/api/corrigir`, `criarHandlerCorrigir` valida estritamente toda requisição que envia `revisaoConteudo` (rejeitando divergência A→B em `400` e conflito com `imageBase64` em `409` antes de `callAI`); no contrato ativado (`criarHandlerCorrigir({ exigirRevisaoConteudo: true })`), rejeita ausência de revisão (`400`) e `imageBase64` direto (`409 DIRECT_IMAGE_REQUIRES_B2_2`) sem bypass. Ativação obrigatória padrão em `POST /api/corrigir` permanece documentada como bloqueio dependente da decisão de B2.2 sobre o contrato RN-73 de imagem direta (`specs/API_SPEC.md`).
- [x] **Adaptação autorizada de fixtures B2.1 (28/11/2026):** somente cliques de confirmação/envio nos dois cenários de IA de `CriacaoSegura.test.jsx` e declaração de revisão nos payloads de adaptações dos cinco arquivos HTTP listados na segunda revisão. Helper real de contrato em `tests/fixtures/revisaoConteudoIA.js`; validador não mockado. Seis arquivos/348 asserções originais preservadas conforme baseline AST em `docs/evidencias/2026-11-28-ia03-b2-1-fixtures/`; 80 testes direcionados aprovados. Suíte completa após adaptação: 2491 aprovados, 11 ignorados, zero falhas; exit 0. B2.1 aprovado localmente no alcance documentado.
- [x] **B2.2 — Domínio puro de revisão visual local (`tests/unit/ia_arquivos_revisao_b2_2.test.js`, 7 testes):** classificação preservando texto digital curto e ordem mista digital+visual, limite máximo de 10 páginas visuais, limites 7 MB imagem / 15 MB documento, conversão zoom 1.5x/2x + clamp + tamanho mínimo, criação/remoção/desfazer retângulos opacos invalidando confirmação por página e exigindo bitmap achatado atualizado, retomada parcial ignorando páginas `concluido`, e assinatura criptográfica `revisaoArquivo` (`garanteAnonimizacao: false`, rejeição de adulteração).
- [x] **B2.2 — Preparação local e achatamento (`tests/integration/ia_arquivos_preparacao_b2_2.test.js`, 6 testes):** extração DOCX/TXT local com `allowImages: false`, PDF digital curto sem OCR + `tarefa.destroy()`, rejeição >10 páginas visuais antes de renderizar canvas, preservação mista + zeragem de canvases em `liberarRecursosPreparacao`, exportação de novo bitmap achatado mesmo com 0 retângulos + retângulo opaco `#111827` + falha fechada sem contexto 2D, e conversão local HEIC sem `fetch` nem chaves IA.
- [x] **B2.2 — Handler /api/extrair revisado e orquestrador (`tests/integration/ia_ocr_revisado_b2_2.test.js`, 5 testes):** `criarHandlerExtrair({ exigirRevisaoArquivo: true })` exige `401` sem sessão e `400 requerRevisaoArquivo` pré-provedor sem ecoar imagem em ausência/adulteração; `POST /api/extrair` padrão mantém compatibilidade B3 e valida estritamente quando `revisaoArquivo` está presente; `enviarPaginasRevisadasParaOCR` recusa sem confirmação por página, respeita `AbortSignal` e só reenvia páginas pendentes após falha parcial.
- [x] **B2.2 — Painel visual, integrações e prova real de pixels (`tests/unit/components/RevisaoArquivoIAB2.test.jsx`, 5 testes; `docs/evidencias/2026-11-28-ia03-b2-2-raster/verificar-raster.mjs`):** zoom + arraste mouse/touch + desfazer + confirmação desmarcada + retomada parcial em `PainelRevisaoArquivoIA`; `/redacao` (redação e motivador) e `/adaptacoes` abrem preview com 0 chamadas externas/chaves, preservam revisão textual B2.1 após OCR, bloqueiam duplo clique, descartam resposta tardia em substituição/troca de conta e não persistem imagens em `localStorage`. Chrome headless + Sharp comprovam pixels reais `#111827` (zoom 1.5x mouse e 2x touch), EXIF Orientation=6 verticalizada (`400x600`), remoção de sentinela EXIF e novo buffer com 0 tarjas (`relatorio-pixels.json`).
- [x] **B2.2 — Correções P1 e P2 após revisão independente (`tests/unit/components/RevisaoArquivoB22FalhaTarja.test.jsx`, 1 teste intacto; `tests/integration/ia_ocr_motivador_b22_revisao.test.js`, 1 teste intacto; `tests/unit/components/RevisaoArquivoB22Correcoes.test.jsx`, 4 testes):**
  - **P1:** em `/redacao` e `/adaptacoes`, editar cobertura invalida confirmação/bitmap imediatamente antes do `await` (`estadoAchatamento: 'gerando'`, incremento de `revisaoPagina`); falha preserva retângulos, bloqueia envio/reconfirmação do bitmap anterior (`estadoAchatamento: 'erro'`) e oferece recuperação explícita (`Tentar gerar prévia achatada novamente`) antes de confirmar novo bitmap; conclusões/erros obsoletos após edição sucessiva ou troca de sessão/operação/conta são descartados pela guarda conjunta de versão + token (`revisaoArquivoEdicao.js`).
  - **P2:** `handlerExtrairOCR.js` mantém `finalidade: 'motivador'` no snapshot criptográfico, mas invoca `executarOCR` com `{ finalidade: 'documento' }`, preservando `redacao` no modo próprio sem alterar modelos/fallback.
- **Pendência B2/B3/RN-73:** `B2` NÃO está encerrado até migração dos 8 consumidores B3 inventariados em `docs/analises/2026-11-28-ia03-b2-2-conclusao.md` e decisão sobre imagem direta RN-73 em `/api/corrigir`; gate `assistencia-ia` mantido `habilitado: false`.

### IA-03 B1 — Minimização de metadados (revisado e validado localmente — 28/11/2026)

- [x] **Contrato `IA_MINIMIZACAO_B1_SPEC.md` (Redação — `tests/integration/ia_minimizacao_redacao_b1.test.js`, 5 testes):** Remoção de `{studentName}` e `{studentClass}` do `MASTER_ENEM_PROMPT` e exclusão de `studentName`, `studentClass`, `loginAluno`, `loginKey`, `alunoId` e `turmaId` da fronteira efetiva de `callAI`, do `fetch` externo e dos logs em `generateCorrection` e `POST /api/corrigir`; preservação de `essayTheme`, `motivatorText`, `text`, `depth` (3000/6000/9000 tokens), avaliação completa e parcial, imutabilidade do payload original, associação local `login`, bloqueio `401` sem sessão, isolamento por conta, sanitização de erros e registro explícito do limite de B2 (texto livre não anonimizado por B1).
- [x] **Contrato `IA_MINIMIZACAO_B1_SPEC.md` (Domínio DUA — `tests/unit/ia_apoios_pedagogicos_b1.test.js`, 3 testes):** `CATALOGO_APOIOS_FUNCIONAIS` imutável e `projetarContextoPedagogicoIA` mapeiam as 15 categorias locais para apoios funcionais genéricos sem diagnósticos, códigos, DSM-5/CID-11, nível clínico de suporte, observações do PEI, hiperfoco livre ou `"aluno"` no exemplo JSON; preservam não empobrecimento curricular (RN-31), linguagem literal/ordem direta, fracionamento, alternativas de resposta, resolução de conflito não visual para leitor de tela (suprimindo pistas exclusivamente visuais) e imutabilidade da entrada; `construirAlunoAssociacaoLocal` projeta apenas `{ nome?, necessidades }` locais.
- [x] **Contrato `IA_MINIMIZACAO_B1_SPEC.md` (Adaptações HTTP — `tests/integration/ia_minimizacao_adaptacoes_b1.test.js`, 4 testes):** `POST /api/adaptacoes/gerar` envia apenas a projeção pedagógica/funcional ao provedor externo, reconstrói `data.aluno` exclusivamente a partir da requisição autenticada (inclusive em fallback v1) ignorando identidade/metadados raiz inventados pelo modelo, preserva `versaoVisual: 2`, gabaritos, `401` sem sessão, sanitização de erro, `Cache-Control: private, no-store` e documenta o limite explícito de B2 para `conteudoBase`/`tema`.
- [x] **Contrato legado adaptado com autorização específica do usuário em 28/11/2026:** somente título e expectativas do cenário UT-20 em `tests/unit/atividades_adaptadas.test.js`; verificar ausência de diagnóstico/hiperfoco livre, presença de linguagem literal/instruções sequenciais e manter tema curricular. Trechos fora do cenário preservados byte a byte. Regressão completa após autorização: 2476 aprovados, 11 ignorados, zero falhas; exit 0.
- Textos livres/imagens/OCR não são anonimizados por B1; B2/B3/C e adequação contratual permanecem pendentes. Gate `frontend/src/app/api/assistencia-ia/route.js` mantido `habilitado: false`.

### IA-03 Pacote A — Autenticação e Fronteiras HTTP das Sete Rotas Legadas (28/11/2026)
- [x] **AU-19 (Origem HTTP estrita):** `validarOrigemDocenteIA` exige `Origin` presente e idêntica em esquema + host + porta normalizados ao `Host` real válido (ou `URL.origin` em transporte sintético sem `Host`), ignorando `x-forwarded-host`, recusando protocolo divergente, `Origin: null`, origem externa e headers malformados, e aceitando `localhost`, `127.0.0.1`, IP de LAN e portas padrão (`:80`/`:443`) antes de qualquer verificação de token ou I/O. Testes em `tests/integration/ia_rotas_autenticacao.test.js`.
- [x] **AU-20 (Rejeição sem sessão/revogação nas sete rotas):** Ausência de `Authorization`, envio apenas de BYOK, `Bearer` malformado/expirado/revogado (`verifyIdToken(..., true)`), UID Firebase inválido, `x-user-ai-auth-provider` fora da allowlist e cookies do Portal do Aluno retornam `401`/`403` com `Cache-Control: private, no-store` e zero chamada a provedores externos nas sete rotas (`/api/corrigir`, `/api/extrair`, `/api/agentes`, `/api/adaptacoes/gerar`, `/api/maritaca`, `/api/ai/test`, `/api/calendario/importar`). Testes em `tests/integration/ia_rotas_autenticacao.test.js`.
- [x] **AU-21 (Verificação Django Professor e limite de stream):** `/api/v1/auth/perfil/` com `redirect: 'error'`, timeout 5s, leitura em stream limitada a 64 KiB e validação do schema `ProfessorSerializer` (`id` inteiro positivo + `email` válido, sem fallback a `pk`/`username`); perfil `200` vazio/malformado retorna `401`; timeout/rede/redirect/acima de 64 KiB/status inesperado retorna `503`. Testes em `tests/integration/ia_rotas_autenticacao.test.js`.
- [x] **AU-22 (Sucesso autenticado realista e sanitização/no-store nas sete rotas):** Professores autenticados via Firebase e Django obtêm `200` e contratos de domínio íntegros nas sete rotas com gateway simulado (zero chamadas reais ao Google) e orçamentos preservados (RN-77); falhas externas nunca expõem segredos, prompts ou `error.message`/`data` brutos nem nos corpos HTTP nem nos logs, mantendo `Cache-Control: private, no-store`. Testes em `tests/integration/ia_rotas_autenticacao.test.js`.
- [x] **AU-23 (Cliente fail-closed e composição segura no OCR):** `obterHeadersAutenticadosIA` falha fechado sem retornar chave anterior quando não há sessão, ocorre cancelamento (`AbortSignal`), falha `getIdToken` ou a conta muda durante `await`; `AIConfigService.testarConexao` autentica sem chave pré-salva e aborta em troca de conta; `visionExtractor` e `extracaoVisual` exigem sessão verificada mesmo com `options.headers` explícito, protegem `Authorization`/emissor e propriedade da chave da conta ativa, e preservam `{ headers: {} }` no Studio sem acionar IA. Testes em `tests/unit/ia_cliente_ocr_autenticacao.test.js`.
- [x] **Adaptação autorizada de 24 fixtures legadas do Pacote A (28/11/2026):** Sob autorização expressa limitada (`docs/evidencias/2026-11-28-ia03-fixtures/arquivos-autorizados.json`), adaptados exclusivamente os setups de autenticação/origem/sessão simulada nos 24 arquivos legados, vinculando o verificador mockado ao Bearer sintético esperado (`token-docente-teste` com `checkRevoked: true`) e preservando 100% das cadeias `expect` originais (`node docs/evidencias/2026-11-28-ia03-fixtures/verificar-assertivas.cjs` $\rightarrow$ `{"arquivos":24,"arquivosAlterados":24,"arquivosComAssertivasAlteradas":0}`). Suíte completa `cd frontend && npm test`: **525 passed | 5 skipped (530 arquivos)**, **2.464 passed | 11 skipped (2.475 testes)**, **0 falhas**.

## Pacote A — autorização delimitada de fixtures (28/11/2026)
Usuário autorizou somente setup de autenticação/sessão/headers nos24 arquivos listados em `docs/evidencias/2026-11-28-ia03-fixtures/arquivos-autorizados.json`. Asserções de domínio permanecem intactas; baseline AST/hashes e verificador acompanham a lista. Adaptação, verificação e suíte completa ainda pendentes. Não estender autorização a outros testes, skips ou mudanças de código para contornar autenticação.

### IA-03 B3.1 — Consumidores pedagógicos (validado localmente — 28/11/2026)

- [x] **Domínio + Hook + Quatro consumidores pedagógicos (`tests/unit/components/ConsumidoresOCRB31.test.jsx`, 11 testes RED → GREEN):**
  - Restrição explícita de formatos sem ampliação silenciosa: `ImportarPlanoAnual` (`permitirImagens: false`, `['pdf', 'docx', 'txt', 'md']`, rejeitando PNG e `.doc`); `ImportPlanejamentoModal` (`['pdf', 'docx', 'txt', 'md', 'jpg', 'jpeg', 'png', 'webp']`); `AtividadeForm` (`['pdf', 'docx', 'doc', 'txt', 'jpg', 'jpeg', 'png', 'webp']`, rejeitando `.md`); `GeradorIAQuestoes` (`['pdf', 'docx', 'doc', 'txt', 'md', 'jpg', 'jpeg', 'png', 'webp']`); formatos extras como HEIC rejeitados.
  - Calendário (`ImportPlanejamentoModal`): PDF digital curto fica local (0 `fetch`/credenciais); revisão visual com falha de tarja bloqueia versão anterior e recupera pendente; retomada parcial em OCR reenvia só página pendente com `finalidade: 'documento'`; duplo clique ignorado; troca de turma ou troca ativa de conta via `sessaoClienteIA` descarta OCR obsoleto.
  - Atividades (`AtividadeForm`): revisão visual + OCR em `finalidade: 'documento'` sem base64/`_aguardandoRevisaoVisual` persistidos; remoção de material ou troca de `initialData.id` durante OCR aborta e impede recriação/sobrescrita; falha de tarja bloqueia versão anterior e TXT digital permanece local.
  - Aula Gamificada (`GeradorIAQuestoes`) e Planejamento Anual (`ImportarPlanoAnual`): revisão visual com 0 rede pré-confirmação, texto retorna com checkbox de revisão textual desmarcado sem auto-gerar, e troca de conta descarta resultado obsoleto.
- **Regressão focada pós-edição final:** `27 passed (27)` arquivos, `150 passed (150)` testes (`exit 0`), incluindo B1, B2.1, B2.2, `PlanejamentoHub.test.jsx`, Estúdio (`EstudioApresentacoesConteudo.jsx` sem visão), `ImportarAnualIA.test.jsx` e importações de diário B3.2 intactas.
- **Conflitos legados intocados em `cd frontend && npm test` (`536 passed | 5 failed | 5 skipped (546)`, `2526 passed | 5 failed | 11 skipped (2542)`):** exatamente 5 testes antigos falham exclusivamente por mockarem `@/utils/atividades/documentExtractor` para PDF/imagem sem adaptar o preparador local/revisão visual: `tests/unit/components/atividades/MaterialFalhaSeguro.test.jsx`, `tests/unit/components/atividades/MaterialVisual.test.jsx`, `tests/unit/components/calendario/ImportPlanejamentoSeguro.test.jsx`, `tests/unit/components/aula-gamificada/CorrecoesRevisaoInterface.test.jsx` e `tests/unit/components/aula-gamificada/GeradorIA.test.jsx` (mapeados integralmente em `docs/analises/2026-11-28-ia03-b3-1-conclusao.md` para eventual autorização futura). Nomes/notas B3.2, revisão textual restante, ativação global/RN-73 B3.3 e gate C permanecem pendentes.

### B3.1 — Correção P1 de isolamento entre contas e páginas no OCR (revalidada — 28/11/2026)

- [x] **Reprodução preservada (`tests/unit/components/ConsumidoresOCRB31IsolamentoRevisao.test.jsx`, `2/2` aprovados, SHA-256 intacto):** mudança da sessão ativa `obterContaAtualIA()` sem rerender antes da confirmação resulta em 0 fetches; mudança entre página 1 e página 2 interrompe antes da página 2 (`1` fetch total).
- [x] **Novos cenários (`tests/unit/components/ConsumidoresOCRB31IsolamentoCorrecoes.test.jsx`, `7/7` RED → GREEN):** prop `contaId` explícita não mascara troca da sessão central sem rerender; divergência inicial/troca de namespace `firebase:` ↔ `django:` falha fechado com 0 credenciais/rede; ausência de sessão central (`null`) antes ou depois da preparação falha fechado mesmo com `contaId`; troca de conta durante `await obterHeadersAutenticadosIA` interrompe antes da 1ª página; troca de namespace ou `validarAlvoAtivo` falsy durante página 1 de 3 impede envio das páginas 2 e 3; cancelamento/resposta antiga não destrava `enviandoOCR` de operação mais nova; contrato `validarContinuacao` em `enviarPaginasRevisadasParaOCR` preserva chamadas B2.2 sem o callback.
- **Regressão pós-edição final:** `30 passed (30)` arquivos / `167 passed (167)` testes (`exit 0`, incluindo `ConsumidoresOCRB31.test.jsx` `11/11` e `ia_cliente_ocr_autenticacao.test.js` `8/8`); ESLint `0` erros (2 avisos pré-existentes); `next build` `exit 0`; suíte completa `538 passed | 5 failed | 5 skipped (548)` arquivos e `2535 passed | 5 failed | 11 skipped (2551)` testes com apenas os mesmos 5 conflitos legados intocados mapeados para autorização futura.

### Encerramento local B3.1 — 28/11/2026

- Cinco cenários antigos de upload adaptados com autorização específica: fixtures de preparo/OCR/sessão e confirmação visual. Três expectativas de chamada substituídas pelo novo preparador; demais asserções preservadas.
- Baseline de 149 cadeias de asserções com normalização virtual somente das três substituições autorizadas, verificador em `docs/evidencias/2026-11-28-ia03-b3-1-fixtures/`.
- Testes direcionados: 13 aprovados. Suíte completa: 2540 aprovados, 11 ignorados, zero falhas; exit 0. B3.2/B3.3/C pendentes, sem ativação global de revisão ou publicação.

### IA-03 B3.2a — Importação local de alunos (aprovado tecnicamente localmente — 28/11/2026)

- [x] **Domínio puro (`tests/unit/importacao_alunos_local_b32.test.js`, 5 testes RED → GREEN):** limites/extensões (XLSX/XLS/CSV, PDF 15 MB, imagens 7 MB, 10 páginas OCR) e compatibilidade com `normalizeNome`/`cleanNome`; datas estruturadas (`15/03/2012` → `1503`, rejeita `31/02/2012` e nunca infere de idade ou matrícula); separação de cabeçalhos escolares em `linhasDescartadas`, marcação explícita de `ja_cadastrado`, `duplicado_no_arquivo` e `ambiguo` (`M. SILVA`, palavra única, dígitos junto ao nome) sem inventar nomes; confirmação inicialmente desmarcada e invalidada em qualquer edição/adição/reorganização, exportando apenas `{ nome, dataNascimento? }`.
- [x] **Integração PDF por página / OCR local / Serviço (`tests/integration/importacao_alunos_local_b32.test.js`, 6 testes RED → GREEN):** PDF digital curto (<50 chars) fica 100% digital (0 workers Tesseract) com `pdf.destroy()`/`loadingTask.destroy()`; PDF misto preserva ordem e aciona OCR local somente em páginas sem texto, zerando `canvas` e encerrando worker; limite >10 páginas OCR rejeitado antes da 11ª renderização; interrupção entre páginas sem rerender (`validarContinuacao`) e `AbortSignal` encerram worker/PDF antes da página seguinte; erro no OCR encerra worker sem chamar `fetch`/provedores IA e sem PII em logs; `importarAlunosLocalmente` preserva `importarXlsxOuCsv` para planilhas.
- [x] **Componente `ImportModal` (`tests/unit/components/diario/ImportacaoAlunosLocalB32.test.jsx`, 5 testes RED → GREEN):** XLSX/CSV preservado sem aplicação antes de confirmar; PDF/OCR separa texto extraído editável, linhas descartadas e candidatos editáveis com invalidação da confirmação; erro de OCR permite repetir localmente e oferece colagem local sem rede/IA externa; troca de conta via `obterContaAtualIA()` sem rerender (antes de confirmar ou durante leitura), troca de turma e cancelamento descartam estado/impedem `onConfirm`; resposta tardia de operação cancelada não sobrescreve nem destrava operação mais nova; zero chamadas a `localStorage.setItem`.
- [x] **Prova real OCR + captura de rede (`docs/evidencias/2026-11-28-ia03-b3-2a-ocr/verificar-ocr-local.mjs`, `exit 0`):** PNG sintético com 3 nomes fictícios e datas reconhecido integralmente via `tesseract.js@7.0.0` em Chromium headless com captura CDP inclusive de Web Workers (`relatorio-ocr-local.json`), comprovando apenas downloads estáticos GET sem query/PII/POST/API IA (`violacoesRede: []`).
- **Regressões e suíte completa pós-edição final:** `21 passed (21)` arquivos focados (`146/146` testes, `exit 0`), ESLint `0` erros (`exit 0`), `next build` `exit 0` (`50/50`), hashes SHA-256 dos arquivos legados/protegidos intactos, `git diff --check` limpo e suíte completa `cd frontend && npm test` com **`546 passed | 5 skipped (551)` arquivos, `2556 passed | 11 skipped (2567)` testes, `0` falhas (`exit 0`)**. Riscos residuais: `importIA.js` legado, B3.2b (notas), B3.3/C e gate fechados pendentes.

### B3.2a — Correções P2 de seleção persistente e nascimento ddMM (`28/11/2026`, revalidação independente aprovada localmente)

- [x] **Reprodução preservada (`tests/unit/importacao_alunos_b32_revisao.test.js`, `2/2` aprovados, SHA-256 intacto):** desmarcar candidato e editar outro preserva exclusão fora do payload; nascimento manual impossível `'3213'` é impedido antes de chegar ao payload.
- [x] **Novos cenários (`tests/unit/importacao_alunos_b32_correcoes.test.js`, `4/4` RED → GREEN):** deseleção explícita preservada ao editar, remover ou adicionar outro candidato, em recálculos consecutivos e ao editar o próprio candidato desmarcado; rechecagem explícita persiste `selecionado: true` preservando já cadastrados e deduplicação; `validarDataNascimentoDDMM` aceita `2902`/`29/02`/`3112` e rejeita `3213`, `3002`, `3102`, `3104`, `0005`, `1500`, `9999`, idades e matrículas; rejeição em adicionar, editar e `extrairPayloadConfirmadoAlunos` com remoção limpa da data.
- **Regressão e suíte completa pós-edição final:** `5/5` arquivos B3.2a (`22/22` testes), `23 passed (23)` arquivos focados (`152/152` testes, `exit 0`), ESLint `0` erros (`exit 0`), `next build` `exit 0` (`50/50`), SHA-256 dos testes entregues/reprodução intactos, `git diff --check` limpo e suíte completa `cd frontend && npm test` **`548 passed | 5 skipped (553)` arquivos, `2562 passed | 11 skipped (2573)` testes, `0` falhas (`exit 0`)**.

- **Revalidação independente B3.2a pelo chat:** 22/22 testes do lote e suíte completa 2562 aprovados, 11 ignorados, zero falhas (548 arquivos aprovados, 5 ignorados; exit 0). Lint produtivo e diff check limpos; hashes protegidos intactos. Evidências em `docs/evidencias/2026-11-28-ia03-b3-2a-revisao/`; decisão em `docs/analises/2026-11-28-ia03-b3-2a-revisao.md`. B3.2b/B3.3/C pendentes; gate fechado e sem publicação.

### IA-03 B3.2b — Importação local de notas (`28/11/2026`, aguardando revisão independente)

Contrato: `IA_IMPORTACAO_IDENTIFICAVEL_B3_2_SPEC.md`; plano `docs/plans/2026-11-28-ia03-notas-locais-b3-2b.md`; conclusão `docs/analises/2026-11-28-ia03-b3-2b-conclusao.md`.

- [x] `tests/unit/importacao_simulado_local_b32.test.js` (`6/6` RED → GREEN): mapeamento explícito, notas brutas/zero/ausência, fórmula revisável sem confiar no cache, tabela/OCR ambíguo, confirmação invalidada e seleções persistentes; associação/duplicatas conforme domínio existente.
- [x] `tests/integration/importacao_simulado_local_b32.test.js` (`5/5` RED → GREEN): planilha multiaba/CSV entre aspas e delimitadores, PDF curto/misto com proveniência de página e OCR local, limites/ordem/cancelamento/cleanup, sem IA externa ou aplicação parcial.
- [x] `tests/unit/components/diario/ImportacaoSimuladoLocalB32.test.jsx` (`3/3` RED → GREEN): prévia editável, seleção de aba/colunas/delimitador, confirmação docente, preservação de notas e contexto corrente, troca de sessão sem rerender, duplo clique, cancelamento/desmontagem e retry sem duplicação.
- [x] Prova real de OCR impresso (`tesseract.js@7.0.0`) e planilha sintética 2 abas com nomes/notas fictícios (`docs/evidencias/2026-11-28-ia03-b3-2b/verificar-notas-locais.mjs`, `exit 0`), captura CDP incluindo Web Worker (`relatorio-notas-locais.json`, `violacoesRede: []`) exercitando `importacaoSimuladoLocalService.js` e domínio reais; somente recursos estáticos OCR em `GET`.
- [x] Regressões de notas/persistência/Diário e B3.2a (`9/9` + `5/5` arquivos), adaptação estritamente autorizada de mocks/confirmação em `ImportarSimuladoModal.test.jsx` (9/9 asserções preservadas) e `UploadSimuladoButton.test.jsx` (8/8 asserções preservadas) com baseline/hashes em `docs/evidencias/2026-11-28-ia03-b3-2b/baseline/`, ESLint `--max-warnings=0`, `NODE_USE_SYSTEM_CA=1 npm run build` (`exit 0`, `50/50`), `git diff --check` (`exit 0`) e suíte completa **`551 passed | 5 skipped (556)` arquivos, `2576 passed | 11 skipped (2587)` testes, `0` falhas (`exit 0`)**. Outros testes e helpers legados intocados; B3.3/RN-73/C e gate fechado (`habilitado: false`) pendentes.

### B3.2b — Reproduções e correções P1/P2 (revalidação independente aprovada localmente em 28/11/2026)

- [x] `tests/unit/importacao_simulado_b32b_revisao.test.js` (`3/3` RED → GREEN): preserva colunas vazias e TAB em texto/OCR (`ANA LUCIA;;8`, `ANA LUCIA| |8`, `ANA LUCIA\t\t8`) retornando payload `[]` até organização/correção explícita.
- [x] `tests/unit/components/diario/ImportacaoSimuladoB32bRevisao.test.jsx` (`1/1` RED → GREEN): seleção de coluna nome igual à nota gera alerta recuperável (`role="alert"`) e mantém modal/rascunho sem queda por exceção em renderização.
- [x] `tests/unit/importacao_simulado_b32b_correcoes.test.js` (`10/10` RED → GREEN): pares válidos `;`, `|`, `\t` e espaços, `0` distinto de ausência, ordinal opcional em pares vs. bloqueio com colunas extras/vazias, múltiplas colunas numéricas sem heurística e liberação somente após edição/reorganização com nova confirmação.
- [x] `tests/unit/components/diario/ImportacaoSimuladoB32bCorrecoes.test.jsx` (`2/2` RED → GREEN): colunas iguais nas duas direções, invalidação de confirmação anterior preservando último mapeamento válido, correção para aplicação em lote único e manutenção de bloqueio de conta/sessão sem rerender.

Pós-última edição (`docs/evidencias/2026-11-28-ia03-b3-2b-correcao/`): `7/7` arquivos B3.2b (`30/30`), `14/14` arquivos de regressão (`65/65`), ESLint `--max-warnings=0`, `next build` (`50/50`), `git diff --check`, `17/17` hashes protegidos intactos e suíte completa **`555 passed | 5 skipped (560)` arquivos, `2592 passed | 11 skipped (2603)` testes, `0` falhas (`exit 0`)**. Fronteira OCR/leitor/serviço inalterada em relação à prova Chrome/CDP anterior. B3.2b aguarda revalidação independente; gate fechado, sem publicação.

**Segunda revisão independente B3.2b:** 30/30 testes do lote e suíte completa 2592 aprovados, 11 ignorados, zero falhas (555 arquivos aprovados, 5 ignorados; exit 0). Lint de seis arquivos produtivos e diff check limpos; 17 hashes protegidos intactos. Prova real repetida pelo chat em `docs/evidencias/2026-11-28-ia03-b3-2b-ocr-revisao/`, OCR/planilha com dados fictícios e `violacoesRede: []` (três GET externos estáticos). B3.2b aprovado tecnicamente localmente; B3.3/RN-73/C pendentes, gate fechado e sem publicação.

### IA-03 B3.3a — Rotas públicas estritas (29/11/2026, aprovado tecnicamente localmente)

Contrato `IA_ROTAS_ESTRITAS_B3_3_SPEC.md`; plano `docs/plans/2026-11-28-ia03-rotas-estritas-b3-3a.md`; conclusão `docs/analises/2026-11-28-ia03-b3-3a-conclusao.md`.

- [x] `tests/integration/ia_rotas_estritas_b33.test.js` (`3/3` RED → GREEN): POST reais de `/api/extrair` e `/api/corrigir` recusam OCR/correção sem revisão ou com declaração adulterada antes do provedor; imagem direta corrigir (com/sem texto/revisão) falha `409 DIRECT_IMAGE_REQUIRES_B2_2`; revisões válidas preservam pixels/texto/finalidade, auth/origem/BYOK, limites, isolamento e `private, no-store` sem eco.
- [x] `tests/unit/components/RotasEstritasB33Fluxos.test.jsx` (`2/2`): `RedacaoPage` real conclui foto → revisão visual B2.2 → `/api/extrair` estrito real → revisão textual B2.1 → `/api/corrigir` estrito real sem `imageBase64` direto e mantendo correção manual; `EstudioApresentacoesConteudo` bloqueia visão com `headers: {}` em PDF escaneado sem chamar `/api/extrair`.
- [x] Regressões integradas (`10/10` arquivos, `98/98` testes, `final-integracao-b33a.log`) + regressões de consumidores B2/B3.1/B3.2a/B3.2b/RN-73/Estúdio (`25/25` arquivos, `96/96` testes, `final-regressoes-consumidores.log`), ESLint `--max-warnings=0`, `next build` (`50/50`), `git diff --check` (`exit 0`) e suíte completa **`557 passed | 5 skipped (562)` arquivos, `2597 passed | 11 skipped (2608)` testes, `0` falhas (`exit 0`)**.
- [x] Baselines/hashes dos 17 arquivos protegidos intactos (`baseline-hashes.txt`) e verificador AST TypeScript (`verificar-ast-testes-autorizados.mjs`): todas as asserções das 5 fixtures autorizadas preservadas (`51/51`, `7/7`, `37/37`, `82/82`, `32/32`) exceto apenas as `2` inversões autorizadas em `ia_ocr_revisado_b2_2.test.js`. Helper interno RN-73 (`redacao_rn73_imagem_direta.test.js`) e demais endpoints/gate fechado permanecem pendentes de B3.3b/C.

- **Revisão independente B3.3a (29/11/2026):** 98 testes direcionados e suíte completa 2597 aprovados, 11 ignorados, zero falhas (557 arquivos aprovados, cinco ignorados; exit 0); lint/diff check limpos. 209 cadeias AST conferidas (somente duas inversões autorizadas) e 17 hashes protegidos intactos. Evidências `docs/evidencias/2026-11-29-ia03-b3-3a-revisao/`; relatório `docs/analises/2026-11-29-ia03-b3-3a-revisao.md`. B3.3a aprovado localmente; demais endpoints/B3.3b/C e gate fechado continuam pendentes.

### IA-03 B3.3b1 — Contenção nas fronteiras de adaptações (executado — 29/11/2026, aguardando revisão independente)

Contrato `IA_FRONTEIRAS_RESTANTES_B3_3B_SPEC.md`; plano `docs/plans/2026-11-29-ia03-fronteiras-adaptacoes-b3-3b1.md`; conclusão `docs/analises/2026-11-29-ia03-b3-3b1-conclusao.md`.

- [x] `tests/integration/ia_adaptacoes_fronteiras_b33b1.test.js` (`8/8` RED → GREEN): quatro POST reais (`imagem`, `verificar-imagem`, `imagem-fallback`, `extrair-documento`) autenticam Firebase/Django e Origin/Host antes de body/stream/config/parser/rede; respostas `private, no-store` e erros/logs sem conteúdo, chave, URL ou base64.
- [x] `tests/integration/documento_orcamento_b33b1.test.js` (`11/11` RED → GREEN): limite real de stream 16 MiB (exato 200, overflow 413 via `Content-Length`, header ausente e header mentiroso com `cancel()` imediato sem puxar chunks restantes), aborto por `signal`, arquivo >15 MiB (413 pré-extração), aliases `file|arquivo|documento`, DOCX sintético no parser real e PDF servidor 422 sem OCR.
- [x] `tests/unit/components/adaptacoes/AutenticacaoVisualB33b1.test.jsx` (`9/9` RED → GREEN): headers assíncronos (`obterHeadersAutenticadosIA`) em produzir/verificar (Firebase/Django), falha fechada sem sessão, troca de sessão sem rerender durante espera de headers/pixels/fetch/json descartando e bloqueando operação antiga, cancelamento/desmontagem, duplo clique, retry em erro e operações locais (`exato`/`manter`) com 0 chamadas de IA/rede.
- [x] Baselines/AST dos seis arquivos autorizados (`verificar-ast.mjs`: `114/114` asserções AST idênticas, `0` inversões) e `19/19` hashes protegidos/não autorizados `OK` (`baseline-hashes.txt`). Regressões autorizadas + B3.3a (`39/39`) e B1–B3.2/visuais (`79/79`) aprovadas, ESLint `--max-warnings=0`, `NODE_USE_SYSTEM_CA=1 npm run build` (`50/50`) e `git diff --check` limpos. Na suíte completa `--maxWorkers=2`: `558 passed | 5 skipped (565)` arquivos (`2623 passed | 11 skipped`), com apenas 2 falhas nos testes não autorizados preservados intactos (`ProvaConcorrenciaVisual.test.jsx` e `TrocaDocumentoVisual.test.jsx` usando `getAIHeaders: () => ({})` legado sem mock de sessão autenticada). Na suíte padrão paralela, 16 arquivos adicionais sofreram timeout de 5000ms por contenção de CPU e aprovaram `16/16` (`45/45`) isoladamente (`final-reteste-timeouts.log`).

Autenticação não certifica revisão/anonimização de textos, prompts ou pixels nem altera política histórica de URL no fallback; B3.3b2–b5, minimização visual e decisão contratual C continuam pendentes. Gate `/api/assistencia-ia` continua fechado (`habilitado: false`).

### B3.3b1 — Reprodução independente e correção de cancelamento (29/11/2026; corrigido e aprovado localmente por 2ª revisão)

- [x] `tests/integration/documento_cancelamento_b33b1_revisao.test.js` (preservado intacto por SHA-256): RED (`1 failed`, extrator chamado após abort no parsing) → GREEN (`1/1`, `0` chamadas ao extrator e status `499`).
- [x] `tests/integration/documento_cancelamento_b33b1_correcao.test.js` (`6/6` RED → GREEN): mantém `401` pré-I/O com sinal já abortado (`0` leituras), `499` com `cancel()` pré-parsing, `499` entre stream e `formData()`, `499` durante `formData()` pendente ou rejeitado com `AbortError` (sem erro `400`), descarte `499` quando aborta durante `extractTextFromDocument` e fluxo normal preservado.
- [x] Adaptação autorizada de somente mocks assíncronos de `@/utils/aiHeaders` em `ProvaConcorrenciaVisual.test.jsx` (`3/3` AST, `0` inversões) e `TrocaDocumentoVisual.test.jsx` (`3/3` AST, `0` inversões), com `31/33` hashes protegidos/anteriores intactos (`docs/evidencias/2026-11-29-ia03-b3-3b1-correcao/`).
- [x] Pós-edição final: `final-lote.log` (`7/7`, `37/37`), `final-regressoes.log` (`15/15`, `118/118`), ESLint `--max-warnings=0`, `NODE_USE_SYSTEM_CA=1 npm run build` (`50/50`), `git diff --check` e suíte completa `npx --no-install vitest run --dir ../tests --maxWorkers=2 --passWithNoTests` com **`562 passed | 5 skipped (567)` arquivos, `2632 passed | 11 skipped (2643)` testes, `0` falhas (`exit 0`)**. (`documentExtractor.js` compartilhado preservado sem `AbortSignal` interno: trabalho já em andamento em memória é descartado ao concluir/rejeitar sem retorno `200`.) Gate `/api/assistencia-ia` fechado (`habilitado: false`).

**Segunda revisão independente B3.3b1 (29/11/2026):** 37 testes direcionados e suíte completa com `--maxWorkers=2` (2632 aprovados, 11 ignorados, zero falhas; 562 arquivos aprovados, cinco ignorados; exit 0). Lint/diff check limpos; 120 cadeias AST sem alterações e 31 hashes protegidos intactos. Reprodução de cancelamento preservada e aprovada. Evidências `docs/evidencias/2026-11-29-ia03-b3-3b1-revisao/`. B3.3b1 aprovado tecnicamente localmente; B3.3b2–b5/minimização visual/C pendentes, gate fechado.

### IA-03 B3.3b2 — Revisão textual do Calendário (executado — 29/11/2026, aguardando revisão independente)

Contrato `IA_CALENDARIO_REVISAO_B3_3B2_SPEC.md`; plano `docs/plans/2026-11-29-ia03-calendario-revisado-b3-3b2.md`; conclusão `docs/analises/2026-11-29-ia03-b3-3b2-conclusao.md`.

- [x] `tests/unit/calendario_revisao_b33b2.test.js` (`5/5` RED → GREEN): cópia/fonte separadas, canonização `{ text, disciplina, anoLetivo }`, limites 60000/200 sem truncamento, ano de 4 dígitos sem coerção implícita, confirmação/digest/escopo próprios e projeção excluindo extras.
- [x] `tests/integration/calendario_revisao_http_b33b2.test.js` (`4/4` RED → GREEN): POST real exige revisão pré-provedor (`400 CONTENT_REVIEW_REQUIRED`/`MISMATCH`), auth/origem pré-I/O (Firebase/Django), adulteração recusada, transporte simulado inspecionado sem original/turma/professor/arquivo/injeção/digest/chave em payload e logs, e contratos `429`/`502`/`422`/`200` com `private, no-store`.
- [x] `tests/unit/components/calendario/RevisaoTextualB33b2.test.jsx` (`6/6` RED → GREEN): zero envio/credenciais ao abrir/cancelar revisão; confirmação inicial desmarcada/invalidada; recorte manual sem truncar fonte; OCR B3.1 não organiza/salva automaticamente; troca de conta sem rerender entre `await`s, troca de fonte/arquivo/turma/ano/modal, duplo clique, cancelamento abortado e erro com retry; salvamento separado sem cópia externa.
- [x] Regressões Calendário/OCR/B3.3a-b1 (`final-autorizados-ocr.log` `5/5` = `76/76` + `final-regressoes.log` `15/15` = `66/66`), ESLint `--max-warnings=0`, `NODE_USE_SYSTEM_CA=1 npm run build` (`50/50`), `git diff --check`, AST das 3 fixtures autorizadas (`100/100` asserções idênticas, `0` inversões), `17/20` hashes protegidos `OK` e suíte completa `npx --no-install vitest run --dir ../tests --maxWorkers=2 --passWithNoTests` com **`565 passed | 5 skipped (570)` arquivos, `2647 passed | 11 skipped (2658)` testes, `0` falhas (`exit 0`)**. Gate `/api/assistencia-ia` fechado (`habilitado: false`).

### B3.3b2 — Reprodução independente e correção P1 da origem no salvamento (29/11/2026; pronto para 2ª revisão)

- [x] `tests/unit/components/calendario/CalendarioSalvarSessaoB33b2Revisao.test.jsx` (`2/2` RED → GREEN preservado intacto): conta A organiza tópicos; conta B passa a ser ativa sem rerender antes do clique de salvar; tanto `onSalvar` quanto `salvarPlanejamento` permanecem com 0 chamadas após correção pré-persistência em `ImportPlanejamentoModal.jsx`.
- [x] `tests/unit/components/calendario/CalendarioSalvarOrigemB33b2Correcao.test.jsx` (`6/6` RED → GREEN): salvamento válido preservando edição de tópicos, modos `substituir`/`mesclar` e retorno à fonte original; bloqueio pré-persistência para sessão encerrada (`null`) sem rerender em `onSalvar` e `salvarPlanejamento` com alerta e fechamento seguro; descarte de `onImportSuccess`/`onClose` se sessão trocar durante `await` sem prometer rollback; erro de gravação + retry explícito no mesmo contexto válido com trava de duplo clique.
- [x] Pós-correção P1 (`docs/evidencias/2026-11-29-ia03-b3-3b2-correcao/`): lote B3.3b2 (`5/5`, `23/23`), regressões + 3 fixtures + OCR B3.1 (`17/17`, `139/139`), ESLint `--max-warnings=0`, `NODE_USE_SYSTEM_CA=1 npm run build` (`50/50`), `19/19` hashes SHA-256 `OK`, `100/100` cadeias AST preservadas (`0` inversões), `git diff --check` limpo e suíte completa `npx --no-install vitest run --dir ../tests --maxWorkers=2 --passWithNoTests` com **`567 passed | 5 skipped (572)` arquivos, `2655 passed | 11 skipped (2666)` testes, `0` falhas (`exit 0`)**. Aguardando 2ª revisão independente; gate `/api/assistencia-ia` continua fechado (`habilitado: false`).

**Segunda revisão independente B3.3b2 (29/11/2026):** reprodução P1 intacta aprovada nos dois caminhos de salvamento; 23 testes direcionados e suíte completa com `--maxWorkers=2` (2655 aprovados, 11 ignorados, zero falhas; 567 arquivos aprovados/cinco ignorados; exit 0). Lint/diff check limpos; 100 cadeias AST e 19 hashes protegidos intactos. Evidências `docs/evidencias/2026-11-29-ia03-b3-3b2-revisao/`. B3.3b2 aprovado tecnicamente localmente; demais B3.3b/minimização visual/C pendentes e gate fechado.

### IA-03 B3.3b3a — Histórico de agentes por conta (executado — 29/11/2026, aguardando revisão independente)

Contrato `IA_AGENTES_REVISAO_B3_3B3_SPEC.md`; plano `docs/plans/2026-11-29-ia03-agentes-historico-contas-b3-3b3a.md`; conclusão `docs/analises/2026-11-29-ia03-b3-3b3a-conclusao.md`.

- [x] `tests/unit/agentes_historico_conta_b33b3.test.js` (`5/5` RED → GREEN): chaves v2/backup v2 por conta/agente, separação `firebase:<uid>` vs `django:<id>`, encoding sem colisão, ausência de tokens e retorno `null` sem sessão/agente inválido.
- [x] `tests/unit/components/agentes/IsolamentoHistoricoB33b3.test.jsx` (`8/8` RED → GREEN): hook real com storage/rede inspecionados, A vs B e Firebase vs Django com mesmo UID, retorno após logout sem mistura, bloqueio total sem sessão (0 I/O/fetch), legado global e backup legados byte a byte intactos e inativos, troca de sessão antes e durante `await`s sem rerender descartada sem recarregar nem misturar contas, duplo clique síncrono, `clearHistory` + erro/finally tardio, backup/quota/corrupção isolados e `StrictMode`.
- [x] `tests/unit/components/agentes/ContaAtivaChatB33b3.test.jsx` (`2/2` RED → GREEN): `ChatWindow` real integrado ao `AuthProvider` reagindo a troca A → B → logout → A, limpando rascunho não enviado, fechando diálogo de exportação aberto, bloqueando sem sessão e bloqueando exportação se sessão mudar sem rerender.
- [x] Quatro adaptações autorizadas (`47/47` cadeias AST preservadas com normalização virtual somente dos 3 literais v2, `0` inversões); demais testes/UI/API/auth/B2/B3 aprovados (`final-agentes-api.log` `14/14` = `117/117`, `final-regressoes-b2-b3.log` `18/18` = `95/95`), ESLint `--max-warnings=0`, `NODE_USE_SYSTEM_CA=1 npm run build` (`50/50`), `16/16` hashes protegidos `OK`, `git diff --check` limpo e suíte completa `npx --no-install vitest run --dir ../tests --maxWorkers=2 --passWithNoTests` com **`570 passed | 5 skipped (575)` arquivos, `2670 passed | 11 skipped (2681)` testes, `0` falhas (`exit 0`)**.

Cópia externa/declaração HTTP B3.3b3b e recuperação legada explícita pendentes; não certificar anonimização ou ativar gate (`/api/assistencia-ia` `habilitado: false`).

### B3.3b3a — Reprodução e correção P2 na cópia de resposta (29/11/2026; aprovado na 2ª revisão)

- [x] `tests/unit/components/agentes/CopiaContaObsoletaRevisaoB33b3.test.jsx` (`3/3` RED → GREEN preservado intacto): controle positivo na conta ativa e bloqueio de `navigator.clipboard.writeText` após troca A → B e logout (`null`) sem rerender.
- [x] `tests/unit/components/agentes/CopiaFeedbackObsoletoB33b3Correcao.test.jsx` (`6/6` RED → GREEN): alerta controlado ao bloquear cópia obsoleta preservando confirmação na conta ativa, descarte de feedback assíncrono (`resolve`/`reject`) quando sessão muda para B ou encerra durante espera do clipboard e descarte após desmontagem em `StrictMode`.
- [x] Pós-correção P2 (`docs/evidencias/2026-11-29-ia03-b3-3b3a-correcao-copia/`): focada agentes/API/auth (`16/16`, `125/125`), ESLint `--max-warnings=0`, `NODE_USE_SYSTEM_CA=1 npm run build` (`50/50`), `27/27` hashes `OK`, `47/47` cadeias AST (`0` inversões), `git diff --check` limpo e suíte completa `--maxWorkers=2 --passWithNoTests` com **`572 passed | 5 skipped (577)` arquivos, `2679 passed | 11 skipped (2690)` testes, `0` falhas (`exit 0`)**. Aguardando 2ª revisão independente; gate fechado (`habilitado: false`), B3.3b3b pendente.

- [x] Segunda revisão independente executada em 29/11, sem edição de testes ou produção: focados 125/125; suíte completa **2679 aprovados, 11 ignorados, zero falhas**, 572 arquivos aprovados e 5 ignorados (194,46 s; exit 0); build 50/50, lint limpo, hashes 27/27, AST 47/47 e diff check limpo. **B3.3b3a aprovado localmente.** Evidências `docs/evidencias/2026-11-29-ia03-b3-3b3a-segunda-revisao/`; B3.3b3b e demais pendências preservados, gate fechado, sem publicação.

### B3.3b3b — Revisão da cópia externa dos agentes (executado — 29/11/2026, aguardando revisão independente)

Contrato: `IA_AGENTES_COPIA_EXTERNA_B3_3B3B_SPEC.md`; plano `docs/plans/2026-11-29-ia03-agentes-copia-externa-b3-3b3b.md`; conclusão `docs/analises/2026-11-29-ia03-b3-3b3b-conclusao.md`.

- [x] `tests/unit/agentes_copia_externa_b33b3b.test.js` (`5/5` RED → GREEN): snapshot/digest incluem `agentId` e cada `role`/`content` na ordem sem normalização silenciosa, janela de 50 mensagens com omissões, contagem UTF-8 do envelope até 256 KiB, bloqueio vazia/`>32000`, validação servidor `CONTENT_REVIEW_REQUIRED`/`CONTENT_REVIEW_INVALID`/`CONTENT_REVIEW_MISMATCH` e alertas locais O(n).
- [x] `tests/unit/components/agentes/RevisaoEnvioAgenteB33b3b.test.jsx` (`4/4` RED → GREEN): prévia sem headers/rede/storage; edição de `user` e `assistant` enviada exatamente ao `fetch` preservando originais locais intactos; desmarcação ao editar; cancelamento restaura pergunta original sem gravar; mensagens omitidas >50; retry exige nova confirmação sem duplicar pergunta original; troca/encerramento sem rerender, bloqueio durante espera de headers e duplo clique síncrono bloqueado.
- [x] `tests/integration/agentes_copia_externa_b33b3b.test.js` (`3/3` RED → GREEN): bloqueio pré-provedor para ausência/invalidade/adulteração com `private, no-store`/`nosniff`; preservação de erros anteriores (`401`, `AI_KEY_REQUIRED`, `413`, `JSON`, `INVALID_AGENT`, `INVALID_MESSAGES`); inspeção direta em `fetch` confirmando `SYSTEM_PROMPTS`, projeção fechada e ausência de originais/declaração/chaves.
- [x] Oito adaptações estritamente autorizadas (`228/228` cadeias AST idênticas sem normalização, `0` inversões) + `tests/fixtures/revisaoAgentesIA.js`; `final-focados.log` (`18/18`, `132/132`), ESLint `--max-warnings=0`, `NODE_USE_SYSTEM_CA=1 npm run build` (`50/50`), `17/17` hashes protegidos `OK`, `SYSTEM_PROMPTS` byte a byte `OK`, `git diff --check` limpo e suíte completa `--maxWorkers=2 --passWithNoTests` com **`575 passed | 5 skipped (580)` arquivos, `2691 passed | 11 skipped (2702)` testes, `0` falhas (`202.51s`, `exit 0`)**. Aguardando revisão independente; gate `/api/assistencia-ia` fechado (`habilitado: false`).
### Revisão independente e correção P2 B3.3b3b — destino externo (29/11/2026; pronto para 2ª revisão)

- [x] `tests/unit/components/agentes/ProvedorRevisaoAgentesIndependenteB33b3b.test.jsx` (`3/3` RED → GREEN preservado intacto): provedor preservado envia normalmente; trocas Gemini → OpenAI antes da confirmação ou durante resolução de headers bloqueiam `fetch`.
- [x] `tests/unit/components/agentes/ProvedorDestinoB33b3bCorrecao.test.jsx` (`4/4` RED → GREEN): ausência de persistência em `localStorage` e bloqueio de headers/`fetch` quando troca ocorre antes da confirmação ou durante `await` de headers, mantendo login (`hasValidSession: true`) e originais; bloqueio para provedor removido antes de confirmar ou ausente nos headers; nova revisão bem-sucedida após troca legítima e envio normal preservado.
- [x] Pós-correção P2 (`docs/evidencias/2026-11-29-ia03-b3-3b3b-correcao-provedor/`): focada agentes/domínio/API/auth (`20/20`, `139/139`), ESLint `--max-warnings=0`, `NODE_USE_SYSTEM_CA=1 npm run build` (`50/50`), `34/34` hashes `OK`, `SYSTEM_PROMPTS` byte a byte `OK`, `228/228` AST (`0` inversões), `git diff --check` limpo e suíte completa `--maxWorkers=2 --passWithNoTests` com **`577 passed | 5 skipped (582)` arquivos, `2698 passed | 11 skipped (2709)` testes, `0` falhas (`198.77s`, `exit 0`)**. Aguardando 2ª revisão independente (`docs/analises/2026-11-29-ia03-b3-3b3b-revisao.md` / `docs/analises/2026-11-29-ia03-b3-3b3b-conclusao.md`); gate fechado (`habilitado: false`).
# B3.3b3b — Segunda revisão independente: destino ausente (29/11/2026)

Novo teste independente `DestinoAusenteRevisaoIndependenteB33b3b.test.jsx`: destino local ausente desde a preparação e headers autenticados posteriores Gemini devem bloquear envio; atualmente fetch ocorre, **1 falha**. Focados executados nesta revisão: **139 aprovados, 1 falha**, exit 1; 34 hashes protegidos e lint do hook aprovados. Não repetir build/suíte completa como substituto da correção comprovada. Ajustes de somente quatro getters de provedor dependem de autorização específica adicional, sem alterar asserts; relatório `docs/analises/2026-11-29-ia03-b3-3b3b-segunda-revisao.md`. Lote ainda não aprovado; gate fechado.

Autorização adicional registrada em 29/11/2026 (“autorizo”): somente os quatro getters locais de provedor especificados no repasse de destino ausente podem retornar Gemini, coerente com seus headers autenticados. Todas as verificações preservadas.

### Correção de destino ausente B3.3b3b (29/11/2026; pronto para 3ª revisão independente)

- [x] `tests/unit/components/agentes/DestinoAusenteRevisaoIndependenteB33b3b.test.jsx` (`1/1` RED → GREEN preservado intacto): bloqueio de transporte quando destino local está ausente na preparação mesmo com headers autenticados posteriores válidos.
- [x] `tests/unit/components/agentes/DestinoAusenteB33b3bCorrecao.test.jsx` (`4/4` RED → GREEN): bloqueio de preparação e confirmação com provedor ausente ou inválido (sem `obterHeadersAutenticadosIA`, `fetch` ou gravação em `localStorage`, mantendo `hasValidSession: true` e histórico prévio), bloqueio se o destino sumir antes ou durante `await obterHeadersAutenticadosIA` e recuperação limpa na mesma sessão após configurar `'gemini'`.
- [x] Adaptação estrita dos 4 getters autorizados (`diff-quatro-getters.patch`, `228/228` AST idênticas com `0` inversões) e validações pós-edição final em `docs/evidencias/2026-11-29-ia03-b3-3b3b-correcao-destino-ausente/`: focados `22/22` (`144/144`), ESLint `--max-warnings=0`, `NODE_USE_SYSTEM_CA=1 npm run build` (`50/50`), `32/32` hashes `OK`, `SYSTEM_PROMPTS` byte a byte `OK`, `git diff --check` limpo e suíte completa `--maxWorkers=2 --passWithNoTests` com **`579 passed | 5 skipped (584)` arquivos, `2703 passed | 11 skipped (2714)` testes, `0` falhas (`196.25s`, `exit 0`)**. Aguardando 3ª revisão independente; gate `/api/assistencia-ia` fechado (`habilitado: false`).

### B3.3b3b — Terceira revisão independente aprovada (29/11/2026)

Verificação própria sem alterações de código/testes: suíte completa `--maxWorkers=2` com **2703 aprovados, 11 ignorados, zero falhas** (579 arquivos aprovados/5 ignorados, 182,38 s, exit 0); focados 144/144; build 50/50, lint limpo, hashes 32/32, AST 228/228 e comparação integral dos quatro getters autorizados aprovados. Primeiro focado concorrente sem limite de workers registrou timeout de 5000 ms em prévia de 50 mensagens; repetição com dois workers passou sem editar testes/timeouts, assim como a suíte completa. Logs iniciais preservados. Relatório `docs/analises/2026-11-29-ia03-b3-3b3b-terceira-revisao.md`; bloqueios das revisões anteriores superados. B3.3b4–b5 e demais pendências preservados, gate fechado, sem publicação.
### B3.3b4a — Origem da correção IA de atividades (executado em 30/11/2026; pronto para revisão independente)

Contrato `IA_ATIVIDADES_ORIGEM_B3_3B4A_SPEC.md`; conclusão `docs/analises/2026-11-30-ia03-b3-3b4a-conclusao.md`; evidências `docs/evidencias/2026-11-30-ia03-b3-3b4a/`.

- [x] `tests/unit/components/atividades/OrigemCorrecaoIAB334a.test.jsx` (`7 failed | 1 passed (8)` RED → `8/8` GREEN) com hook real e corretor/Firestore controlados: sucesso válido multiquestão e legado preservando payload/histórico/`corrigirManualmente`; bloqueio sem bypass para conta ausente/deslogada/divergente ou `atividade.id`/recorte divergente; conta/logout sem rerender e com rerender (`A -> B -> logout -> A`) rejeitando callback antigo; mudança de recorte/callback e snapshot tardio removendo ou reatribuindo entrega; desmontagem e `<React.StrictMode>`; erro tardio sem `erro_correcao` e erro corrente sem vazar resposta/chave em `console.error`; corrida após `await setDoc`; trava síncrona de duplo clique e `finally` antigo sem afetar operação nova.
- [x] Limite honesto documentado: bloqueio no hook evita persistência/callback/sucesso locais obsoletos, mas escrita `setDoc` já iniciada e envio externo já iniciado não são canceláveis aqui (fronteira do transporte externo reservada para B3.3b4b).
- [x] Fixtures de sessão/contexto auth nos casos IA de `PenalidadeLegada.test.jsx` e `useEntregasManual.test.jsx` conforme autorização específica de 30/11/2026 (“Autorizo”): `13/13` cadeias AST idênticas sem normalização (`0` inversões, `diff-testes-autorizados.patch`); demais testes intocados (`17/17` hashes `OK`).
- [x] Validações pós-edição final: focados `41/41` (`137/137`), ESLint `--max-warnings=0`, `NODE_USE_SYSTEM_CA=1 npm run build` (`50/50`), `git diff --check` limpo e suíte completa `--maxWorkers=2 --passWithNoTests` com **`580 passed | 5 skipped (585)` arquivos, `2711 passed | 11 skipped (2722)` testes, `0` falhas (`246.15s`, `exit 0`)**. Aguardando revisão independente; este lote não certifica revisão multimodal ou transporte do gateway (b4b), nem abre gate (`/api/assistencia-ia` `habilitado: false`).
### Jogos — Aleatório progressivo (requisito/desenho, 30/11/2026)

Contrato de produto: `JOGOS_SELECAO_PROGRESSIVA_SPEC.md`; ainda sem implementação/testes executados. Prever TDD de cotas/redistribuição e sorteio sem reposição, dificuldade crescente global entre fases, uso integral do conjunto elegível, última fase parcial, autorização por professor/turma/tema, formatos de modalidade, idempotência/retomada e compatibilidade com modos fixos/sessões antigas. Ampliação além dos cortes atuais requer testes de capacidade e projeções públicas sem gabarito; não mudar notas/pontuação. Autorizações anteriores de fixtures de segurança não cobrem este recurso.
### Incidente de cota — Contenção de Aula Gamificada (Lote A executado + diagnóstico Lote B, 30/11/2026; pronto para revisão independente)

Contrato `AULA_GAMIFICADA_COTA_CONTENCAO_SPEC.md`; conclusão `docs/analises/2026-11-30-incidente-cota-jogos-conclusao.md`; evidências `docs/evidencias/2026-11-30-incidente-cota-jogos/`.

- [x] `tests/contract/aula_gamificada_cota_http.test.js` (`RED → 3/3 GREEN`): classificação conservadora de quota (`code: 8` + quota / `resource-exhausted` / `cause`) para `503 SERVICE_QUOTA_EXCEEDED`, `Retry-After: 60`, headers `private, no-store` / `nosniff`, log mínimo com padrão de rota sem segredo ou código real da sala; erros `500`/`13`/`code: 8` sem quota e auth/erros públicos preservados.
- [x] `tests/unit/components/aula-gamificada/CotaPollingContencao.test.jsx` (`RED → 6/6 GREEN` com fake timers): polling padrão `5000 ms`, cronômetro local `250 ms` sem chamadas de rede, `503 SERVICE_QUOTA_EXCEEDED` diferencia `conexao === 'indisponivel'`, respeita cooldown `60 s`, preserva estado/recibo/fase sem logout, `reconectar()` sem loop/concorrência, aba oculta suspende polling e retoma com 1 consulta respeitando cooldown/voo ativo, `StrictMode`/troca/desmontagem limpam timers/listeners, envio explícito imediato com `requestId` e sem aceite artificial, e selos distintos em `SalaAlunoView`/`SalaDocenteView`.
- [x] `tests/unit/aula_gamificada_medicao_leituras.test.js` (`1/1`, `medicao-leituras-lote-b.log`): medição de documentos lidos em `AulaGamificadaService` intacto para 1/15/30/60 alunos × 0/1/3/5 rodadas (separando auth Firestore `0`, autorização `3`, sala `1`, conteúdo `1`, `list(participantes)` `N`, `list(respostas)` `N×R` e `POST /respostas` `6`). Proposta técnica do Lote B documentada sem implementação.
- [x] Validações pós-edição final: zero testes existentes modificados (`19/19` hashes `OK`), focados Aula Gamificada `37/37` (`142/142`), ESLint `--max-warnings=0`, `NODE_USE_SYSTEM_CA=1 npm run build` (`50/50`), `git diff --check` limpo e suíte completa `--maxWorkers=2 --passWithNoTests` com **`583 passed | 5 skipped (588)` arquivos, `2721 passed | 11 skipped (2732)` testes, `0` falhas (`209.11s`, `exit 0`)**. Aguardando revisão independente; **quota já esgotada não é recuperada por código**; Lote B, validação após restabelecimento e IA-03 b4a/progressivo permanecem pendentes.
### IA-03 B3.3b4a — Revisão independente e correção P1: concorrência manual (30/11/2026; pronto para 2ª revisão)

Relatório da revisão: `docs/analises/2026-11-30-ia03-b3-3b4a-revisao.md`; conclusão atualizada: `docs/analises/2026-11-30-ia03-b3-3b4a-conclusao.md`; evidências: `docs/evidencias/2026-11-30-ia03-b3-3b4a-correcao-manual-concorrente/`.

- [x] `tests/unit/components/atividades/CorrecaoManualConcorrenteRevisaoB334a.test.jsx` (`2 failed (2)` RED → `2/2` GREEN preservado intacto): snapshot observa nota manual 9 enquanto IA aguarda; resultado antigo 3 não grava nem chama `onNotaChanged`, e erro tardio não marca `erro_correcao`.
- [x] `tests/unit/components/atividades/CorrecaoManualConcorrenteB334aCorrecao.test.jsx` (`2 failed | 2 passed (4)` RED → `4/4` GREEN): alteração de `respostaTexto`/`respostas` em voo descarta resultado e erro; sucesso normal com eco local do próprio `setDoc` antes de resolver preserva callback/retorno (legado e multiquestão); reprocessamento IA sobre correção manual pré-existente e metadados irrelevantes funcionam sem falso cancelamento; `corrigirManualmente` na mesma instância e atualização humana durante `await setDoc` bloqueiam aplicação tardia da IA.
- [x] Validações pós-edição final: zero alterações em testes existentes (`21/21` hashes `OK`, `13/13` cadeias AST `expect(...)` preservadas sem normalização e `0` inversões), focados atividades `43/43` (`143/143`), ESLint `--max-warnings=0`, `NODE_USE_SYSTEM_CA=1 npm run build` (`50/50`), `git diff --check` limpo e suíte completa `--maxWorkers=2 --passWithNoTests` com **`585 passed | 5 skipped (590)` arquivos, `2727 passed | 11 skipped (2738)` testes, `0` falhas (`208.92s`, `exit 0`)**. Aguardando 2ª revisão independente; incidente de cota, B3.3b4b, B5, Aleatório progressivo, legado e C permanecem pendentes, gate fechado.
### Contenção de cota — Revisão independente e correção P2 de reconexão (30/11/2026; pronto para 2ª revisão)

Relatório da revisão: `docs/analises/2026-11-30-incidente-cota-jogos-revisao.md`; conclusão atualizada: `docs/analises/2026-11-30-incidente-cota-jogos-conclusao.md`; evidências: `docs/evidencias/2026-11-30-incidente-cota-jogos-correcao-reconexao/`.

- [x] `tests/unit/components/aula-gamificada/ReconexaoCotaRevisaoIndependente.test.jsx` (`1 failed (1)` RED → `1/1` GREEN preservado intacto): depois de quota `503`/`Retry-After: 60`, `reconectar()` não consulta antes do deadline e executa uma única tentativa em `60000 ms`.
- [x] `tests/unit/components/aula-gamificada/ReconexaoCotaCorrecao.test.jsx` (`2 failed | 1 passed (3)` RED → `3/3` GREEN): múltiplos cliques com resposta rápida não furam nem estendem o deadline original e disparam 1 única tentativa na expiração preservando erro/indisponibilidade; quota recebida em `enviarResposta` ou `enviarComando` também bloqueia `reconectar()` até expirar `Retry-After`; controle positivo preserva reconexão imediata em erro comum sem cota.
- [x] Validações pós-edição final: zero testes existentes modificados (`26/26` hashes `OK`, mantendo `useEntregas.js` intacto no estado do lote paralelo IA-03 b4a P1), focados Aula Gamificada `39/39` (`146/146`), ESLint `--max-warnings=0`, `NODE_USE_SYSTEM_CA=1 npm run build` (`50/50`), `git diff --check` limpo e suíte completa `--maxWorkers=2 --passWithNoTests` com **`587 passed | 5 skipped (592)` arquivos, `2731 passed | 11 skipped (2742)` testes, `0` falhas (`194.59s`, `exit 0`)**. Aguardando 2ª revisão independente; **quota já esgotada não é recuperada por código**; Lote B estrutural, restabelecimento em produção, 2ª revisão IA-03 b4a, B3.3b4b, B5 e Aleatório progressivo permanecem pendentes.
### IA-03 B3.3b4a — Segunda revisão independente: eco de erro (30/11/2026)

Reproduções P1 e novos casos de sucesso/manual passam. Novo teste `unit/components/atividades/EcoErroCorrecaoRevisaoIndependenteB334a.test.jsx` falha: depois de snapshot ecoar próprio erro_correcao, hook resolve undefined em vez de rejeitar erro corrente. Focados: 143 aprovados/1 falha; hashes 21/21, AST 13/13, lint/diff limpos. Lote não aprovado; preservar teste independente e reconhecer apenas eco próprio exato sem remover guardas. Build/suíte completa não repetidos nesta revisão por bloqueio comprovado. Relatório `docs/analises/2026-11-30-ia03-b3-3b4a-segunda-revisao.md`.

### IA-03 B3.3b4a — Correção P2: eco de `erro_correcao` (30/11/2026; pronto para 3ª revisão)

Conclusão atualizada: seção 6 de `docs/analises/2026-11-30-ia03-b3-3b4a-conclusao.md`; evidências: `docs/evidencias/2026-11-30-ia03-b3-3b4a-correcao-eco-erro/`.

- [x] `tests/unit/components/atividades/EcoErroCorrecaoRevisaoIndependenteB334a.test.jsx` (`1 failed (1)` RED → `1/1` GREEN preservado intacto): snapshot ecoando `{ status: 'erro_correcao' }` antes de `setDoc` resolver preserva propagação da rejeição corrente `falha`.
- [x] `tests/unit/components/atividades/EcoErroCorrecaoB334aCorrecao.test.jsx` (`1 failed | 4 passed (5)` RED → `5/5` GREEN): eco legítimo com metadado irrelevante de UI preserva rejeição original e limpa `corrigindo`; atualização humana concorrente (`status: 'revisado'`, `notaRevisada: 9`) ou edição de resposta/nota junto de `erro_correcao` descarta operação antiga sem propagar erro; logout sem rerender ou mudança de recorte durante `await setDoc` descarta operação mesmo com eco exato; entrega já `'revisado'`/`'corrigido'` antes do clique não grava `erro_correcao`, preserva nota/status e bloqueia alteração externa para `'erro_correcao'`; controle positivo de sucesso com eco próprio preserva retorno e `onNotaChanged`.
- [x] Validações pós-edição final: zero testes existentes modificados (`25/25` hashes `OK`, `13/13` cadeias AST `expect(...)` sem normalização e `0` inversões), alvos direcionados `5/5` (`20/20`), focados atividades + IA `45/45` (`149/149`), ESLint `--max-warnings=0`, `NODE_USE_SYSTEM_CA=1 npm run build` (`50/50`), `git diff --check` limpo e suíte completa `--maxWorkers=2 --passWithNoTests` com **`589 passed | 5 skipped (594)` arquivos, `2737 passed | 11 skipped (2748)` testes, `0` falhas (`210.31s`, `exit 0`)**. Pronto para 3ª revisão independente; cota/polling/Lote B, B3.3b4b, B5, Aleatório progressivo, legado e C permanecem pendentes, gate `/api/assistencia-ia` fechado (`habilitado: false`).
### Contenção de cota — Segunda revisão: corrida entre estado e resposta (30/11/2026)

Reconexão manual anterior corrigida, 14 testes selecionados verdes. Novo teste `unit/components/aula-gamificada/CotaRespostaPollingConcorrenteRevisao.test.jsx` falha: consulta antiga de estado bem-sucedida não pode zerar cooldown mais recente de quota vindo de enviarResposta; atualmente faz nova consulta em 5 s. Exigir controle de ordem dos eventos, inclusive erro comum antigo/comando e retomada nova após prazo sem duplicação. Testes recebidos intactos; lint/diff limpos, hashes 25/26 (useEntregas de frente paralela). Build/suíte completos não repetidos nesta revisão por falha comprovada. Relatório `docs/analises/2026-11-30-incidente-cota-jogos-segunda-revisao.md`.

### Contenção de cota — Correção P2: corrida polling × quota (30/11/2026; pronto para 3ª revisão)

Conclusão atualizada: seção 6 de `docs/analises/2026-11-30-incidente-cota-jogos-conclusao.md`; evidências: `docs/evidencias/2026-11-30-incidente-cota-jogos-correcao-corrida-polling/`.

- [x] `tests/unit/components/aula-gamificada/CotaRespostaPollingConcorrenteRevisao.test.jsx` (`1 failed (1)` RED → `1/1` GREEN preservado intacto): `GET /estado` antigo finalizado com HTTP 200 após `503 SERVICE_QUOTA_EXCEEDED` de `enviarResposta` não cancela cooldown `60 s` nem restaura `conectado` antes do prazo.
- [x] `tests/unit/components/aula-gamificada/CotaPollingCorridaCorrecao.test.jsx` (`5 failed (5)` RED → `5/5` GREEN): cota via `enviarComando` durante `GET` em voo não é apagada por HTTP 200 anterior e restaura somente após nova consulta pós-prazo; erro HTTP 500 tardio de polling pré-quota não rebaixa `indisponivel` para `reconectando`, não sobrescreve erro de quota nem agenda backoff curto; segundo evento de cota (`Retry-After: 90`) estende prazo e cancela timer antigo sem duplicar tentativa; consulta obsoleta que termina após expiração do deadline não restaura `conectado` diretamente e dispara 1 nova consulta válida pós-prazo; preserva estado/recibo/visibilidade (`hidden -> visible`) durante cooldown pós-corrida e conserva `reconectar()` imediato em erro comum sem quota.
- [x] Validações pós-edição final: zero testes existentes modificados (`28/28` hashes `OK`, mantendo `useEntregas.js` intacto no estado paralelo IA-03 b4a P2), alvos direcionados `7/7` (`20/20`), focados Aula Gamificada `41/41` (`152/152`), ESLint `--max-warnings=0`, `NODE_USE_SYSTEM_CA=1 npm run build` (`50/50`), `git diff --check` limpo e suíte completa `--maxWorkers=2 --passWithNoTests` com **`591 passed | 5 skipped (596)` arquivos, `2743 passed | 11 skipped (2754)` testes, `0` falhas (`201.59s`, `exit 0`)**. Pronto para 3ª revisão independente; **quota já esgotada não é recuperada por código**; Lote B estrutural, restabelecimento/capacidade em produção, 3ª revisão IA-03 b4a, B3.3b4b, B5, Aleatório progressivo, legado e C permanecem pendentes, gate `/api/assistencia-ia` fechado (`habilitado: false`).
### IA-03 B3.3b4a — Terceira revisão independente aprovada (30/11/2026)

Reproduções P1/P2 intactas verdes; focados 45 arquivos/149 testes aprovados. Suíte completa atual: **591 arquivos aprovados e 5 ignorados; 2743 testes aprovados, 11 ignorados, zero falhas**, 209,50 s, exit 0. Build 50/50 após suíte, lint limpo, AST 13/13 sem normalização e diff check limpo. Hashes 24/25; única divergência é useSalaGamificada.js de correção de cota paralela, registrada separadamente; demais protegidos de b4a coincidem. Contagem inclui testes novos da frente de cota, sem substituir sua revisão específica. Relatório `docs/analises/2026-11-30-ia03-b3-3b4a-terceira-revisao.md`; aprovação local supera bloqueios P1/P2 históricos. Sem chamada IA/dado real/publicação; gateway b4b e capacidade de produção pendentes.
### Contenção de cota — Terceira revisão independente aprovada (30/11/2026)

Reproduções independentes e demais alvos: **7 arquivos/20 testes aprovados**. Suíte completa própria: **591 arquivos aprovados, 5 ignorados; 2743 testes aprovados, 11 ignorados, zero falhas**, 185,02 s, exit 0. Build 50/50 após testes; lint dos cinco produtivos/diff limpos; hashes protegidos 28/28 OK. Nenhum código/teste alterado nesta revisão. Relatório `docs/analises/2026-11-30-incidente-cota-jogos-terceira-revisao.md` supera bloqueios anteriores do Lote A. Validação local não restabelece quota nem certifica capacidade de turma cheia: Lote B e produção continuam pendentes, sem billing/deploy.
### Aula Gamificada — Lote B estrutural (especificado, 30/11/2026)

Contrato `AULA_GAMIFICADA_LOTE_B_SPEC.md`. Novos testes previstos: domínio `unit/aula_gamificada_estado_leitura.test.js`, integração `integration/aula_gamificada_estado_leitura.test.js`, contrato `contract/aula_gamificada_leitura_consistente.test.js` e medição `integration/aula_gamificada_custo_leitura_v2.test.js`.

- [ ] Equivalência legado/novo em todas modalidades, fases e papéis, relógio controlado, eu/recibo/faces e ranking acumulado sem antecipar gabarito/pontos.
- [ ] GET preparado: zero listagens de participantes/respostas; <=8 docs aluno/<=3 docente incluindo autorização. Revogação/matrícula atual e isolamento entre professores/alunos/grupos preservados.
- [ ] Atomicidade de deltas/projeções, replay sem pontos duplicados, concorrência entre alunos, readonly no adaptador Admin e todos os reads antes dos writes.
- [ ] Bootstrap de sala antiga sem reiniciar estado; custo frio explícito; projeção corrupta não causa tempestade de rebuild. Orçamento de bytes/transações e custo de mutações/retries medidos.
- [ ] Adaptação do teste de medição existente autorizada especificamente em 30/11/2026 (“autorizo”), somente contador/categorias, preparação e expectativas de custo; manter cenários 1/15/30/60 alunos/auth e explicitar custos frio/quente. TDD/regressões/lint/build/suíte completa/hashes/diff e revisão independente obrigatórios.

Ainda sem implementação/testes executados nesta rodada. Redução O(1) não garante franquia Spark para aula longa; entregar orçamento por tamanho de turma e duração. Sem migração/publicação/billing.


## Jogos avaliativos e ciclo de salas — 30/11/2026
Novos testes `jogos_atividades_ciclo` (serviço/contrato/interface): acesso atual, progresso independente, idempotência, prazo, recibos, congelamento, arquivamento, preservação de notas e navegação. Suíte existente permanece intocada.

Complemento da revisão independente (30/11/2026): gestão bloqueia respostas abertas pendentes antes de arquivar/reiniciar; Natação remota mostra percurso de participação por etapas, sem antecipar acertos a partir de pontos privados. Três novas reproduções Red/Green aprovadas; avaliação acadêmica por acertos permanece intacta.

Validação final do lote jogos/atividades (30/11/2026): seis arquivos novos (`integration/jogos_atividades_ciclo.test.js`, `integration/jogos_atividades_boletim.test.js`, `contract/jogos_atividades_ciclo.test.js`, `unit/components/aula-gamificada/JogosAtividadesCiclo.test.jsx`, `PortalJogosAtividadesCiclo.test.jsx`, `RemotoPollingAtividadesCiclo.test.jsx`), 47 testes novos. Suíte completa final sem build concorrente: 597 arquivos aprovados/5 ignorados; 2790 testes aprovados/11 ignorados/zero falhas, exit 0, 145,17 s. Build final 50/50, exit 0. Lint sem erros, um aviso preexistente. Rodada com build concorrente teve sete timeouts e foi integralmente repetida, sem alterar timeouts/assertivas/testes antigos.

Publicação consolidada de 30/11/2026 concluída: código 3703a55 em produção, Vercel READY e regras Firestore publicadas; smoke público 10/10. Homologação autenticada real/capacidade de turma continuam pendentes. Registro em `docs/analises/2026-11-30-publicacao-consolidada.md`.


## Contador administrativo de consumo — 30/11/2026
Novos testes consumo_admin de domínio/SDK/serviço/HTTP/UI; preservar todos os testes antigos. Cobrir janela Pacífico/DST, autorização owner-only, precisão declarada, falhas sem zero fictício, transações/retries/lotes e ausência de PII.

Quarta revisão01/12: `consumo_r3_c1_gravacoes_diferidas.test.js` cobre identidade por entrada no buffer, overwrite/create/delete, múltiplas salas/contas, callbacks, retries, aborto e replay. Reproduções independentes dos handlers confirmam todas as gravações ao vivo/remotas atribuídas ao responsável validado. `aula_gamificada_j3_emulador.test.js` e `aula_gamificada_lote_b_emulador.test.js` reexecutados no emulador local: quatro testes aprovados, incluindo ordem de transação, isolamento por regras e30 respostas concorrentes. Homologação autenticada real não é substituída por esses testes.

## Lote B — implementação local em 01/12/2026
Novos testes `aula_gamificada_estado_leitura` (domínio e integração), contrato `aula_gamificada_leitura_consistente` e suporte MVCC sintético. Cobrem projeções por papel, recibos individuais, atraso do relógio, revogação, bootstrap único, versões/corrupção, retries/replay, concorrência, nomes de chaves especiais e tamanho. Complementar equivalência multimodal e custo frio/quente/mutações. Teste existente de medição tem somente adaptação previamente autorizada; nenhum outro teste existente pode ser alterado. Matriz de mutações em `docs/evidencias/2026-12-01-aula-gamificada-lote-b/matriz-mutacoes.md`.

Reparo Lote B: novos 5 testes de owner/aluno/outro docente, confirmação, versão, replay, diagnóstico sanitizado e rota POST privada; sem alterações extras em testes existentes.

## Ajustes P2 Jogos/Filtros (J1–J5) e Consumo por Usuário (C1–C3) — 01/12/2026
Novos testes de regressão sem alteração de testes antigos:
- `tests/integration/aula_gamificada_ajustes_j1_j5.test.js`: J1 (`nova_versao` sem herança de `colunaPorTurma`, prévia em `ag_<novoCodigo>_<turmaId>`) e J3 (transição `ao_vivo → remota → ao_vivo` antes do início sem corromper projeções).
- `tests/unit/components/aula-gamificada/EditarSalaEConsumoAjustes.test.jsx`: J2 (campos de `avaliacao` obrigatórios ao converter para avaliativa), J5 (desmarcar questão incompatível já selecionada) e C3 UI (alerta com `eventosDescartados > 0`, filtros de período e módulos).
- `tests/unit/consumo_usuario_c1_c3.test.js`: C1 (`responsavelUid` propagado após `autorizarAluno` e em `minhasAvaliacoes` / `catalogo`) e C2 (rejeição de data inválida, invertida e período `> 7 dias` incluindo limite único).

## Ajustes da segunda revisão (R2-J3, R2-C1, R2-C2) — 01/12/2026
Novos testes sem alteração de testes antigos:
- `tests/integration/aula_gamificada_j3_transacao_ordem.test.js`: R2-J3 ordem estrita leitura-antes-de-escrita com `StoreComOrdemFirestore` e `FirestoreRevisaoStore` sintético em `ao_vivo → remota → encerrar sem entrada → nova_versao ao_vivo`, troca simples, idempotência e rollback.
- `tests/integration/aula_gamificada_j3_emulador.test.js`: R2-J3 no emulador real (`describe.skipIf(!local)` quando `FIRESTORE_EMULATOR_HOST` estiver disponível).
- `tests/integration/consumo_r2_c1_c2.test.js`: R2-C1 em handlers reais (`RevisaoAutonoma` e `AulaGamificada` com `instrumentarFirestoreAdmin` e `criarTelemetriaServidor`) para aluno com `prof_A` e `prof_B`, `POST /sessoes` spoof 403/autorizado, callback tardio e requisições concorrentes sem caminhos/PII; R2-C2 janela inclusiva de 7 vs 8 dias antes do `fetcher`, extremos isolados, DST 23h/25h e totais Monitoring preservados.

## Ajuste da terceira revisão (R3-C1 — gravações diferidas) — 01/12/2026
- `tests/integration/consumo_r3_c1_gravacoes_diferidas.test.js`: handler real → `AulaGamificadaService` → `EstadoLeituraService` (buffer intermediário) → `FirestoreRevisaoStore` → `instrumentarFirestoreAdmin` → `criarTelemetriaServidor` para `entrar`, `responder` e `avancar` em modo ao vivo e remoto; valida todas as gravações confirmadas com ator opaco e responsável corretos, pré-autorização neutra (`responsavelUid: null`), aluno com dois professores (`prof_A` e `prof_B`), requisições concorrentes, callback tardio, idempotência sem gravações extras, overwrite/`create`/`delete`/multi-sala no buffer, retry emitindo apenas no commit vencedor, falha de commit sem emitir sucesso, ausência de metadados nos documentos acadêmicos e ausência de `loginKey`/caminhos/textos na telemetria.

## Lote A — Todos os níveis · progressivo (Revisar sozinho) — 02/12/2026
Novos testes sem alteração de testes antigos (`SelecaoConteudo.test.jsx`, `ResgateSelecao.test.jsx`, `revisao_autonoma_v2_dominio.test.js`, `selecao_progressiva.test.js`, `revisao_autonoma_progressiva.test.js` e `MultiniveisProgressivo.test.jsx` preservados com SHA-256 conferidos):
- `tests/unit/selecao_progressiva.test.js`: cotas 3/2/1 para 6 questões, redistribuição com níveis ausentes, `usarTodas` preservando composição real (inclusive 54 questões), sorteio interno sem reposição, ordenação `facil → medio → dificil`, rejeição explícita acima do disponível/limite (`MAX_QUESTOES_SESSAO = 60`) e `planejarFasesPorQuantidade` com última fase parcial.
- `tests/integration/revisao_autonoma_progressiva.test.js`: handler real + serviço em Plataforma V2 (`26` questões em `7` fases com última parcial) e jogos (`14` questões em Quiz, Associação só com pares), isolamento por professor/série/revogação, idempotência e colisão `fixa` vs `progressiva` (409), histórico e "Repetir erros" sem rotular como nível único.
- `tests/unit/components/revisao-autonoma/MultiniveisProgressivo.test.jsx`: UI real → `fetch` ligado ao handler real → serviço → snapshot salvo para `Todos os níveis · progressivo`, `Usar todas as questões disponíveis`, dois professores no mesmo tema sem troca silenciosa no `focus` e retry idempotente após falha 503.
- **Correções R1–R3 (`docs/prompts/2026-12-02-antigravity-progressivo-correcao-r1.md`):**
  - `tests/unit/selecao_progressiva_r2_cotas.test.js`: arredondamento determinístico dos maiores restos (Hamilton `3:2:1`) para `1..12` em banco abundante (`100/100/100`, validando `4 → 2/1/1`, `5 → 2/2/1`, `6 → 3/2/1`), saturação assimétrica sem enviesar fáceis, níveis ausentes, sorteio sem reposição e `usarTodas` com composição real.
  - `tests/integration/revisao_autonoma_lote_a_r1_r3.test.js`: R1 (`schema === 1` concluída com erros + `repetirSessaoId` + `usarTodas: true` via HTTP real gravando todos os erros elegíveis sem snapshot vazio, retomada GET 200, idempotência, conflito 409, isolamento 404, revogação 403, conclusão e 422 sem erros); conclusão fim-a-fim da Plataforma V2 em `1`, `25`, `26` e `60` questões (`100` pts/acerto, última fase parcial exata, zero perda/duplicação); rejeição `422` por limite operacional (`usarTodas > 60`) e por orçamento real de bytes (`> 900_000` bytes com `40` questões válidas densas abaixo de `60`).
  - `tests/unit/components/revisao-autonoma/LoteACorrecaoR3.test.jsx`: R3 (UI → HTTP → Serviço → snapshot com acervo `65`, `Todos os níveis · progressivo` em `6` com `usarTodas` desligado exibindo `2 fases` e `3/2/1` na prévia e `5 → 2/2/1`, gravando snapshot com `6` questões e fases `[4, 2]`; rejeição 422 clara de `usarTodas: true` em acervo `65` sem criar sessão).


## Lote B — Desacoplamento de recebimento e projeções concorrentes — 02/12/2026
Novos testes sem alteração de testes não autorizados (`aula_gamificada_custo_leitura_v2.test.js:8,10`, `aula_gamificada_estado_leitura.test.js:3` e `aula_gamificada_lote_b_emulador.test.js:18,32` adaptados mediante autorização específica `autorizo`/`A`):
- `tests/integration/aula_gamificada_concorrencia_projecoes.test.js`: confirma `responder()` com apenas `2` escritas privadas (`0` em sala/projeções), consolidação em lote único pelo `estado(professor)`, `0` escritas em `estado(professor)` subsequente sem novas respostas, `<= 8` leituras e `0` listagens em `estado(aluno)`, idempotência antes e depois da consolidação, recuperação após falha transitória na consolidação e `comandar()` + sincronização de notas no Diário sem depender de `estado(professor)` prévio.
- `tests/integration/aula_gamificada_concorrencia_emulador.test.js`: em emulador Firestore local, valida `30` respostas simultâneas (`0` rejeições, `30` tentativas, consolidação e encerramento com `1000` pts/aluno) e concorrência real entre `responder()` e `comandar('encerrar_rodada')` mantendo consistência entre confirmadas e rejeitadas com HTTP `409`.
- **Correção R-C1 (`docs/prompts/2026-12-02-antigravity-concorrencia-orcamento-r1.md`):**
  - `tests/integration/aula_gamificada_orcamento_r1.test.js`: detecta crescimento por histórico acumulado (`30` e `60` alunos em `1`, `5` e `20` rodadas mantêm `pollDocente` constante em `64` e `124` leituras com `0` escritas sem delta); valida consolidação após `19` rodadas preservando acumulados individuais e de equipes (`pontosEquipes`) contra referência canônica; cobre `Memória`, `Heróis`, `Acerte ou Perde`, `nova_versao` (reinício), isolamento e orçamento realista `15/50min` por papel/alunos/rodadas/intervalos sem reutilizar `(6*n+2)`.
  - `tests/integration/aula_gamificada_concorrencia_orcamento_emulador.test.js`: valida no emulador local `30` respostas simultâneas + `3` polls docentes simultâneos + encerramento/revelação com `5000` pts/aluno após `5` rodadas.

## Planejamento02/12/2026 — seleção progressiva e adaptação multijogo
Testes novos ainda a implementar, sem autorização para alterar testes existentes: `selecao_progressiva.test.js`, `revisao_autonoma_progressiva.test.js`, `MultiniveisProgressivo.test.jsx`, `questoes_variantes.test.js`, `questoes_adaptacao_automatica.test.js`, `questoes_variantes_acesso.test.js`. Cobrir UI→HTTP→serviço/snapshot, níveis/redistribuição/usar todas, mais de10/24 questões e última fase parcial, origem/série/matrícula, legado/idempotência/retomada, formatos pedagogicamente válidos, gatilhos manual/IA/importação, revisão/publicação, resposta tardia/cancelamento, falta de chave/contexto, nenhuma exposição de gabarito futuro, nenhuma escrita de notas ou geração real de IA nos testes. Contratos em `JOGOS_SELECAO_PROGRESSIVA_SPEC.md` e `QUESTOES_MULTIJOGO_AUTOMATICAS_SPEC.md`; plano em `docs/plans/2026-12-02-questoes-multijogo-progressivo.md`.

## Estúdio de Apresentações V2 (S1 e S2) — 02/12/2026
Novos testes sem alteração de testes antigos (21 hashes SHA-256 conferidos em `docs/evidencias/2026-12-02-apresentacoes-v2/baseline-hashes.txt`):
- `tests/integration/apresentacoes_fluxo_v2.test.js` (S1): integração real `criarHandlerApresentacoes` → `ApresentacoesService` → `GeminiGratisGateway` (transporte `fetch` simulado) para tema livre, trecho de PDF (`<= 24.000` chars), `planoId`/`etapaIds` próprio e bloqueio de plano alheio sem chamar Gemini; confirma `1` chamada por ação, modelo exato (`gemini-3.1-flash-lite` / `gemini-3.8-flash`), erros sanitizados (`400`, `401`, `403`, `404`, `429`, `500`, `503`), timeout, resposta vazia, `finishReason != STOP` e JSON inválido sem retry/fallback/reparo.
- `tests/unit/components/ApresentacoesGeracaoV2.test.jsx` (S1): `EstudioApresentacoesConteudo` → handler real → `ApresentacoesService` → `GeminiGratisGateway` validando estados explícitos (`Validando entrada`, `Aguardando geração`, `Pronto para revisão`, `Cancelado`, `Falha`) sem porcentagem falsa, bloqueio síncrono de duplo clique (`1` chamada), botão `Cancelar geração` preservando rascunho anterior e descartando resposta tardia, preservação em falha `429` e descarte de resposta tardia ao trocar `uid`.
- `tests/unit/components/ApresentacoesLayoutsV2.test.jsx` (S2): estruturas visuais distintas para os 7 layouts (`capa`, `conteudo`, `comparacao`, `sequencia`, `grafico`, `quiz`, `solido`), aplicação dos 3 temas (`vibrante`, `documental`, `minimalista`), preservação integral de texto longo com sugestão editorial não destrutiva, `useReducedMotion()`, ocultação de resposta do quiz até revelar, ausência de notas privadas no `PlayerSlides` e alternância de layout no `EditorSlides` com `0` chamadas `fetch`.
- `tests/unit/components/ApresentacoesCorrecaoR1.test.jsx` (R1 — S-R1..S-R5): confirma que `Cancelar geração` não aparece nem libera edição durante `salvar` (preservando rascunho), que cancelar durante `obterToken()` pendente impede `fetch` posterior (`0` chamadas), que `Cancelar A → iniciar B → resolver A` mantém B bloqueada impedindo clique C, que `comparacao` mantém grupos `Frente A`/`Frente B` estáveis nas etapas `1..4` sem migração nem exposição futura, e que `quiz` e `solido` preservam `imagem/alt`, subtítulo e pontos sem expor `notas` ou gabarito oculto.

## Central de Avaliações — Fase 1 (03/12/2026)
Novos testes sem alteração de testes antigos (`CF-01..CF-15` conforme `specs/CENTRAL_AVALIACOES_FASE1_TESTS_SPEC.md`):
- `tests/unit/central_formularios_modelo.test.js` (`CF-01`, `4/4`): 6 tipos fechados, limites operacionais, IDs estáveis/proibidos, seleção exclusiva, NA distinto de omitido/zero e autoavaliação `0–10` até 2 decimais (incluindo `0`).
- `tests/unit/central_formularios_modelos_jogos.test.js` (`CF-02`, `3/3`): fábricas completas `jogos_comissao_v1` (18 perguntas) e `jogos_estudantes_v1` (14 perguntas), cópia imutável e ausência de conversão em nota oficial ou sincronização com Diário.
- `tests/integration/central_formularios_publicacao.test.js` (`CF-03/04`, `2/2`): revisão otimista com `409`, snapshot imutável por turma, duas turmas independentes, replay idempotente, payload alterado `409` e zero escrita no Diário/jogos.
- `tests/integration/central_formularios_acesso.test.js` (`CF-05`, `2/2`): token/sessão verificados, origem externa `403`, corpo `> 256 KiB` `413`, dono alheio `403`, matrícula removida/vínculo revogado `403`.
- `tests/integration/central_formularios_respostas.test.js` (`CF-06/07`, `2/2`): rascunho parcial/conflito, envio atômico removendo rascunho, replay idempotente com `0` escritas mesmo após prazo, bloqueio de novo envio após prazo e proteção contra sobrescrita `409`.
- `tests/integration/central_formularios_recebimento.test.js` (`CF-12`, `1/1`): contagens coerentes com revogação (`totalHistorico`, `ativos`, `recebidos`, `pendentes`, `indisponiveis`) sem ler `respostas/*` e detalhe individual autorizado.
- `tests/integration/central_formularios_custo.test.js` (`CF-13`, `1/1`): medição `1/30/60` alunos via `instrumentarFirestoreAdmin` (`modulo: 'atividades'`, `atorUid` opaco do aluno), custo O(1) (`7` leituras, `2` gravações por envio) independente do número de colegas, replay `0` gravações.
- `tests/integration/central_formularios_emulador.test.js` (`CF-08/14`, `2/2` no emulador local): `30` envios simultâneos, replay concorrente, concorrência envio vs encerramento e negação `403` no SDK cliente por `firestore.rules`.
- `tests/unit/components/CentralFormulariosEditor.test.jsx` (`CF-11/15`, `2/2`), `tests/unit/components/CentralFormulariosAluno.test.jsx` (`CF-09/15`, `2/2`) e `tests/unit/components/CentralFormulariosPortal.test.jsx` (`CF-10`, `2/2`).
- **Correção R1 (`C-R1..C-R10`):**
  - `tests/integration/central_formularios_correcao_r1.test.js` (`4/4`): fluxo integrado `publicação (enviadoEmMs: null) → lista Portal → envio` com `responsavelUid` fixado após autorização canônica, paginação real no `FirestoreStore` (`20 + 10` em `30` atribuições), matriz completa de revogação (`vinculo.revogado`, destinatário revogado, matrícula removida) e compatibilidade Django verificada.
  - `tests/unit/components/CentralFormulariosCorrecaoR1.test.jsx` (`1/1`): edição de opções, opção exclusiva, texto de ajuda, reordenação de perguntas preservando IDs e proteção de saída/IDs únicos.
  - Reproduções da revisão: `CentralFormulariosRevisaoFase1.test.jsx` (`3/3`), `central_formularios_revisao_estado.test.js` (`2/2`) e `central_formularios_revisao_revogacao.test.js` (`1/1`) aprovados; `central_formularios_revisao_paginacao.test.js:9` mantido intacto com mock sem suporte a `cursor`.

## Lote B — Adaptação automática multijogo e padrão de 4 alternativas (03/12/2026)
Novos testes sem alteração de testes antigos:
- `tests/unit/questoes_variantes.test.js`: conversões determinísticas (`multipla_escolha`, `pares`, `ordenacao`, `resposta_aberta`), padrão de `4` alternativas (`A..D`), rejeição de placeholders/vazias/duplicadas e de ordenação sem critério explícito, resolução por modalidade sem afrouxar `validarTipoModalidade`, invalidação por edição da origem e prévia retroativa de `54` questões (`51` múltipla escolha / `3` pares).
- `tests/integration/questoes_adaptacao_automatica.test.js`: ciclo manual, importação e IA agrupada (`1` chamada para formatos faltantes, sem I/O de IA em transação), descarte de resposta tardia em edição concorrente, preservação da origem sem chave/cota, aprovação separada de variantes e resolução real em `RevisaoAutonomaService` (catálogo sem duplicatas + sessão para os 9 jogos) e `AulaGamificadaService` (salas).
- `tests/contract/questoes_variantes_acesso.test.js`: isolamento por professor/turma/matrícula, bloqueio de variantes não aprovadas/revisadas, ausência de gabaritos futuros no catálogo/DTO do aluno e ausência de escrita em notas/Diário.
- `tests/unit/components/MultijogoAdaptacaoUI.test.jsx`: `BancoQuestoes` e `GeradorIAQuestoes` exibindo prontidão por formato/jogo, revisão conjunta, complementação e retry só dos formatos faltantes.


## 03/12/2026 — Central de Avaliações/Formulários, Fase1
Aprovação de implementação local, ainda sem testes/código nesta preparação. Matriz detalhada `CENTRAL_AVALIACOES_FASE1_TESTS_SPEC.md` (CF-01..CF-15) e contrato `CENTRAL_AVALIACOES_FASE1_SPEC.md`. Criar testes novos `central_formularios_*` e componentes `CentralFormularios*`: tipos/NA/opcionais, modelos sem nota oficial, publicação imutável, acesso por contexto atual, envio/recibo idempotentes, revisão/rascunho, Portal nas mesmas abas,30 envios e encerramento concorrentes, rules server-only e consumo medido. Provar zero escritas em notas/atividades do Diário; leitura de cadastro é permitida. Escalas1–5 e autoavaliação numérica opcional0–10 são percepções; validar faixa/finitude/até2 decimais, zero distinto de ausência e reflexão final textual. Nenhuma autorização para modificar testes existentes ou chamar IA/banco real.


### 03/12/2026 — Reproduções independentes da Central, revisão1
Novos testes de aceite: `CentralFormulariosRevisaoFase1.test.jsx` (perda de edição durante save, colisão de IDs após reabrir, revisão com retorno do pai); `central_formularios_revisao_paginacao.test.js` (30 atribuições em duas páginas); `central_formularios_revisao_estado.test.js` (enviadoEmMs:null aberto/encerrado); `central_formularios_revisao_revogacao.test.js` (vínculo revogado com matrícula/destinatário ativos). Resultado inicial:6 RED e1 GREEN, conforme evidências da revisão. Corrigir produção mantendo aceites. Nenhuma autorização para modificar testes antigos. CF-11 e CF-10 não podem ser considerados concluídos apenas pelas fixtures anteriores.


### 03/12/2026 — Quatro alternativas multijogo (planejado)
Nos novos testes de variantes/adaptação, cobrir quatro alternativas padrão para múltipla escolha manual/IA, importação preservada, uma correta e distratores não vazios/duplicados, IDs e embaralhamento até snapshot/UI de cada jogo compatível; legado2/3/>4 preservado, complementação revisável sem contexto não inventada, pares/ordenação sem imposição artificial de alternativas. Ainda não implementado; não alterar testes antigos sem autorização.

### 03/12/2026 — Central, segunda revisão R1
Novos testes: `CentralFormulariosSegundaRevisao.test.jsx` (headers Django no acompanhamento/paginação, limpeza de dados após troca de conta, publicação com alterações locais) e `central_formularios_revisao_r1_revogados_paginacao.test.js` (21 atribuições revogadas antes de22ª ativa). Resultado inicial5 RED; corrigir implementação sem enfraquecer aceites. Reproduções anteriores de edição/IDs/estado/revogação agora GREEN. Store simulado de paginação anterior precisa contrato de cursor, somente após autorização específica; não eliminar verificações de quantidade. Matriz e evidências no relatório da segunda revisão.

### 03/12/2026 — Multijogo Lote B, revisão1
Novo `tests/integration/questoes_multijogo_revisao_b.test.js`: schema canônico real respostaCorreta, hash alterado por gabarito, pares normalizados, padrão4 em criação, IA MC válida, compatibilidade no seletor e mesma geração concorrente idempotente.7 RED iniciais. Corrigir produção preservando aceites; fixtures inventadas de correta/pares planos não comprovam integração. Exigir SDK/emulador e UI→HTTP→snapshot→resposta nos nove jogos, sem gabaritos futuros expostos. Nenhuma autorização de alteração de teste antigo nesta revisão.

### 03/12/2026 — Central, terceira revisão R2
Novo `CentralFormulariosTerceiraRevisao.test.jsx`: página real de acompanhamento preserva provider Django; revogar→refresh→ler resposta libera mutação; mudança de conta com mesmo recurso remove imediatamente dados privados antes da resposta HTTP.3 RED iniciais; manter aceites e corrigir implementação. Dirigidos anteriores40 GREEN e1 falha de fixture sem cursor,2 ignorados. Não aceitar somente teste de componente com headers corretos se wrapper real perde provider.

Complemento da terceira revisão: `central_formularios_terceira_revisao_paginacao.test.js` prova21 revogados recentes deA+ativaA posterior ao lote e ativaB muito antiga. Esperado ambas acessíveis; resultado inicial apenasB (RED). Corrigir cursor/merge entre origens, mantendo limites e continuação.

### 03/12/2026 — Multijogo Lote B, segunda revisão R1
Novo `questoes_multijogo_segunda_revisao.test.js`: deduplicação entre duas instâncias reais do serviço, contexto do gateway inclui gabarito/critério, legado6 editável e aprovação impede variante substituída após prévia (4 RED); validação do payload canônico com batch.set SDK real sem commit/rede (1 GREEN). Manter os7 aceites anteriores. Prova dos nove jogos em Map não equivale a emulador ou UI/resposta integrada. Alterações de fixtures antigas dependem de autorização específica.

### 03/12/2026 — Central, quarta revisão R3
Novo `CentralFormulariosQuartaRevisao.test.jsx`: corpoJSON do PATCH deA resolve depois de troca paraB/403 sem restaurar dados deA; Portal mantém botão de continuação com formularios:[]+proximoCursor e nenhuma outra atividade.2 RED iniciais. Manter46 dirigidos anteriores; fixture antiga sem cursor continua sem autorização para edição. Corrigir fonte e provar página real/HTTP, não apenas filho isolado.

### 03/12/2026 — Multijogo, terceira revisão R2
Novo `questoes_multijogo_terceira_revisao.test.js`: relógio injetado e dois stores com persistência/transações comuns provam tentativaA expirada→B retomada/concluída→A tardia não sobrescreveB; requestId antigo após editar fonte/revisão retorna409, não replay novo indevido.2 RED iniciais; corrigir implementação sem mudar aceites. Manter64 dirigidos e emulador real dos9 jogos; registrar timeouts de infraestrutura explicitamente. Fixtures antigas seguem sem autorização de edição.

### 03/12/2026 — Central, quinta revisão R4
Reproduções de JSON tardio e Portal vazio+cursor GREEN, incluindo integração serviço→HTTP→Portal com215 revogados/1 ativo;51 dirigidos GREEN,1 fixture antiga de paginação falha e2 ignorados. Quatro fixtures de Portal também falham por mocks globais/sequenciais. Escopo exato de cinco adaptações e verificações preservadas em `docs/analises/2026-12-03-central-avaliacoes-quinta-revisao.md`; aguardar autorização específica antes de alterar. Build/lint independentesEXIT0, hashes9/9 e5/5.

### 03/12/2026 — Central: cinco fixtures autorizadas
Autorização expressa aplicada somente a BoletimFalhaSecao, PortalJogosAtividadesCiclo, PortalHistoricoRedacoes, PortalRetencao e central_formularios_revisao_paginacao. Mocks separam API de formulários sem consumir sequência/contagem do boletim; store simula timestamp/cursor exclusivo atual. Todas as asserções originais idênticas ao baseline. RED5 falhas; GREEN9/9 dos cinco arquivos e60 dirigidos Central/Portal aprovados (2 emulador ignorados). Evidências `docs/evidencias/2026-12-03-central-fixtures-autorizadas/`; nenhuma autorização estendida a testes Multijogo.

Resultado consolidado após cinco adaptações: suíte global675 arquivos aprovados/4 falharam/11 ignorados,3181 testes aprovados/18 falharam/21 ignorados. Restam apenas banco7/complementos1/jogos9/medição1 do Multijogo (fixtures2/3 alternativas não autorizadas nesta tarefa); Central/Portal sem falhas. Os dois testes de reserva/replay passaram, sem revisão do outro lote nesta tarefa.

### 03/12/2026 — Multijogo: quatro fixtures autorizadas
Autorização expressa para acrescentar alternativas até quatro somente em `aula_gamificada_banco`, `aula_gamificada_complementos_revisao`, `aula_gamificada_jogos` e `aula_gamificada_medicao_leituras`. Nove linhas inseridas; comparação integral garante IDs, gabaritos e todas as asserções originais intactos. RED18 falhas; GREEN23/23 aprovados. Suíte global680 arquivos aprovados/12 ignorados,3204 testes aprovados/22 ignorados,zero falhas,EXIT0. Evidências em `docs/evidencias/2026-12-03-multijogo-fixtures-autorizadas/`. Nenhuma mudança em fonte produtiva, prazo ou verificações do emulador.

### 03/12/2026 — Multijogo R3: quarta revisão independente
Novo `questoes_multijogo_quarta_revisao.test.js`:2 casos em voo (store comum e stores distintos), troca de formato/gabarito409, marcador preservado, uma chamada IA e descarte após edição. Sem editar testes existentes. Dirigidos96 aprovados; emulador R3+nove jogos2 aprovados com diagnóstico CLI30s. Comando padrão5s falha no teste monolítico dos9 jogos; aguarda autorização específica de prazo, sem enfraquecer verificações. Build/lintEXIT0; hashes9/9 e5/5. Relatório `docs/analises/2026-12-03-questoes-multijogo-quarta-revisao.md`.

### 03/12/2026 — Prazo autorizado do teste dos nove jogos
Somente `it(..., 30_000)` em `questoes_multijogo_emulador_real.test.js`; comparação integral prova demais bytes intactos. Firestore Emulator local com comando normal, sem `--testTimeout`:3 arquivos/4 testes aprovados,EXIT0,11,22s (nove jogos + R3 + divergências em voo). Pendência de prazo encerrada. Evidências na quarta revisão Multijogo, `prazo-autorizado.log/json`.

## Nota calculada de formulários — 03/12/2026
Adendo autorizado: `FORMULARIOS_NOTA_CALCULADA_SPEC.md`. Nota configurável apenas no acompanhamento docente, sem lançamento automático no Diário. PUT `/api/formularios/aplicacoes/[id]/calculo-nota`; configuração em `aplicacoesFormularios/{id}.calculoNota`, histórico em `operacoes/{requestId}`. Testes novos de domínio, HTTP/serviço/store e UI conforme adendo.

## Tabela de notas — 04/12/2026
Adendo autorizado `FORMULARIOS_TABELA_NOTAS_SPEC.md`: GET privado paginado de notas resumidas e tabela no acompanhamento, sem Diário.

## 04/12/2026 — Especificação do envio opcional de formulários ao Diário
Implementação autorizada: matriz ED-01..ED-13 em `FORMULARIOS_ENVIO_DIARIO_SPEC.md`. Novos testes de conversão/seleção, autorização e DTO, prévia/confirmar/idempotência/concorrência, emulador real e componentes. Preservar RN-68, notas ausentes/zero e publicação separada do Portal. Nenhum teste existente pode ser alterado para aprovar a implementação; homologação usa somente dados sintéticos, sem lançamentos reais.

## 04/12/2026 — Publicação incremental do Portal
Matriz PI-01..PI-08 em `PORTAL_PUBLICACAO_INCREMENTAL_SPEC.md`: comparação acadêmica, no-op0writes, alteração individual, escopo por turma/período, limpeza/zero, isolamento/concorrência/atomicidade reais, contrato da tela e publicação conjunta com envio opcional ao Diário. Criar testes novos unit/integration/components/emulador, preservar integralmente testes antigos e ramo legado. Suíte completa/lint/build e revisão independente antes de produção.

## Histórico de jogos arquivados — 04/12/2026
- `portal_jogos_historico.test.js`: DTO de arquivo concluído/parcial/publicado, legado ativo, leituras sem mutação de respostas/notas.
- `PortalJogosHistorico.test.jsx`: segregação entre abas, títulos iguais preservados, datas de aplicações distintas, data ausente, acesso ao resultado e participação parcial sem jogar.

## Compilação portátil do exportador PPTX — 04/12/2026
- Webpack cliente deve respeitar os mapeamentos browser:false da versão instalada do PptxGenJS, sem importar node:fs/node:https. Servidor mantém resolução original.
- Teste real de compilação cliente executa bundle sem Node e gera PPTX editável. Build de produção usa Webpack; sem alterações acadêmicas ou migrações.

## Conferência de pendências — exclusão/publicação de formulários
Validar conjunto local de exclusão sem respostas, bloqueio opcional de duplicatas abertas, seleção explícita de turma e textos atualizados. Teste novo `formularios_exclusao_isolamento`: negar outro proprietário antes de consultar respostas/destinatários, além da revalidação transacional. Preservar respostas e revisão em concorrência. Build, lint, suíte completa e revisão antes de publicar; nenhuma exclusão real para teste.

## Bloqueios de publicação e exclusão — correção autorizada
Contrato `FORMULARIOS_BLOQUEIOS_PUBLICACAO_SPEC.md`. Novos testes `formularios_bloqueios_publicacao`: duplicatas múltiplas/legadas, isolamento, rascunhos preservados, replay excluído409 e concorrência em emulador. Consultas devem ser transacionais; mocks antigos precisam representar QuerySnapshot sem alterar asserções, mediante autorização específica.

## Domínio e IA entre abas — 2026-12-07
Adendo `DOMINIO_IA_ABAS_SPEC.md`. Novos testes `ai_conexao_abas.test.js`, `ai_revisao_abas.test.js` e `LinksDominioPublico.test.jsx`: transferência cifrada com WebCrypto real, isolamento de conta/provedor, revogação e resposta tardia, ausência de APIs/storage, adulteração e links de cópia individual/lote no domínio canônico. Não alterar testes existentes.
Complementos de revisão independente: `ai_abas_storage_fechado`, `ai_abas_revogacao_quota`, `AIHeadersRevogacaoAbas`, `ModalIAAbasTexto` e `ai_abas_sessao_integracao`: leitura síncrona após revogação sem render, storage bloqueado, remoção do marcador após falha de escrita, texto de reconexão e ciclo autenticado da ponte.
Autorização específica do usuário (2026-12-08): mover somente localStorage.clear para antes de autenticarFirebase no cenário em voo de RevisaoEnvioAgenteB33b3b.test.jsx. Cenários e asserções intactos; a limpeza posterior apagava o novo marcador de revogação antes da chamada em teste.
Bloqueio remoto RN-40: novo `tests/unit/docx_tamanho_integridade.test.js` confirma rejeição quando File.size diverge do arrayBuffer, mesmo contendo DOCX válido, e preservação de File com tamanho correto/Buffer direto. Não alterar documento_extracao.test.js.

## Cofre IA opcional — 2026-12-08
Matriz COFRE_IA_SPEC.md: testes novos de criptografia/envelope, serviço CAS, HTTP/rules, resolver de credencial por identidade/versão, integração de rotas/consumidores, bootstrap cliente/headers/OCR, modal e corrida de conta/logout/remover. Preservar todas as asserções existentes. Zero credenciais reais/chamadas IA. Suíte completa/build e duas revisões independentes (contrato e segurança) antes de publicar.
Autorização específica recebida em 2026-12-08: adaptar somente o mock de listagem Gemini em extrair_texto_vision_provider.test.js para comparar pathname /v1beta/models, removendo a dependência de ?key= na URL. Todos os cenários e asserções preservados; autenticação upstream passa pelo header x-goog-api-key.
Autorização específica adicional recebida em 2026-12-08: adaptar somente o reconhecimento da mesma rota no mock de ai_provider_byok.test.js, que exigia /models?; preservados os seis cenários, respostas simuladas e asserções, incluindo o fallback após 503.

## Notas parciais em jogos remotos — 08/12/2026
Adendo autorizado: `JOGOS_REMOTOS_NOTAS_PARCIAIS_SPEC.md`. Revisão e envio explícito ao Diário de concluídos com prévia e confirmação, mantendo aplicação aberta, prazo e pendentes intactos. Testes novos de elegibilidade, concorrência, isolamento, reenvio e UI; preservar testes existentes.

## Envio incremental ao Diário — 08/12/2026
Adendo autorizado `ENVIO_DIARIO_INCREMENTAL_SPEC.md`: jogos e formulários distinguem já enviados/sem alteração de mudanças, evitam regravações e confirmam somente submissões elegíveis. Preservar zero, edição manual, snapshots, histórico, contexto e testes existentes; validar write-count com dados sintéticos.

## Recuperação — lançamento parcial com regras restritas (11/12/2026)
`tests/integration/recuperacao_lancamento_parcial_permissao.test.js`: completo selecionado lança apesar de destinatários sem entrega ou com parcela pendente; sem leituras de documentos ausentes; legado; nota/contexto alterados recusados; referência arbitrária recusada; nenhuma nota dos demais é alterada. Contrato: `RECUPERACAO_LANCAMENTO_PARCIAL_SPEC.md`.

## Portal — recuperação publicada visível (11/12/2026)
`tests/unit/components/diario/RecuperacaoPublicadaResumo.test.jsx`: nota publicada, zero/ausência, total antes/depois, substituição somente no cálculo, sem melhora e semestre incompleto; cálculo compartilhado. Contrato: `PORTAL_RECUPERACAO_VISIVEL_SPEC.md`.

## Recuperação — publicação exclusiva no Portal (11/12/2026)
Contrato `RECUPERACAO_PUBLICACAO_PORTAL_SPEC.md`. Testes novos: `recuperacao_publicacao_portal.test.js` (serviço transacional), `recuperacao_publicacao_http.test.js` (HTTP autenticado), `PublicarRecuperacaoPortal.test.jsx` (prévia, seleção e confirmação explícita). Preservar bimestres/outro semestre, zero, origem efetiva, idempotência, conflitos e isolamento.

## Cards — novos envios (11/12/2026)
Contrato `NOVOS_ENVIOS_CARDS_SPEC.md`; novos testes de serviço, transporte agregado/índices e componentes verificam contagem por conta/recurso/recorte, chegada após corte, confirmação após consulta, zero/falha, cache/lotes e isolamento. Nenhuma escrita acadêmica.

## Formulários — reabertura para pendentes (12/12/2026)
Contrato `FORMULARIOS_REABERTURA_PENDENTES_SPEC.md`: testes novos `formularios_reabertura_pendentes`, `formularios_reabertura_prazo`, `formularios_reabertura_limites`, `ReabrirFormularioPendentes`, `FormularioReaberturaContexto`, `PublicarFormularioReabertura` e emulador real. Cobrir prazo individual no Portal/rascunho/envio, seleção pendente, preservação integral, revogação/geração/encerramento, idempotência, concorrência e isolamento. Não alterar testes existentes nem reabrir dados reais para homologação.

## Caderneta anual — recuperações semestrais (18/12/2026)
Contrato `CADERNETA_RECUPERACOES_SEMESTRAIS_SPEC.md`. Testes novos de projeção e PDF/CSV verificam notas Rec.1/Rec.2, substituição efetiva/original, zero/ausência/sem efeito, limites de células/paginação e preservação dos cálculos/dados. Testes existentes intactos.

## Planejamento anual — correções e dois modos de IA (28/12/2026)
Contrato `PLANEJAMENTO_ANUAL_CORRECOES_SPEC.md`. Testes novos de DOCX real/entidades/separadores; abertura com falha e retry; confirmação/restauração de estrutura; pendência por ano/tipo e avisos resolvidos; criação IA livre separada da importação literal, autenticação/cofre/cancelamento/limites sem writes e transporte de uma tentativa; ciclo de criação/revisão/edição/salvamento/reabertura. Testes existentes preservados.

Complemento de homologação: `tests/unit/geracao_anual_gemini_atual.test.js` verifica seleção prévia do endpoint compatível para Gemini 3, prefixo models/, envelope nativo legado, ausência de amostragem personalizada, erro HTTP sem detalhes privados, truncamento sem repetição e nome de modelo inválido.

## Planejamento anual — pesquisa com fontes reais e referência por conteúdo (28/12/2026)
- `PESQUISA_CURRICULAR_COM_FONTES_SPEC.md`: grounding explícito no Google/Gemini, aviso de cobrança antes da busca, revisão e seleção de citações reais, quatro bimestres em rascunho e associação bibliográfica de cada conteúdo aos IDs de fontes selecionadas.
- Testes novos verificam annotations reais do Interactions API, apenas Gemini 3/4, sem fallback/retry, privacidade/limites, HTTPS seguro, citações ausentes, IDs inexistentes, cobertura de fontes por conteúdo na geração, persistência/edição da bibliografia, impressão PDF e compatibilidade dos planejamentos antigos. Testes existentes permanecem intactos.

## Acervo curricular gratuito — 28/12/2026
`ACERVO_CURRICULAR_GRATUITO_SPEC.md`: testes novos de cobertura por etapa/disciplina, consulta sem IA/banco, fontes fixas por tema, seleção inválida/tampering e rejeição de conteúdos fora do acervo. Cenário de UI da pesquisa substituído pelo acervo com autorização específica; impressão e demais cenários preservados.
