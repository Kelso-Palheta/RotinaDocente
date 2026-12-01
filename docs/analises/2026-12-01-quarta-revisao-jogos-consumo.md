# Quarta revisão independente — contexto das gravações diferidas

01/12/2026. **R3-C1 corrigido nas verificações locais; nenhum novo bloqueio técnico reproduzido.** Publicação permanece separada da aprovação desta revisão.

Comparação com o manifesto da terceira revisão: somente `frontend/src/aplicacao/aula-gamificada/EstadoLeituraService.js` foi alterado entre as fontes/testes já inventariados; o executor acrescentou o teste oficial `consumo_r3_c1_gravacoes_diferidas.test.js`. Testes antigos e reproduções preservados.

## Correção confirmada
Cada entrada set/create/delete do buffer guarda uma identidade técnica imutável separada de `dados`. Overwrite substitui corretamente a identidade da operação final. O flush nativo executa sob o contexto de cada entrada; a instrumentação Admin preserva esse contexto até o commit vencedor. As projeções usam os responsáveis já capturados em operações autorizadas, sem inferir identidade do corpo ou do caminho. Operações neutras continuam não atribuídas.

Prova anterior imutável reexecutada pelo revisor principal: entrada ao vivo HTTP200 com cinco gravações e resposta HTTP200 com seis gravações, **todas atribuídas a prof_A**. Revisão independente adicional confirmou entrada/resposta remotas com uma/duas gravações atribuídas, incluindo Logging agregado sem gravações órfãs.

Overwrite, create/delete, múltiplas salas/identidades, concorrência, callbacks, retry, falha de commit e replay foram verificados nos novos testes e em reprodução independente. Identidade permanece metadado interno; documentos acadêmicos não recebem campos da observabilidade. Nenhum novo acesso indevido ou mistura de contas foi reproduzido.

## Preservação das correções anteriores
R2-J3 continua verde: raiz remota sem versão de leitura, projeções removidas e nova versão ao vivo concluída com ordem correta de transação. J1 preserva nota histórica7 e registra10 em coluna própria. Verificação integrada de J2 permanece aprovada. Checksums/domínio, snapshot readOnly, autorização e fila/hook do Diário permaneceram intactos na comparação.

## Evidências e validação
Pasta `docs/evidencias/2026-12-01-quarta-revisao-jogos-consumo/`: provas, comparações de hashes e logs. Dirigidos independentes de consumo:51 testes/17 arquivos aprovados; jogos:29 testes/8 arquivos aprovados. Contagens sobrepostas, não somar à suíte completa.

### Resultado final dos comandos
- Suíte completa `npm test -- --maxWorkers=2`: **3.049 testes aprovados, 15 ignorados; 633 arquivos aprovados, 7 ignorados**, exit0.
- SDK/regras pertinentes executados separadamente: **4/4 testes aprovados, 2/2 arquivos**, exit0. Incluem novo cenário J3 no SDK real, snapshot readOnly, negação de acesso direto às projeções e30 respostas concorrentes. Não somar esses resultados à suíte como se os15 testes ignorados tivessem sido todos executados: onze de outros fluxos continuam sem reexecução nesta rodada.
- `npm run build`: exit0, **51/51 páginas**. ESLint do único arquivo fonte alterado: exit0, sem avisos/erros. `git diff --check`: aprovado.
- Foi reutilizado Java21 portátil existente em `/tmp/rotina-seguranca-v3/emulador/`, somente no subprocesso do emulador. Nenhuma instalação/configuração global. CLI executada com projeto `demo-rotina-lote-b` e host local explícito; SDK J3 usa projeto demo separado. Emulador encerrado normalmente após os testes. Nenhum dado de produção foi usado.

Conclusão: **aprovação técnica local do escopo revisado**, sem novo achado reproduzido. Próxima etapa: homologação autenticada real e liberação da publicação em etapa própria. Não se declara validação global de todos os módulos ou da infraestrutura de produção.

Nenhuma fonte ou teste existente alterado nesta revisão. Sem dados reais, alteração de IAM/billing/regras em produção, instalação, commit, push ou deploy. Homologação em navegador real autenticado390px/rede lenta ainda precisa ocorrer antes da publicação; testes Node/jsdom não a substituem.
