# Revisão independente — jogos, filtros e consumo por usuário

01/12/2026. Resultado: **os dois lotes ainda não estão aprovados para publicação**.

Repasses revisados: `docs/prompts/2026-12-01-antigravity-correcao-urgente-filtros.md` e `docs/prompts/2026-12-01-antigravity-consumo-por-usuario.md`. Base: HEAD `06a8096` e árvore local completa, incluindo fontes/testes novos não rastreados. Revisão de fontes, execução da suíte, build, lint, reproduções de aplicação em memória e componentes reais com HTTP simulado. Nenhum dado de produção foi escrito, nenhum código-fonte ou teste existente foi modificado nesta revisão.

## Jogos e filtros: cinco achados P2

### J1 — nova aplicação mantém vínculo com coluna de nota anterior
`frontend/src/aplicacao/aula-gamificada/CicloAtividadesService.js:574` copia `avaliacao`, incluindo `colunaPorTurma`, na nova versão. Reprodução: origem `REV1AAA`, nova `REV3AAA`, ambas apontando para `NOTA_ORIGINAL`. A prévia real de `sincronizarDiario` na nova sala propõe atualizar essa coluna de 7 para 10. A proteção de conflito permanece ativa: **não houve sobrescrita silenciosa**. Ainda assim, nova aplicação nasce ligada à nota histórica, contrariando preservação da origem e o comportamento do reinício. Limpar vínculos da nova aplicação e exigir associação deliberada pelo fluxo normal, mantendo a origem intacta.

### J2 — conversão revisão → avaliativa falha na interface
`frontend/src/components/aula-gamificada/EditarSalaModal.jsx:90` constrói avaliação com título/disciplina/conteúdo, mas não oferece bimestre, ano letivo e valor máximo quando a origem era revisão. Payload equivalente ao formulário recebe HTTP 422: “Informe um bimestre válido (1, 2, 3 ou 4).” O teste de serviço fornece avaliação completa manualmente, sem demonstrar que o professor consegue produzi-la. Implementar configuração acadêmica completa e teste editor real → HTTP → serviço, sem defaults inventados para período/escala.

### J3 — troca ao vivo → remota → ao vivo falha com 503
`frontend/src/aplicacao/aula-gamificada/EstadoLeituraService.js:90` pula a atualização das projeções em sala remota e conserva versão/projeção anterior. Ao editar novamente para ao vivo, a validação de coerência falha: `LEITURA_INCOERENTE`, HTTP 503. Reproduzido antes de qualquer início/resposta. Tratar explicitamente transição de modos dentro da transação, sem remover checksum ou validação e sem exigir reparo manual para edição legítima.

### J4 — retornar à página invalida filtros mantendo aparência antiga
`frontend/src/components/revisao-autonoma/RevisaoAutonoma.jsx:107` reconstrói filtros após `focus` sem `anoEscolar` e `busca`. Os campos viram uncontrolled e podem continuar exibindo série/busca antigas enquanto os resultados passam a incluir outras séries. Reprodução: selecionar 1º ano EM e “fracoes”; voltar o foco com catálogo inalterado; conteúdo “Divisões”, exclusivo do EF, reaparece. Preservar e revalidar todos os filtros, opções e identidade da origem de forma consistente.

### J5 — questão incompatível selecionada não pode ser removida no editor
`frontend/src/components/aula-gamificada/EditarSalaModal.jsx:300` rejeita o clique por incompatibilidade antes de verificar se o ID já estava selecionado. Trocar Quiz → Memória deixa a questão de múltipla escolha selecionada, mas clicar para removê-la não funciona. Isso impede montar a seleção válida da nova modalidade. Remoção explícita de selecionada deve ser possível; critérios de elegibilidade continuam obrigatórios para inclusão e salvamento. Reprodução do componente real demonstra checkbox true antes e depois do clique.

## Consumo por usuário: três achados P2

### C1 — professor responsável ausente nos alunos reais
`frontend/src/infraestrutura/consumo/contextoServidor.js:65` usa `ator.professorUid`; entretanto `frontend/src/infraestrutura/aula-gamificada/acessoServidor.js:39` autentica aluno como `{tipo:'aluno', loginKey}`, sem esse campo. Contextos são instalados antes da autorização de vínculo/sala e não recebem responsável posteriormente. Resultado reproduzido: ator opaco correto, `responsavelUid:null`. Filtrar o UID docente exclui o uso de seus alunos. Resolver responsável a partir de vínculo/sala efetivamente autorizado, sem aceitar UID do corpo e sem presumir professor único. Operações anteriores à resolução precisam ter cobertura explicitamente não atribuída.

### C2 — período inválido, sem limite efetivo e com fuso incorreto
`frontend/src/infraestrutura/consumo/GoogleConsumoGateway.js:109` limita período somente quando ambas as datas existem; data inicial isolada `2020-01-01` produz consulta de quase sete anos. Também aceita `2026-99-99`. Período explícito usa meia-noite UTC, diferente do dia de cota Pacífico, que em 01/12/2026 começa às 08:00 UTC. Validar datas reais, normalizar extremos ausentes, limitar período efetivo e converter o intervalo pelo mesmo fuso/DST da cota. Rejeitar filtros inválidos antes de chamar Google.

### C3 — descarte de telemetria não aparece no painel
`frontend/src/infraestrutura/consumo/telemetriaServidor.js:67` descarta entrada ao exceder capacidade, incrementando `eventosDescartados`; `frontend/src/components/consumo/PainelConsumo.jsx:135` alerta apenas `falhasEnvio`. Reprodução: 501 identidades, 500 entradas enviadas, `eventosDescartados:1`, `falhasEnvio:0`, sem aviso. Mostrar perda/cobertura incompleta mesmo quando o envio restante foi bem-sucedido; esclarecer saúde local versus global.

## Aceites ainda incompletos
- Consumo: sem filtro de período na UI; lista de módulos omite apresentacoes, recursos-visuais, portal, horario e calendario. Contexto aplicado apenas a handlers de jogos/revisão autônoma; falta inventário explícito dos demais módulos/IA. Não declarar acompanhamento completo de todo usuário.
- Consulta filtrada substitui tabela global por módulo sem identificação correspondente, contrariando separação prevista. Preservar tabela global ou apresentar escopo inequivocamente separado conforme contrato.
- P3: Dashboard não zera autorização visual ao trocar UID; botão pode permanecer após administrador → professor. API segue bloqueando acesso. Não foi demonstrado vazamento de métricas.
- Documentos de execução não consolidaram ainda esses dois lotes; status não equivale a concluído/publicado. Homologação autenticada em 390px/rede lenta e emulador/rules continuam pendentes nesta revisão.

## Correções anteriores confirmadas
A corrida original do Diário agora preserva `RASCUNHO_IMPORTANTE` em memória e storage após falha offline durante recarga. Os novos testes de serviço passaram para materialização das atividades, DTO docente, remoção de turma e validação de prazo. Conversão do datetime-local usa componentes locais e preserva epoch intacto; teste de edição somente do título passa. Esses avanços não encerram os novos cenários acima.

## Validação e evidências
- Suíte completa, `npm test -- --maxWorkers=2`: **3.033 aprovados, 14 ignorados; 627 arquivos aprovados, 6 ignorados**. Não inclui reproduções extras em docs, executadas separadamente.
- Dirigidos dos dois lotes: **48 testes / 17 arquivos aprovados**. Consumo independente: 40/13; seis achados anteriores: 5/3, subconjuntos sobrepostos, não somar.
- `npm run build`: exit 0, 51/51 páginas. ESLint dirigido: exit 0, nenhum erro, dois warnings de imagem já existentes em RevisaoAutonoma. `git diff --check`: aprovado.
- Reproduções extras de UI: **2 falhas esperadas**, J4 e J5, sem erro de import; demonstram comportamentos que não estão cobertos na suíte principal. Não ajustar assertions para aceitar os defeitos.
- Reproduções em memória de J1/J2/J3/C1/C2/C3 reexecutadas pelo revisor principal, sem rede ou escrita real. Scripts, JSON/JSONL, logs e manifesto em `docs/evidencias/2026-12-01-revisao-consumo-filtros/`.
- Testes existentes preservados nesta revisão. O único diff antigo em tests continua sendo a adaptação anterior autorizada do contador `aula_gamificada_medicao_leituras.test.js`.

## Próxima entrega
Corrigir os oito achados, completar aceites e executar regressões reais, suíte/build e revisão independente. Prompt único: `docs/prompts/2026-12-01-antigravity-ajustes-revisao-jogos-consumo.md`. Sem commit/push/deploy dos lotes até aprovação. A produção permanece na versão estável anteriormente publicada.
