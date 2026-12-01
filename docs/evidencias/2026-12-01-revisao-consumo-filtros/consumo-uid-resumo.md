# Revisão independente — consumo por usuário

Data: 01/12/2026. Somente leitura de fontes e testes existentes; evidências novas nesta pasta. Sem cloud real, commit, push ou deploy.

## Execução
- Reprodução: da raiz, `node --experimental-loader ./docs/evidencias/2026-12-01-jogos-avaliativos-urgente-revisao/node-loader.mjs docs/evidencias/2026-12-01-revisao-consumo-filtros/reproduzir-consumo-uid.mjs`.
- Testes: de `frontend/`, `npm test -- consumo_admin ConsumoAdmin consumo_usuario ConsumoPorUsuario`.
- A reprodução usa fetch falso sem rede e scheduler injetado; remove somente import de Next `after()` da fábrica de telemetria para executá-la em Node isolado. A lógica da fábrica permanece idêntica.

## Achados P2 confirmados
1. `frontend/src/infraestrutura/consumo/contextoServidor.js:65`: aluno recebe `responsavelUid:null` porque `frontend/src/infraestrutura/aula-gamificada/acessoServidor.js:39` entrega apenas `{tipo:'aluno',loginKey}`. Os únicos wrappers de contexto ficam nos handlers de jogos e revisão, antes da aplicação; nenhum wrapper enriquece o ator após vínculo/sala validado. Filtro por professor não inclui custo de seus alunos. Fixtures dos testes inventam `professorUid`, ausente no ator real.
2. `frontend/src/infraestrutura/consumo/GoogleConsumoGateway.js:109-116`: limite só valida ambas datas; aceita dataInicio isolada de 2020 e datas impossíveis. Intervalo explícito usa UTC, divergindo da janela diária America/Los_Angeles. Outputs completos dos filtros aceitos em JSONL.
3. `frontend/src/infraestrutura/consumo/telemetriaServidor.js:67-70` e `frontend/src/components/consumo/PainelConsumo.jsx:135`: na 501ª chave há descarte contabilizado somente em eventosDescartados, mas UI alerta apenas falhasEnvio. Output: 501 entradas, 500 enviadas, falhasEnvio=0, eventosDescartados=1, uiExibeAviso=false.

## Cobertura e incompletudes
- `consumo-uid-contextos-rg.log` comprova os únicos pontos de entrada com AsyncLocalStorage: `infraestrutura/aula-gamificada/httpServidor.js:306` e `infraestrutura/revisao-autonoma/httpServidor.js:34`. Outros módulos/IA permanecem sem contexto quando executados por rotas próprias. Não foi entregue inventário formal de cobertura nem atualização dos contratos de consumo.
- UI não tem filtros de período e omite cinco módulos válidos na lista: apresentacoes, recursos-visuais, portal, horario e calendario.
- `ConsumoService.consultarFiltrado` substitui `porModulo` global pela consulta filtrada; a tabela global de módulo muda sem rotulagem correspondente. Critério pede preservá-la.
- P3: `Dashboard.js:68-83` nunca zera autorizado após mudança de UID; o botão pode permanecer visível após administrador→professor. API continua protegida; não demonstrado vazamento de métricas.

## Resultado
Não aprovar consumo por usuário antes de corrigir os três P2 e completar critérios pendentes. Suíte dirigida: 40 testes em 13 arquivos aprovados; novos testes não cobrem os cenários reproduzidos. Nenhuma alegação sobre aprovação da suíte completa/build desta revisão.
