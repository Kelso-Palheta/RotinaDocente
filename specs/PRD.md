# 📄 Product Requirements Document (PRD) — Rotina Docente

## 1. Visão Geral do Produto
O **Rotina Docente** (*Toda a sua rotina letiva em 1 clique*) é o ecossistema de gestão e automação pedagógica desenhado para eliminar a sobrecarga operacional dos professores da Educação Básica e Ensino Médio, devolvendo até 15 horas de trabalho semanal e finais de semana livres.

---

## 2. Personas Principais
1. **Professor da Educação Básica / Ensino Médio:**
   - *Necessidade:* Lançar notas rapidamente, corrigir redações com critérios justos do ENEM, montar horários semanais e gerar simulados e atividades no padrão BNCC.
2. **Coordenador Pedagógico / Diretor:**
   - *Necessidade:* Padronização de critérios avaliativos e relatórios de acompanhamento de turmas.
3. **Aluno:**
   - *Necessidade:* Acesso transparente às suas notas publicadas e feedback detalhado das redações corrigidas via portal próprio.

---

## 3. Módulos do Sistema
1. **Diário Pedagógico (Gestão de Notas):**
   - Lançamento de notas por turma e bimestre (1º ao 4º).
   - Cálculo automático de médias ponderadas (Simulados + Atividades).
   - Publicação instantânea para o Portal do Aluno.
   - Configuração de necessidades/deficiências (PCD) por aluno no cadastro e na tabela de notas, com badges de identificação rápida (RN-43).
   - Backup e restauração local/Firestore.
2. **Redação Corrigida ENEM:**
   - Extração de texto via OCR de fotos ou documentos (PDF, DOCX, TXT).
   - Avaliação detalhada nas 5 competências do ENEM (0 a 200 pts cada).
   - Geração de devolutiva pedagógica e exportação em PDF formatado.
3. **Calendário Pedagógico:**
   - Configuração de grade horária semanal por turma e período letivo.
   - Integração com Meu Horário Escolar: carregar os horários cadastrados da turma, apresentar prévia e atualizar o calendário preservando conteúdos e aulas realizadas; manter vários horários no mesmo dia e permitir correspondência manual entre turmas quando necessário.
   - Importação de planos por arquivo ou texto com IA configurada pelo professor, revisão editável e escolha de adicionar ou substituir conteúdos pendentes.
   - Distribuição automática de planejamento em 1 clique (Auto-Schedule) com data inicial configurável.
   - Drag and Drop de tópicos para aulas com remanejamento automático.
   - Decisão interativa ao mudar status: Smart Shift (empurrar em cascata) ou Pular Conteúdo.
   - Monitoramento por conteúdos únicos (% concluído, agendado e pendente), biblioteca pesquisável e edição dos conteúdos vinculados.
   - Áreas Calendário, Conteúdos e Configurações; filtros de turma/ano/período; lista por data em telas estreitas.
   - Prévia antes de alterar horários, distribuir, remanejar ou limpar; proteção do histórico, pendências sem vaga e cadastro de reposição.
   - Registro de justificativa/restante, intervalos de recesso e PDF completo paginado.
4. **Gerador de Atividades & Questões:**
   - Criação de listas de exercícios e provas alinhadas à BNCC e descritores do SAEB/ENEM.
5. **Portal do Aluno:**
   - Consulta de notas bimestrais e pareceres pedagógicos com autenticação segura.
   - Indisponibilidade de uma seção é informada e repetível; nunca confundida com ausência de notas.
   - Nota não lançada é distinguida de zero lançado, com a fórmula e a aprovação vigentes preservadas.
   - Devolutiva objetiva e de múltipla escolha mostram resposta marcada e acerto; comprovante usa a data real da entrega.
6. **Agentes Pedagógicos (MVP):**
   - **Agente Ensino Médio:** Assistente conversacional especializado em ENEM, vestibulares, competências C1–C5 de redação e habilidades BNCC do Ensino Médio (`EM13...`). Atende professores do 1º ao 3º EM.
   - **Agente Fundamental II:** Assistente conversacional especializado em descritores SAEB, habilidades BNCC do Ensino Fundamental II (`EF06...` a `EF09...`) e avaliações diagnósticas estaduais. Atende professores do 6º ao 9º ano.
7. **Dashboard Analytics Pedagógico:**
   - Visualização integrada de indicadores de desempenho individual e por turma.
   - Gráficos de evolução bimestral, taxas de aprovação/recuperação e histograma de faixas de notas.
   - Painel de alerta preventivo para identificação precoce de estudantes em risco de retenção.
8. **Conexão de Inteligência Artificial & BYOK (Bring Your Own Key):**
   - Conexão e gerenciamento direto da chave de API do professor.
   - Suporte multi-provedor: Google Gemini, OpenAI, Anthropic, Maritaca AI e OpenRouter.
   - Autonomia total do professor no controle de custos e créditos em seu provedor preferido.
   - Validador em tempo real de latência e saldo da chave antes do salvamento.
   - Bloqueio estrito de requisições de IA quando não houver chave pessoal configurada.
9. **Atividades Adaptadas & Educação Inclusiva (DUA/PEI):**
   - Diferenciação pedagógica de atividades alinhadas ao Desenho Universal para a Aprendizagem (DUA) e LBI (Lei 13.146/2015).
   - Suporte a seleção multi-select de deficiências e neurodiversidades (TEA, DI, TDAH, Baixa Visão, Cegueira, Surdez, Motora, Dislexia, Discalculia, AH/SD, Epilepsia, Ansiedade, TOC, Transtornos de Conduta, Outras Condições).
   - Motor de harmonização não-conflitante para estudantes com múltiplas deficiências.
   - Banco de perfis de estudantes (PEI / PDI rápido) para reuso contínuo.
   - Bimodalidade de entrega: integração no módulo digital de atividades e módulo independente com exportação em PDF de alta acessibilidade para impressão.
   - Geração de Guia de Mediação Pedagógica para o professor regente e mediador do AEE.
   - Banco de Questões Adaptadas Individuais: armazenamento de itens atômicos com filtros por necessidade DUA, disciplina, ano escolar e tipo de questão.
   - Montador de Provas e Avaliações Ajustáveis: seleção de questões do banco, reordenação flexível, personalização de enunciados e vinculação direta a estudantes PEI.

---

### Correção de atividades e devolutivas (RN-65)
- Professor escolhe IA ou correção manual, com nota e comentário por questão; manual independe de chave de IA.
- Aluno consulta feedback no Portal e boletim PDF. Ficha 360º inclui o mesmo histórico pedagógico, restrito ao aluno/turma/professor.

## 4. Critérios de Sucesso e Métricas
- **Tempo de Correção de Redação:** < 20 segundos por texto.
- **Precisão de Cálculo de Médias:** 100% de exatidão aritmética conforme os critérios configurados pelo professor.
- **Disponibilidade Offline:** Tolerância a falhas de rede com sincronização local via `localStorage`.

### Aprovação por semestre (RN-67)
- Aluno com 25 pontos no primeiro semestre vê “Aprovado” nessa etapa, mesmo sem notas do segundo semestre; o ano permanece “Em andamento”. A mesma regra vale para o segundo semestre.
- Mapa, Portal e relatórios mostram situações independentes de S1, S2 e ano, com metas 25/25/50. Não altera notas lançadas, pesos ou recuperação.

### Diário Pedagógico — melhorias da auditoria (RN-68)
Implementar as recomendações da análise de 23/10/2026 no próprio Diário: persistência confiável com conflitos explícitos, critérios preservados/validados, frequência conectada ao calendário, backup revisável, ocorrências autorizadas na Ficha, ações e nomes claros, lançamento com teclado e colagem revisável, busca/filtros, publicação por período com prévia/resultados, visão geral, fechamento, linha do tempo, histórico/desfazer e organização por ano/arquivamento/promoção. Preservar notas e contratos legados compatíveis; não publicar nem enviar mensagens automaticamente.


### Correções do Gerador — RN-69
Aceite: impedir acesso/entrega por identidade não autorizada e vazamento de cadastros; manter entregas anteriores; remover penalidade automática; confirmar salvamento; corrigir fuso, gabarito, imagens e rubricas; preservar dados em falhas; usar persistência segura compartilhada; informar contexto, erros, arquivamento e estado de sincronização/publicação. Novas funcionalidades independentes propostas na auditoria não integram esta correção.


### Correção de falso conflito após publicação — RN-70
Publicar notas e registrar o resultado deve funcionar após serialização/releitura dos mapas do banco, mantendo proteção contra alterações reais em outra aba. Permitir repetir com segurança um conflito antigo causado apenas por ordem de chaves, preservando rascunhos e registros já publicados.


### Cabeçalho compacto do Diário — RN-71
Reduzir altura do cabeçalho da turma para liberar espaço à tabela de notas. Organizar título/abas e indicadores/ações em duas faixas flexíveis, mantendo leitura e acesso aos controles no desktop e celular.

## Imagens adaptadas com revisão — RN-72

Permitir criar, manter ou editar figuras a partir de referência preservada, com plano visual por questão, desenhos exatos por dados, validação técnica e revisão docente. Salvar a versão atual com histórico e garantir a mesma figura no banco, prova, impressão e Portal. Impedir distribuição de figuras obrigatórias pendentes e informar falhas sem reduzir silenciosamente a qualidade ou trocar provedor.

## RN-73 — Redação segura, revisável e com histórico
- Cada redação tem ID único, alunoId/turmaId/anoLetivo separados do login; salvar nova redação nunca substitui outra. Registros legados permanecem legíveis, sem migração/apagamento no carregamento.
- Abrir o módulo não grava turmas. Usar persistência compartilhada isolada por conta; não sobrescrever Diário por timestamp de cache.
- Consulta discente exige sessão, vínculo vigente e propriedade da redação, publicação e ausência de arquivamento. Projeção pública exclui campos internos; legado exige loginKey/login equivalente, nunca apenas professor.
- Correção usa BYOK/provedor escolhido (substitui exclusividade antiga da RN-06); Gemini chama Google. Avaliação completa valida cinco competências 0/40/80/120/160/200, soma estrita; parcial não inventa zeros nem total de 1000. Anulação explícita persiste motivo e zeros. JSON incompleto não é resultado válido.
- Correção IA e manual seguem revisão docente; rascunho, corrigido/revisado, publicado e arquivado têm estados explícitos. Revisões registram autor/data e versão anterior. Publicar exige confirmação; legado publicado mantém compatibilidade segura.
- Texto original, tema, motivadores, fonte, contexto e resultado permanecem em rascunho por conta; erro de salvamento permite repetir sem consumir IA. Falha de identificação encerra processamento. Requisições antigas não afetam outro contexto.
- Extração PDF é por página: preservar texto digital e transcrever páginas escaneadas, com limite e revisão. Correção direta não descarta imagem. Seleção de arquivo informa limites e progresso.
- Arquivar/restaurar não apaga vínculos de notas/atividades. Importação/migração legada é explícita, com backup/prévia, sem destruição ou associação automática por nome.
- Histórico e métricas usam os mesmos filtros de turma/ano/bimestre/aluno. Falha visível com repetição. Feedback e PDF usam contrato de notas/versão/data coerente. Evolução normaliza scoreData/totalScore, excluindo avaliações parciais ou inválidas.

## RN-74 — Simplificar Meu Horário Escolar
- Remover botão, modal e acionamento do Gerador Mágico do Meu Horário Escolar, por decisão do usuário. Não substituir por outro gerador.
- Preservar cadastro/edição manual, horários e intervalos personalizados, importação PDF/JSON, backup, impressão e integração com o Calendário. Horário Inteligente é módulo distinto e não integra esta remoção.
- Demais achados da auditoria de Meu Horário Escolar permanecem propostas, sem implementação automática.

## RN-76 — Meu Horário Escolar: conta isolada e salvamento verificável
- O cache local é isolado por conta; conta autenticada nunca lê a grade de outra conta, e a chave base não guarda aulas de conta autenticada.
- Rascunho legado é apenas detectado e só migra com confirmação explícita; descartar não apaga a grade da conta.
- Salvar informa onde gravou (`nuvem`, `local`, `pendente`, `falha`); falha não é anunciada como sincronizada e oferece nova tentativa.
- Conta nova começa vazia, sem grade de demonstração; a leitura estrita usada por Calendário e Diário permanece inalterada.
- Ao trocar de conta, a grade anterior não permanece editável durante o carregamento.

## Analytics e revisão de preservação (RN-79/RN-80)
Implementar propostas de `docs/analises/2026-10-27-dashboard-analytics.md` e corrigir achados de `2026-10-27-revisao-implementacoes-recentes.md`. Aceite: mesma nota/critério em tela/PDF, filtros explícitos, cobertura/pendências, 25/25/50, conta isolada, rascunhos preservados e nenhuma seção válida apagada por falha parcial.

## Recuperação semestral por atividades (RN-81 — a implementar)
Permitir ao professor criar uma ou várias atividades de recuperação, regulares ou adaptadas, para alunos selecionados de uma turma e semestre. A distribuição total vale 10 pontos; a nota obtida é a soma das parcelas, de 0 a 10. Exemplo: duas atividades valendo 4 e 6; notas 3 e 5 geram recuperação 8, sem média automática.

Fluxo: selecionar turma/ano/semestre e alunos → distribuir 10 pontos → criar/enviar atividades → corrigir com IA ou manualmente → conferir parcelas e efeito no semestre → confirmar lançamento em Rec. 1/Rec. 2 → publicar boletim. Atividades pendentes permanecem pendentes, sem zero inventado. O Portal e o relatório individual apresentam a devolutiva; a publicação das notas continua explícita.

Aceite: isolamento entre conta/turma/ano/semestre/aluno, recuperação fora da sincronização bimestral, repetição idempotente, preservação de notas anteriores e conflitos revisáveis. Reutilizar fórmula atual de substituição da menor nota e aprovação 25/25/50. Não alterar armazenamento das imagens nem plano Firebase nesta entrega. Plano e prompt para OpenCode: `docs/plans/2026-10-27-recuperacao-semestral.md`.

### Correções de homologação visual/PDF da RN-81 (28/10/2026)

Corrigir somente os cinco achados da homologação real, sem alterar notas, fórmulas, pesos, critérios salvos, autorização, persistência, destinatários ou sincronização. O logout da barra lateral fica fora desta entrega.

- Boletim PDF: classificação por bimestre com `faixaNotaBimestral`, mínimo configurado, azul até `< 8`, verde a partir de 8, ausência distinta de zero e rótulos iguais ao Portal. Metas 25/25/50 preservadas. A emissão mantém 4 mm de folga acima da faixa rosa e a tabela desloca conforme a altura do cabeçalho.
- Ficha PDF: nomes longos de aluno/turma/disciplina/professor quebram em linhas, sem sobreposição ou truncamento; cada bloco é medido com a fonte/estilo/tamanho efetivamente usados na impressão. O conteúdo seguinte e a paginação acompanham a altura real.
- Frequência da ficha: sem base registrada, exibir “sem registros/indisponível”, sem 100% nem regularidade; com registros, preservar cálculo e status, inclusive zero real.
- Prazo de recuperação: professor e Portal usam o mesmo interpretador e formatador para ISO, Timestamp e Date; ausente/inválido não inventa data.
- Barra de ações do professor: em 390 e 1440 px, todas as ações ficam acessíveis e legíveis, com quebra/rolagem acessível, sem corte ou sobreposição e com teclado/foco preservados. Evidência visual obrigatória.

Revisão independente de 29/10/2026: os dois bloqueios restantes (emissão colidindo com a faixa rosa e medição da identificação com fonte divergente) foram corrigidos com testes de reprodução preservados. Evidências e limites em `docs/evidencias/2026-10-28-rn81-correcoes/README.md`.

## RN-82 — Copiar recuperação para outra turma
No Gerador de Atividades → Recuperação semestral, permitir reaproveitar o conteúdo de uma atividade regular pelo botão “Copiar para outra turma”. Escolher conjunto/turma de destino, semestre/alunos do destino e novo prazo; revisar questões, imagens e pontuação antes de criar. Novo conjunto pode ser criado pelo fluxo existente. Não copiar respostas, notas ou vínculos da origem. Manter isolamento e liberação apenas quando a distribuição do destino fechar 10 pontos. Plano: `docs/plans/2026-10-28-copiar-recuperacao-outra-turma.md`. Entrega inicial do DeepSeek corrigida neste chat após revisão. Evidências e limites: `docs/analises/2026-10-28-correcao-copia-recuperacao.md`.


### Identidade visual petróleo e sálvia (04/11/2026)

Toda a interface própria adota a paleta aprovada em `PALETA_PETROLEO_SALVIA_SPEC.md`: fundos, navegação, títulos, botões, formulários, estados, diálogos e decoração de exportações. A estrutura, fontes, dimensões, responsividade, comportamento, dados e cores de classificação das notas permanecem. Imagens didáticas, alto contraste educacional, cores personalizadas e marcas de terceiros não sofrem migração. A autorização posterior permite ajustar somente expectativas literais de cor em três testes anteriores.

> **Atualização (05/11/2026):** decisão do usuário migrar o site inteiro para a paleta
> **"Arte em jogo"** (roxo festival), registrada em `PALETA_ARTE_EM_JOGO_SPEC.md`. A
> petróleo/sálvia segue como histórico; cores de notas, gráficos de desempenho, estados
> semânticos, paleta de disciplinas, imagens e módulo Revisão ao Vivo permanecem preservados.

## RN-83 — Sair da página de Atividades encerra a sessão

Na barra lateral de Atividades, **Sair** deve chamar o `logout` existente do contexto de autenticação, preservando a proteção de alterações não salvas (tanto de formulários/notas inválidas quanto do estado canônico `persistencia.estado`). Durante `salvando`, aguarda a conclusão segura do salvamento antes de encerrar; em `pendente`, `falha` ou `conflito`, exige decisão explícita de descarte (cuja recusa mantém sessão e conteúdo). Se o salvamento anterior ao logout falhar, mantém a sessão ativa e distingue o erro de salvamento da falha de logout. O redirecionamento ao Hub só ocorre após o encerramento concluir; em caso de falha, a página mostra erro acessível, permite tentar novamente e não finge sucesso. A limpeza de tokens e storages continua exclusiva do contexto. Implementação restrita à `frontend/src/app/atividades/page.js`, com testes novos e sem alteração dos testes existentes.


## RN-84 — Revisão ao Vivo (planejamento)

Novo módulo para aulão de Arte/ENEM com login do Portal, conteúdo preparatório, perguntas temporizadas, projeção de respondentes e contagens A–E, feedback por alternativa e ranking separado das notas. Acervo inicial inclui regular, PPL e reaplicações; recorte de planejamento 2009–2025. Requisitos, contrato visual e critérios RV-01..11 em `REVISAO_AO_VIVO_SPEC.md`. Três execuções: ChatGPT (coordenação/backend/revisão), DeepSeek (acervo) e Antigravity (interfaces). Nenhuma funcionalidade ao vivo, capacidade ou completude do acervo é declarada por esta documentação.

### Manutenção de inicialização e lint (05/11/2026)

Eliminar os erros existentes de lint nos sete componentes identificados, sem mudar regras do linter, estrutura visual, permissões, fórmulas de notas ou testes recebidos. Inicialização do navegador deve ser compatível com renderização no servidor; formulários conservam seus resets por contexto e o rascunho PEI ao reabrir. Carregamentos assíncronos não devem aplicar respostas depois que seu contexto deixa de ser válido.

## Assistência revisável no planejamento — piloto aprovado (27/11/2026)

Plano regular de conteúdo de uma aula recebe painel para objetivo, orientação de etapa e avaliação. Professor confere recorte, compara sugestão e aceita no rascunho; salvar continua ação separada. Plano anual e registros oficiais nunca são alterados pela assistência. Base implementada localmente e testada com respostas simuladas; geração real permanece indisponível pelo gate contratual IA-03. Expansão para outros formatos/módulos exige novos critérios e testes.


## Jogos avaliativos acessíveis no Portal do Aluno — 30/11/2026
Jogos avaliativos integram Atividades e Tarefas, com as mesmas abas Pendentes, Realizadas e Encerradas. Professor escolhe aplicação ao vivo ou remota individual com prazo. Remoto reutiliza sete modalidades individuais; Equipes, Tabuleiro e respostas abertas mantêm condução ao vivo. Reiniciar gera nova aplicação com questões congeladas e progresso zerado; excluir da lista arquiva sem apagar notas/histórico. Contrato: `JOGOS_ATIVIDADES_CICLO_SPEC.md`.

## Painel Consumo — administração
Em `/admin/consumo`, administrador proprietário acompanha leituras, gravações e exclusões monitoradas pelo Google, alertas de franquia, estimativas por módulo do backend e, separadamente, deste navegador/conta. Requisições IA ficam separadas de Firestore; tokens/custos não medidos. Contagem por módulo inicia na publicação e possui cobertura declarada. Interface nega apresentação de dados sem autorização do servidor; troca de conta invalida consultas em voo.


## Expansão solicitada02/12/2026 — questões multijogo e revisão com níveis mistos
Requisito aprovado para implementação, ainda ausente: o aluno escolhe Todos os níveis · progressivo na mesma atividade, com quantidade/composição reais e opção de usar todas da origem autorizada. Toda nova questão manual/IA/importada inicia preparação automática de variantes adequadas aos jogos existentes; original preservado, prontidão por formato, revisão docente e publicação autorizada. Lote retroativo das54 originais será preparado sem modificar produção durante implementação. Specs e plano próprios delimitam contratos, limites e validação; essa especificação não declara recurso disponível.

## Nota calculada de formulários — 03/12/2026
Adendo autorizado: `FORMULARIOS_NOTA_CALCULADA_SPEC.md`. Nota configurável apenas no acompanhamento docente, sem lançamento automático no Diário. PUT `/api/formularios/aplicacoes/[id]/calculo-nota`; configuração em `aplicacoesFormularios/{id}.calculoNota`, histórico em `operacoes/{requestId}`. Testes novos de domínio, HTTP/serviço/store e UI conforme adendo.

## Tabela de notas — 04/12/2026
Adendo autorizado `FORMULARIOS_TABELA_NOTAS_SPEC.md`: GET privado paginado de notas resumidas e tabela no acompanhamento, sem Diário.

## Envio opcional de formulários ao Diário — 04/12/2026

Adendo autorizado `FORMULARIOS_ENVIO_DIARIO_SPEC.md`: atividade existente, nova coluna ou simulado da turma de origem. Seleção explícita, conversão proporcional sem arredondamento intermediário, prévia e confirmação transacional; proteger notas existentes, permitir substituições reconhecidas e desfazer seguro. Nenhum lançamento automático, nenhuma publicação automática no Portal. Testes e homologação somente com dados sintéticos.

## Publicação incremental no Portal — 04/12/2026
`PORTAL_PUBLICACAO_INCREMENTAL_SPEC.md`: Conferir e publicar grava somente registros acadêmicos alterados dos alunos da turma/período escolhidos. Idênticos retornam Sem alteração sem regravar boletim/acesso; zero e limpeza preservados. Produção autorizada junto do envio opcional ao Diário, após gates completos.

## Bloqueios de formulários — 04/12/2026
Corrigir e publicar as pendências conforme `FORMULARIOS_BLOQUEIOS_PUBLICACAO_SPEC.md`, preservando respostas/rascunhos e snapshots. Consultas transacionais substituem confiança no último lock e no cache da interface. Exclusão com rascunhos orienta encerramento e não remove conteúdo.

## Domínio público e continuidade da IA entre abas
Adendo `DOMINIO_IA_ABAS_SPEC.md`: Portal/atividades compartilhados no domínio rotinadocente.com.br; nova aba recupera conexão de outra aba autenticada da mesma conta sem persistir chave fora da sessão. Desconectar/sair revoga demais abas.

## Continuidade da IA entre sessões — cofre opcional
Implementar COFRE_IA_SPEC.md: credencial própria criptografada por conta, lembrar conexão após fechar todas as abas, esquecer chave com confirmação e modo temporário preservado. Uso da credencial salva ocorre exclusivamente no servidor após autenticação e conferência da versão.

## Notas parciais em jogos remotos — 08/12/2026
Adendo autorizado: `JOGOS_REMOTOS_NOTAS_PARCIAIS_SPEC.md`. Revisão e envio explícito ao Diário de concluídos com prévia e confirmação, mantendo aplicação aberta, prazo e pendentes intactos. Testes novos de elegibilidade, concorrência, isolamento, reenvio e UI; preservar testes existentes.

## Envio incremental ao Diário — 08/12/2026
Adendo autorizado `ENVIO_DIARIO_INCREMENTAL_SPEC.md`: jogos e formulários distinguem já enviados/sem alteração de mudanças, evitam regravações e confirmam somente submissões elegíveis. Preservar zero, edição manual, snapshots, histórico, contexto e testes existentes; validar write-count com dados sintéticos.

## Reabertura individual de formulários — 12/12/2026
Permitir novo prazo para pendentes selecionados na aplicação existente, com prévia e confirmação, retomada do rascunho e prazo individual no Portal. Preservar respostas enviadas e notas. Contrato: `FORMULARIOS_REABERTURA_PENDENTES_SPEC.md`.

## Criação de planejamento anual por pesquisa — 28/12/2026
Na criação anual com Gemini, oferecer pesquisa web opcional de currículos e fontes atuais para professor informar disciplina e série, revisar/selecionar as referências reais, e gerar proposta para quatro bimestres. Cada conteúdo exibe e armazena suas referências bibliográficas. A pesquisa informa possíveis cobranças antes de começar; o resultado permanece editável e não salva até confirmação do professor.

## Acervo gratuito substitui pesquisa paga — 28/12/2026
Contrato `ACERVO_CURRICULAR_GRATUITO_SPEC.md` prevalece sobre o fluxo de pesquisa anterior. Disponibilizar eixos BNCC locais, verificáveis e selecionáveis sem chave; IA apenas organiza temas selecionados. Referências por conteúdo determinadas pelo catálogo. Sem Google Search em produção.
