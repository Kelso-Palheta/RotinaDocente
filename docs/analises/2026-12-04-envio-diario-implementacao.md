# Envio opcional de formulários ao Diário

## Implementação

No acompanhamento, **Enviar notas ao Diário** abre seleção explícita de bimestre, destino e alunos. Destinos: coluna existente, nova coluna ou simulado da turma de origem. Máximo do formulário permanece; aproveitamento sem arredondamento intermediário é convertido para a escala do destino. Simulado usa escala de lançamento e mostra peso no total.

Prévia não altera notas. Valores existentes, inclusive zero, são preservados por padrão; substituição exige escolha individual, nova prévia e reconhecimento final. Teto de atividades tem reconhecimento separado. Confirmação exibe recibo somente após commit; repetir requisição usa a mesma identidade. Histórico mostra origem, valores e alteração posterior da fonte; desfazer tem prévia reversa e protege edições posteriores.

Servidor revalida proprietário, matrícula, origem, versão, configuração, vínculos de outras integrações, revisão e hash do Diário. Transação grava patch, revisão, recibo e consumo do plano atomicamente. Nova coluna é reutilizada entre lotes. Planos30min, máximo100 alunos e orçamento conservador5MiB; documento do Diário limitado a900KiB em JSON antes de gravar. Esses limites são conservadores, não substituem os limites efetivos do Firestore.

Rascunho local pendente/ilegível bloqueia prévia e confirmação, inclusive quando surge durante obtenção do token. Rascunho surgido durante commit é preservado com aviso. Notificação usa o canal existente do Diário; fila só recarrega estado salvo. Rascunhos não enviados de outro dispositivo não são detectáveis; revisão da nuvem protege o salvamento posterior.

Nenhuma nota real foi lançada para homologação. Nenhum envio publica automaticamente no Portal. Produção não foi autorizada nesta etapa; apenas deployment de prévia autorizado posteriormente.

## Revisão e evidências

- Backend passou por revisão independente da especificação; corrigidos histórico/auditoria, resposta alterada, erro422 e lacunas de teste de precisão/atomicidade/desfazer. Revisão adicional de qualidade por subagente foi interrompida por falta de créditos; responsável principal revisou integração, transações e interface diretamente.
- Emulador Firestore real:2/2. Confirmações concorrentes têm efeito único; replay não regrava; lote reutiliza coluna; falha após preparar todas as escritas não deixa efeito parcial; outra conta negada; fonte e Portal preservados. Rules REST incluem controle positivo do proprietário e bloqueios de plano/recibo, inclusive para proprietário.
- Interface:12 testes, incluindo seleção por página, confirmações, rascunhos, perda de resposta/retry após expiração, troca de conta, histórico/desfazer, foco e regressão de tabela duplicada. Testes antigos preservados.
- Navegador com componente real e API inteiramente sintética:390px, documento390px, tabela760px dentro de área314px; sem overflow horizontal externo. Prévia7,20/10→1,44/2 e recibo sintético conferidos. Foco inicial no diálogo, Tab/Shift+Tab contidos, Escape devolve foco ao botão. Servidor reproduzível em `docs/evidencias/2026-12-04-envio-diario/visual-server.mjs`.
- Lint completo:0erros/27avisos preexistentes; arquivos alterados após esse gate também verificados diretamente.

Suíte completa, build e commit/push: resultado final registrado em `docs/evidencias/2026-12-04-envio-diario/validacao.json` quando concluídos. Build local sofre bloqueio ambiental Turbopack (`binding to a port: Operation not permitted`); prévia no Vercel exigiu autorização explícita após rejeição automática inicial, concedida pelo usuário. Não houve tentativa de contornar a rejeição.

Diagnóstico separado do Portal: `2026-12-04-publicacao-portal-escopo.md`.
