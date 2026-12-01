# Aula Gamificada — Contenção de consumo e cota excedida

30/11/2026. **Lote A aprovado tecnicamente localmente na terceira revisão independente.** Reproduções de reconexão/corrida verdes; alvos 20/20 e suíte completa própria 2743 aprovados/11 ignorados/zero falhas; build/lint/hashes 28/28 aprovados. Relatório `docs/analises/2026-11-30-incidente-cota-jogos-terceira-revisao.md`. Bloqueios das revisões abaixo são históricos. Não recupera quota nem confirma produção restabelecida. Lote B estrutural aguarda spec/revisão, sem implementação; nenhuma publicação/cobrança.

## Objetivo e limite

**Segunda revisão independente (30/11, registro histórico pré-correção P2):** reconexão manual corrigida; aguardava correção P2 para corrida de polling antigo bem-sucedido apagando cooldown mais recente (`CotaRespostaPollingConcorrenteRevisao.test.jsx`, relatório `docs/analises/2026-11-30-incidente-cota-jogos-segunda-revisao.md` e repasse `docs/prompts/2026-11-30-antigravity-cota-correcao-corrida-polling.md`). Endereçada na seção 6 de `docs/analises/2026-11-30-incidente-cota-jogos-conclusao.md`, pendente de 3ª revisão independente.

**Revisão independente de 30/11: Lote A não aprovado.** Reconexão manual usa bypass de cooldown e consulta antes de Retry-After; reprodução nova falhou. Relatório `docs/analises/2026-11-30-incidente-cota-jogos-revisao.md`; repasse `docs/prompts/2026-11-30-antigravity-cota-correcao-reconexao.md`. Durante cooldown, clique não antecipa/prorroga deadline nem limpa indicação de quota; no máximo agenda tentativa única para o restante. Erro comum sem quota conserva reconexão manual imediata.

Implementar contenção local verificável, sem mudar banco, notas ou faturamento. Esta correção **não renova cota já consumida** nem garante que a franquia gratuita suporte qualquer quantidade de turmas. Restabelecimento depende da renovação/liberação de capacidade e validação real posterior. Não publicar automaticamente durante o incidente; entregar mudança concreta para revisão.

## Lote A — Contenção delimitada

1. No handler HTTP de Aula Gamificada, reconhecer erro de cota Firestore de forma conservadora: código gRPC numérico 8 acompanhado de classificação/mensagem de quota, ou código canônico `resource-exhausted` correspondente. Não classificar todo erro interno como quota, nem repassar objeto bruto/stack/dados de consulta.
2. Resposta para quota: status 503, `error: 'SERVICE_QUOTA_EXCEEDED'`, mensagem clara de indisponibilidade temporária do serviço, `Retry-After: 60`, private/no-store e nosniff. Demais erros/auth/validações preservados. Diagnóstico interno mínimo por categoria/operação, sem código da sala, nomes, respostas, tokens ou credenciais. Não alterar identidade/autorização para restaurar acesso.
3. Cliente diferencia quota de falta de internet/sessão encerrada. Com esse código, parar ciclo rápido e respeitar cooldown de 60 segundos antes de nova tentativa automática; reconectar manualmente não cria loop ou pedidos simultâneos. Não efetuar logout, reiniciar sala ou avançar rodada. Preservar erros correntes e idempotência existentes.
4. Aumentar intervalo padrão de atualização bem-sucedida de estado de 2500 para **5000 ms** como contenção. Manter opção de intervalo explícito para consumidores/testes e respostas imediatas às ações do usuário. Cronômetro visual local de 250 ms permanece local e não dispara consulta. Isso reduz a frequência teórica de polling pela metade, não equivale a medir redução total de leituras em produção.
5. Aba oculta suspende polling periódico; ao voltar visível, buscar estado atual uma vez e retomar cronograma, respeitando cooldown de quota e trava de requisição em voo. Desmontagem/troca de sala/papel/sessão cancela timers/listeners/resultado antigo; StrictMode não duplica assinaturas. Não atrasar envio explícito de resposta de uma aba visível por causa do novo intervalo.
6. Sem mudanças em pontuação, prazos do servidor, recibos, requestId de retry, notas, catálogo, snapshot de questões ou regras das modalidades. Nunca indicar resposta aceita antes da confirmação do servidor, nem revelar gabarito antecipadamente. Não prometer recuperação de respostas nunca persistidas; não apagar rascunhos existentes ao receber erro de cota.
7. Não alterar em lote outros módulos, autenticação, rules, transporte IA ou produção. Login/boletim também estão afetados pela cota compartilhada, mas tratamento público adicional nesses endpoints é etapa separada, não refatoração silenciosa neste lote.

## Lote B — Redução estrutural, ainda não implementável neste repasse

`AulaGamificadaService.estado/projetar` lista todos os participantes e todas as respostas a cada consulta; `autorizarAluno` consulta vínculo, turmas e participante. Não trocar isso por cache global de resposta de professor ou retirar verificações de matrícula. Há modalidades/rankings de equipes que dependem de respostas acumuladas, portanto simplesmente consultar só a rodada atual pode quebrar pontuação.

Entregar medição em testes com store contador de **documentos retornados**, não apenas número de chamadas: turmas de 1/15/30/60 alunos, sala ociosa e respostas ao longo de várias rodadas. Separar leituras de autenticação, autorização, conteúdo, participantes e respostas. Preparar proposta de projeções agregadas versionadas/leituras direcionadas com atualização atômica nas mutações, limites de documento/transação e compatibilidade com salas existentes. Dados de professor/aluno e recibos precisam permanecer isolados; gabarito depende da fase de revelação. Cache em memória de instância serverless é apenas otimização eventual, nunca fonte de autoridade ou solução exclusiva de capacidade.

Lote B exige spec técnica própria e revisão antes de schema/migração/refatoração. Não apresentar a contenção A como resolução definitiva da amplificação de leituras.

## TDD e aceite

Novos testes previstos: `tests/contract/aula_gamificada_cota_http.test.js` e `tests/unit/components/aula-gamificada/CotaPollingContencao.test.jsx`.

- Erro de quota => 503/código/Retry-After; erro diferente mantém contrato; auth continua antes do serviço; zero stack/segredo na resposta.
- Timers falsos: polling padrão de 5 s, cooldown de quota de 60 s, aba oculta sem consultas periódicas e retomada única sem concorrência. Intervalo explícito preservado.
- StrictMode, troca/desmontagem e resposta tardia não criam timers/pedidos antigos. Relógio visual não consulta servidor.
- Envio/retry/recibo sem duplicação; erro não zera histórico, não marca aceite artificial e não altera fase/nota.
- Testes recebidos não podem ser alterados sem autorização específica; criar novos RED/GREEN e inspecionar conflitos antes de solicitar escopo adicional. Não aumentar timeout/skips nem criar bypass produtivo para fixtures antigas.

Após novos/regressões: lint, build, suíte completa com dois workers, hashes de arquivos protegidos e diff check. Logs de produção só leitura e sanitizados; sem dados reais nos testes. Gate IA continua fechado e b4a/progressivo permanecem pendentes independentes.
