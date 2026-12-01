# Revisão do lote Antigravity — 27/11/2026

Resultado: **não aprovado ainda**. Revisão somente; nenhum código ou teste alterado nesta rodada.

Validação executada: cinco arquivos do escopo da assistência (domínio original, travas novas, componente original, evolução nova e contrato HTTP): 24 testes aprovados. Isso não demonstra cobertura dos achados abaixo. Não foi repetida suíte inteira nesta revisão de leitura.

Achados por inspeção:

- `AssistenciaPlano.jsx:32,83` e `piloto.js:81`: confirmação inicia/retorna true; novo fluxo não exige aceite positivo antes de substituir texto.
- `AssistenciaPlano.jsx:105,276–291`: revisão de vazios não é guardada pelo handler nem pelo botão; pedido declara revisado sem exigir checkbox.
- `AssistenciaPlano.jsx:110–129`: seleção múltipla termina em break após primeira resposta; funcionalidade está incompleta para os destinos anunciados.
- `AssistenciaPlano.jsx:89–95,321`: aplicação de proposta oriunda dos vazios depende da trava do seletor de campo único, que pode apontar outro destino.

Gate de geração real permanece fechado; os achados precisam de correção antes de habilitação ou aprovação. Repasse pronto em `docs/prompts/2026-11-27-antigravity-correcao-piloto.md`. Não foi enviado automaticamente ao aplicativo nesta rodada.

## Segunda revisão após correções

As quatro correções iniciais foram inspecionadas. Execução focada: **28 aprovados e 1 falha** em cinco arquivos. A falha é o cenário antigo que aplica texto preenchido sem marcar a confirmação; adaptação limitada solicitada ao usuário, ainda pendente nesta revisão. Nenhum teste existente foi modificado pelo chat nesta rodada.

Novo achado reproduzido: aceitar a primeira proposta no editor com `useState`/`setPlano` elimina as demais, pois mudança de plano limpa toda a fila. O teste do Antigravity emprega `vi.fn()` sem atualizar o plano e não cobre essa integração. Reprodução e log em `docs/evidencias/2026-11-27-ia-universal-revisao/`. Correção delegada em `docs/prompts/2026-11-27-antigravity-correcao-fila.md`. Lote ainda não aprovado; gate permanece fechado. O teste de reprodução é evidência deliberadamente vermelha, fora da suíte normal.

## Adaptação autorizada do clique de confirmação

Usuário autorizou expressamente somente acrescentar o clique de confirmação. Aplicado no primeiro cenário de `tests/unit/components/planejamento/AssistenciaPlano.test.jsx`. Conferência por substituição inversa comprova todo o restante idêntico. Resultado: quatro testes do arquivo aprovados. Sem alteração de código produtivo, sem suíte completa nesta adaptação isolada e sem publicação. O problema integrado de perda da fila continua pendente do Antigravity; esta aprovação não encerra a revisão do lote. Evidências: `docs/evidencias/2026-11-27-ia-universal-revisao/clique-confirmacao-autorizado.diff` e `clique-confirmacao-autorizado.txt`.

## Terceira revisão — fila preservada, aceite durante carregamento ainda bloqueia UI

Validação focada atual: **44 testes aprovados em sete arquivos**. Inspeção confirma a diferenciação entre aceite local e edição externa e a preservação das propostas restantes. Gate IA-03 permanece fechado.

Achado adicional reproduzido com estado real: aceitar a primeira proposta enquanto a segunda consulta está pendente muda o plano e aborta a consulta antiga. O estado ocupado não é limpo porque `finally` depende de `vigente()`, falso após o aborto; painel fica preso em Consultando. Botões/handlers de aplicar permitem ação com ocupado=true.

Reprodução e log: `docs/evidencias/2026-11-27-ia-universal-revisao/fila-em-andamento.test.jsx` e `fila-em-andamento-falha.txt`. Teste executado com configuração temporária específica, fora da suíte normal; nenhuma alteração em código ou testes existentes nesta revisão. Repasse da correção mínima: `docs/prompts/2026-11-27-antigravity-fila-ocupada.md`. Lote ainda não aprovado; não foi repetida suíte completa com bug conhecido.

## Revisão final da correção de carregamento — aprovada no recorte local

O chat reexecutou os oito arquivos focados: **46 testes aprovados**. Também repetiu a reprodução independente `fila-em-andamento.test.jsx`: **um teste aprovado**, antes falhava. O lint dos dois arquivos de código do escopo encerrou com exit 0 e nenhuma saída de erro. Inspeção confirmou guardas `ocupado` nos handlers e botões de aplicação, preservação da fila após consulta, falha parcial com liberação da UI e gate IA-03 fechado. Nenhum código produtivo ou teste existente foi modificado nesta revisão.

**Sem novo achado bloqueante neste delta; correção funcional aprovada localmente.** A suíte completa de 2399 aprovados/11 ignorados e build são resultados informados no relatório do Antigravity; não foram reexecutados pelo chat nesta revisão focada. Não confundir esses resultados com nova execução independente. A aprovação não habilita chamadas reais, publicação ou fases futuras.

Evidências desta rodada: `revisao-final-46-testes.txt`, `fila-em-andamento-corrigida.txt` e `lint-revisao-final.txt` na pasta de evidências da revisão. Pendências que continuam: IA-03/termos Gemini, migração de gateways/rotas legados, limpeza explícita de segredos históricos, catálogo curricular, Storage e demais fases previamente documentadas.
