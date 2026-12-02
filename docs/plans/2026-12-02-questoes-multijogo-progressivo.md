# Plano — revisão progressiva e questões multijogo

**Objetivo:** permitir níveis mistos na mesma revisão e preparar automaticamente variantes dos conteúdos para as modalidades existentes.
**Arquitetura:** seleção pura compartilhável; regras/seleção final no servidor; origem e variantes versionadas; geração pelo gateway atual e revisão docente. Preservar autenticação, snapshots, metadados de publicação e consumo por identidade.
**Stack:** Next/React, camadas atuais, Firebase Admin/Firestore, gateway universal, Vitest. Nenhuma dependência nova.

Status: plano para Antigravity; execução local, sem deploy. Dois lotes independentes, com entrega do primeiro antes do segundo se necessário. Não bloquear o pedido do print até concluir todo o motor de adaptação.

## A. Todos os níveis no Revisar sozinho
1. Ler `JOGOS_SELECAO_PROGRESSIVA_SPEC.md`, regras/PRD/testes e contratos de plataforma/sessões. Definir estratégia opcional de sessão, assinatura de idempotência e representação de composição preservando requisições antigas.
2. Criar novos testes Red de seleção: cotas3/2/1 para seis quando disponíveis, falta de níveis, redistribuição, usar todas, sem reposição, estabilidade e ordem global entre fases. Não salvar quarta dificuldade nas questões.
3. Implementar utilitário de domínio e ramo de estratégia em `aplicacao/revisao-autonoma/RevisaoAutonomaService.js`. Fonte autorizada e série/turma/professor/conteúdo não podem ser misturados. Preservar assinatura legada para requisições antigas.
4. Adaptar catálogo/seleção em `components/revisao-autonoma/RevisaoAutonoma.jsx`: opção Todos os níveis · progressivo, contagens somadas da mesma origem, composição real, quantidade menor ou Usar todas. Atualizar revalidação no focus, origem, histórico/retomada e repetição dos erros.
5. Mapear `sessaoJogos.js`, `sessaoV2.js`, `dominio/revisao-autonoma/plataformaV2.js` e renderizadores; suportar mais de10/24 questões sem corte silencioso. Versionar somente o necessário, preservar schema3 dos jogos e sessões antigas. Última fase parcial deve usar todas as questões uma única vez.
6. Executar UI real → HTTP → serviço → snapshot/progresso, com mesmo conteúdo em duas séries/professores, sem gabarito no catálogo. Aceite de Quantidade de desafios precisa refletir total selecionado, não somente somar números no select.

## B. Adaptação automática multijogo
1. Antes de fonte, registrar contrato de família/variantes, status, revisão, armazenamento e API em specs específicas/ARCHITECTURE/DATABASE_SCHEMA/API_SPEC. Medir leitura/payload e definir falha/retomada com credencial BYOK sem persistir segredos.
2. Criar novos testes Red para conversões/validação, falta de contexto, idempotência e concorrência. Geração simulada; nenhuma chave ou chamada de IA real.
3. Criar regras puras no domínio, orquestrador na aplicação e adaptador de IA na infraestrutura. Integrar criação manual/IA/importação de `AulaGamificadaService.salvarQuestao`/`gerarQuestoes` com fluxo único, sem colocar I/O de IA dentro de transação Firestore ou prender o salvamento à disponibilidade do modelo.
4. Banco/GerarComIA: mostrar origem e prontidão por formato/jogo, revisão conjunta, retry só faltantes. Edição invalida derivados para novos usos e descarta geração tardia, preservando rascunho, snapshots e liberação anterior legítima.
5. Catálogo/preparação/editor/servidores de salas e revisão autônoma resolvem variante compatível por modalidade. Adaptar normalização de IDs/DTOs, contagem de item lógico e publicação sem quebrar legado. Não trocar só tipo nem relaxar autorização/gabarito.
6. Preparar prévia retroativa das54 originais, sem execução em produção. Testar repetição sem duplicatas, versões antigas e conteúdo insuficiente. Geração não implica revisão/publicação automática de variantes.

## Verificação e entrega
Novos testes sugeridos: `tests/unit/selecao_progressiva.test.js`, `tests/integration/revisao_autonoma_progressiva.test.js`, `tests/unit/components/revisao-autonoma/MultiniveisProgressivo.test.jsx`, `tests/unit/questoes_variantes.test.js`, `tests/integration/questoes_adaptacao_automatica.test.js`, `tests/contract/questoes_variantes_acesso.test.js` e componente de revisão multijogo. Mapear em TESTS_SPEC antes da implementação.

Testes atuais com cotas/opções antigas (ex.: `SelecaoConteudo.test.jsx`) não estão autorizados a mudar: informar arquivo e delta necessário se incompatíveis, sem reduzir assertivas. Novos testes não podem apenas espelhar helpers; testar o pedido real pelo servidor e snapshot de jogo.

Executar dirigidos, suíte completa, lint/build, SDK/rules e homologação de componentes390px/rede lenta. Emulador pode reutilizar o Java portátil existente, se ainda disponível, usando apenas projeto demo/host local. Registrar ignorados corretamente. Revisão independente de persistência/isolamento e evidências antes de qualquer commit/push/deploy do executor.
