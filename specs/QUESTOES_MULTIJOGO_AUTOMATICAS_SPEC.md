# Questões com adaptação automática para todos os jogos

02/12/2026. Solicitação expressa do usuário. **Especificado para implementação no Antigravity; ainda não implementado.** Complementa `JOGOS_SELECAO_PROGRESSIVA_SPEC.md` e preserva contratos de revisão, publicação, matrícula, notas e consumo.

## Objetivo
Ao cadastrar manualmente, importar ou salvar uma questão gerada por IA, iniciar automaticamente a preparação dos formatos necessários aos jogos. O professor administra uma questão de origem com variantes vinculadas, sem redigitar o conteúdo para cada modalidade. Incluir preparação retroativa do acervo existente. Reunir dificuldades na mesma atividade de Revisar sozinho é requisito independente e prioritário da mesma entrega.

## Formatos e integridade pedagógica
- Nove modalidades atuais: Quiz, Memória, Associação, Ordenação, Equipes, Heróis, Tabuleiro, Natação e Acerte ou Perde. Plataforma/Resgate são experiências a preservar, não novos tipos pedagógicos.
- Reutilizar múltipla escolha entre os jogos que já a aceitam; uma variante de pares atende Memória e Associação; Ordenação recebe variante própria. Não produzir nove cópias idênticas ou nove chamadas de IA.
- A origem pode ser múltipla escolha, pares, ordenação ou aberta. Preservar original, proprietário, série, disciplina, conteúdo, dificuldade, imagens e explicação. Variantes devem ter enunciado/instrução, resposta e explicação válidos para o formato escolhido, mantendo o objetivo pedagógico.
- Não basta trocar `tipo`, renomear a modalidade ou mostrar alternativas como pares. Não inventar cronologia, relações, distratores ou gabarito sem suporte. Ordenação deve explicitar um critério válido relacionado ao conteúdo; ordem alfabética arbitrária não substitui o objetivo da questão.
- Priorizar conversões determinísticas quando os dados bastarem; caso contrário, geração pela camada universal de IA configurada. Contexto insuficiente gera pendência explícita, com edição/complementação pelo professor. Não declarar todos os jogos prontos se alguma variante não foi validada.

## Geração automática e revisão
- Disparar pelo ciclo de criação/salvamento comum, tanto manual quanto IA/importação; não somente no botão Gerar com IA. No fluxo IA, aproveitar a chamada de geração para devolver formatos agrupados quando couber, sem regerar em cada render/retry.
- Salvar a origem com segurança e informar progresso por formato: pendente, gerando, aguardando revisão, pronta, falha ou contexto insuficiente. API indisponível, chave ausente ou cota não podem apagar a origem nem simular sucesso.
- Respeitar o gateway universal, configuração da conta e preferência por Gemini Free. Sem modelo inventado/hardcoded, troca silenciosa de provedor/modelo, chamadas pagas adicionais ou geração de mídia. Dados/prompt passam pelas validações existentes. Nunca persistir chaves ou tokens na fila/Firestore/logs.
- Uma operação agrupada por origem/revisão e formatos faltantes, com limites reais de tokens/tamanho e composição informados. Retry deliberado só para faltantes; sem fanout por jogo, polling agressivo ou gerações duplicadas.
- Novas variantes geradas seguem revisão docente. Aprovar/publicar o original não equivale a aprovar automaticamente texto novo de IA. Oferecer revisão conjunta clara, inclusive gabaritos e explicações por formato, sem exigir redigitação. Esta etapa preserva os gates de qualidade existentes.

## Vínculo, persistência e compatibilidade
- Identidade estável de família/origem e de variantes por formato; registrar revisão/hash da fonte e procedência das adaptações. Definir schema/contrato antes da fonte. Escolher armazenamento sem multiplicar imagens/base64 nem ultrapassar limites do documento/sessão.
- Alteração da origem invalida variantes derivadas daquela revisão para novos usos; não sobrescrever snapshots de jogos, tentativas ou notas já existentes. Resposta tardia de geração de revisão antiga não pode substituir revisão nova.
- Idempotência inclui proprietário, origem, revisão da fonte e formato/estratégia. Concorrência e cancelamento não duplicam variantes nem misturam contas. Não redefinir status legítimo/revisão do original apenas para adaptar.
- Banco mostra a família e a prontidão por jogo. Catálogos/seletores resolvem a variante adequada no servidor sem afrouxar `validarTipoModalidade`. Questão antiga sem família continua funcionando. Adaptar não deve inflar contagem com duplicatas do mesmo item lógico na mesma modalidade.
- Em salas e Revisar sozinho, somente a variante válida, revisada e autorizada pode ser usada. Aluno recebe metadados e desafio corrente; banco/gabaritos de variantes futuras ficam privados. Variantes não herdam publicação irrestrita: manter liberação docente, revisão e matrícula válidas.
- Consultar só dados necessários, sem leitura por jogo/questão a cada filtro e sem IA no caminho de resposta/polling. Medir amplificação de leituras e payload antes de escolher schema. Preservar Lote B, sidecar de consumo e atribuição por ator/responsável até commit.

## Acervo atual
Em02/12 foram liberadas54 questões originais às11 turmas do proprietário (51 múltipla escolha,3 pares). Propor lote retroativo com prévia de formatos faltantes, estados por item e retomada idempotente. A implementação/testes não podem gerar conteúdo com chaves reais nem alterar esses dados de produção. A execução real será etapa posterior à revisão, com variantes docentes revisáveis e sem revogar a liberação válida dos originais.

## Critérios de aceite
1. Manual, importação e IA acionam o mesmo ciclo automático; um item original disponível em múltipla escolha é reutilizado nos seis jogos compatíveis, pares nos dois correspondentes e ordenação quando preparada.
2. Conversões de cada tipo de origem preservam objetivo/verdade e mantêm pendência honesta quando faltam dados. Validador de formato/gabarito não é removido para aceitar conversão incompleta.
3. Origem/família/variante/revisão demonstradas em API, UI e persistência; banco antigo, sessões e histórico preservados. Snapshot anterior não muda após reedição da origem.
4. Retentativa, cancelamento, geração concorrente e resposta antiga não duplicam nem sobrescrevem versão atual. Falha/chave ausente não perde origem nem dispara outro modelo.
5. Matrícula revogada/conta alheia, variantes privadas/não revisadas e gabaritos futuros continuam bloqueados. Campos de publicação, nota e dificuldade não são confiados ao cliente.
6. Todos os jogos compatíveis selecionam variante real, não mero badge. Relatórios/quantidades não duplicam o mesmo item lógico e notas do Diário não mudam por adaptação.
7. Testes com IA simulada, novos testes oficiais e regressões; consumo comparado antes/depois, tamanhos medidos, SDK/rules e UI390px/rede lenta. Sem dependências, migração ou publicação até revisão independente.

Plano: `docs/plans/2026-12-02-questoes-multijogo-progressivo.md`. Repasse único: `docs/prompts/2026-12-02-antigravity-questoes-multijogo-progressivo.md`.


## Complemento03/12/2026 — quatro alternativas nos jogos compatíveis

Solicitação do proprietário: priorizar quatro alternativas nas atividades de múltipla escolha quando a modalidade permitir. A implementação automática multijogo continua pendente; o suporte atual de renderização não equivale à geração de variantes.

- Nova questão de múltipla escolha manual ou gerada por IA deve oferecer quatro alternativas como padrão, com uma correta e três distratores pedagogicamente plausíveis. IA não deve reduzir silenciosamente para duas opções em jogos compatíveis.
- Preservar todas as quatro alternativas da origem nos DTOs, snapshots, embaralhamento e renderizadores dos jogos compatíveis, tanto em salas quanto no Revisar sozinho. Gabarito vinculado ao ID estável, nunca à posição visual.
- No acervo com duas/três alternativas, manter original e sessões antigas; preparar complementação revisável, sem inventar distratores automaticamente sem contexto. Não truncar questões antigas com mais de quatro opções nem regravar dados reais nesta implementação.
- Pares e ordenação usam seus formatos próprios; não impor quatro alternativas a mecânicas incompatíveis. Variante de múltipla escolha derivada desses formatos segue padrão de quatro alternativas quando houver contexto suficiente e revisão.
- Testes novos devem provar criação manual/IA/importação, preservação A–D até a tela do aluno em cada modalidade compatível, embaralhamento/gabarito correto, legado e falta de contexto. Rejeitar alternativas vazias/duplicadas e não preencher com placeholders para atingir quantidade.

## Contrato técnico — Família, Variantes, Persistência e API (Lote B)

### Schema em `aulaGamificadaDocentes/{uid}/questoes/{questaoId}`
- `familiaId` (`string`, padrão = `id` da origem), `origemQuestaoId` (`string`), `hashFonte` (`string`), `revision` (`number`).
- `variantes`: mapa opcional por formato canônico (`multipla_escolha`, `pares`, `ordenacao`, `resposta_aberta`):
  - `formato`, `status` (`pronta | aguardando_revisao | pendente | gerando | falha | contexto_insuficiente`), `origem` (`original | deterministica | ia`), `revisaoFonte`, `hashFonte`, `aprovada` (`boolean`), `motivoPendencia` (`string`), `dados` (payload normalizado do formato, sem duplicar `imagem` base64).
- **Invalidação e compatibilidade:** edição da origem incrementa `revision` e invalida variantes com `revisaoFonte !== revision || hashFonte !== hashAtual` para novos usos, sem alterar snapshots/tentativas/notas anteriores. Questões antigas sem `variantes` continuam válidas pelo campo `tipo` original.
- **Padrão de 4 alternativas:** novas questões `multipla_escolha` (manual, IA ou derivadas) exigem `4` alternativas (`A..D`) com 1 correta por ID estável e 3 distratores plausíveis; legado de 2–3 alternativas permanece íntegro e recebe apenas prévia revisável de complementação.

### Endpoints HTTP (`aula-gamificada`)
- `POST /api/aula-gamificada/questoes/[id]/adaptar`: prepara determinística + 1 chamada IA agrupada apenas para formatos faltantes (nunca dentro de transação Firestore; respeita BYOK/Gemini Free, sem persistir chave e descartando resposta tardia se `revision` mudou).
- `POST /api/aula-gamificada/questoes/[id]/variantes/aprovar`: revisão docente explícita por formato (`formatos`, `expectedRevision`, `requestId`); aprovar a origem não aprova automaticamente variantes de IA.
- `GET /api/aula-gamificada/questoes/retroativo`: prévia pura e idempotente dos formatos faltantes/complementação do acervo do próprio professor (somente leitura em produção).
