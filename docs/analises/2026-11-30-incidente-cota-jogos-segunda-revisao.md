# Contenção de cota — Segunda revisão independente

30/11/2026. **P2 de reconexão manual corrigida; Lote A ainda não aprovado por corrida entre polling e ação explícita.** Sem edição produtiva/testes recebidos nesta revisão. Novo teste independente e documentação/evidências; sem commit/push/deploy/billing. Correção de notas IA permanece separada.

## Correção anterior verificada

Reconectar respeita deadline de quota, não prorroga espera por cliques e não duplica tentativa na expiração. Reprodução independente anterior e novos casos de cliques/ações/erro comum passam. Remoção do parâmetro ignorarCooldown conferida no hook.

## P2 — Sucesso de polling anterior apaga cota mais recente

`executarCiclo`, após await da consulta de estado, sempre executa `cooldownAteMs = 0`, `setConexao('conectado')` e `setErro(null)`. Não distingue se `registrarCota` recebeu falha mais recente de enviarResposta/enviarComando enquanto essa consulta estava em voo.

Reprodução com hook/API reais e fetch interceptado, papel aluno: entrar com sucesso; iniciar consulta de estado em t=5 s e mantê-la pendente; enviar resposta e receber 503/Retry-After 60; finalizar a consulta antiga com HTTP 200; avançar 5 s. Hook volta a consultar, ignorando a espera recém-registrada, e deixa de mostrar indisponibilidade. Uma requisição mais antiga bem-sucedida não pode revogar a restrição posterior.

Novo teste intocável `tests/unit/components/aula-gamificada/CotaRespostaPollingConcorrenteRevisao.test.jsx`: **1 falha**, porque consultas passam de 2 para 3 durante cooldown. Sem rede externa, dados reais ou alteração de sala em produção.

## Verificações próprias

- HTTP de quota, polling/visibilidade, reconexão anterior/correção e medição: **5 arquivos, 14/14 testes aprovados**, exit 0 (`focados-entrega.log`).
- Reprodução nova separada: **1 falha** (`cota-concorrente-red.log`).
- ESLint do hook: exit 0 (`lint.log`); git diff --check limpo.
- Hashes protegidos: **25/26 OK** (`hashes.log`). Divergência em useEntregas.js é da frente IA trabalhada em paralelo; não atribuir à contenção ou sobrescrever esse arquivo para adequar baseline.
- Build e suíte completa não repetidos nesta revisão devido ao bloqueio funcional comprovado. Números da entrega permanecem históricos.

Evidências próprias: `docs/evidencias/2026-11-30-incidente-cota-jogos-segunda-revisao/`.

## Continuidade

Versionar os eventos/restrições de quota e associar cada consulta à versão observada no início. Sucesso ou erro comum de consulta anterior não deve zerar deadline/erro/indisponibilidade de quota posterior. Agendar uma única tentativa para o prazo vigente; somente sucesso de nova consulta válida pode restaurar conexão. Preservar estado útil, contexto/visibilidade, reconexão manual em falha comum e idempotência.

Repasse `docs/prompts/2026-11-30-antigravity-cota-correcao-corrida-polling.md`. Lote B estrutural continua pendente: contenção de polling não garante capacidade gratuita para turma cheia. Nenhuma renovação ou recuperação de quota/publicação é afirmada.
