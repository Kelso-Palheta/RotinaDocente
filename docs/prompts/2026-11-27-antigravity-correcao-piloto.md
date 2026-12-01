# Antigravity — corrigir evolução do piloto antes da aprovação

Projeto: `/Users/kelsopalheta/Developer/RotinaDocente`.
Leia AGENTS aplicáveis, RULES, TESTS_SPEC e o repasse `docs/prompts/2026-11-27-antigravity-ia-universal.md`. Preservar todo o trabalho alheio e gate IA-03 fechado. Sem novas dependências, credenciais reais, commit/push/deploy.

Revisão do chat: 24 testes do escopo passaram em 27/11/2026, mas não cobrem os casos abaixo. Não considerar o lote aprovado.

## Correções necessárias

1. **Confirmação explícita não pode vir marcada.** Em `AssistenciaPlano.jsx`, estado inicial e retorno de `sugerir()` fazem `setConfirmarSubstituicao(true)`. O docente consegue substituir texto sem marcar a confirmação. Iniciar/reiniciar desmarcada para cada proposta com texto existente. A validação prévia não equivale a aceitar substituição. O domínio hoje tem `confirmarSubstituicao=true` por padrão; revisar contrato e distinguir compatibilidade histórica de nova ação que exige aceite, sem contornar a proteção com confirmação automática.
2. **Revisão do recorte nos vazios não é exigida.** `revisadoVazios` existe, mas o botão não o considera em `disabled` e `consultarVazios()` não o valida; ainda envia `revisado:true` no body. Bloquear na UI e no handler antes de obter credenciais/token/fetch. Mostrar recorte de todos os destinos efetivamente enviados; mudança de seleção/plano deve invalidar a revisão anterior.
3. **Seleção múltipla processa só um item.** `consultarVazios()` contém `break` incondicional depois da primeira resposta. Não anunciar N destinos/orçamento e produzir só um silenciosamente. Implementar fila explícita de prévias com aceite por destino e no máximo uma chamada por destino selecionado. Primeira falha/gate fechado interrompe sem novas chamadas, sem aplicar nada silenciosamente e sem perder resultados anteriores. Não disparar chamadas extras por render, seleção ou aceite.
4. **Trava da proposta deve usar o destino da proposta.** No modo vazios, `campo`/`etapaId` ainda são os seletores do modo único. `aplicar()` e seu botão usam `campoTravado` desses seletores; uma trava no objetivo pode bloquear a proposta da avaliação. Resolver trava/estado por `proposta.contexto.campo/etapaId` e conferir novamente no aceite. Testar objetivo travado + avaliação vazia/destravada e orientação específica por ID.

## Testes de aceite novos antes de código

- Proposta para texto preenchido: confirmação começa desmarcada, aplicar desabilitado; só altera após aceite explícito. Outra proposta exige novo aceite.
- Vazios sem revisão: zero chamadas de credenciais/token/fetch. Alterar destinos revoga revisão.
- Dois destinos selecionados e gateway simulado com sucesso: ambos aparecem em prévias identificadas, orçamento respeitado, nenhuma aplicação automática; aplicar um não perde o outro indevidamente.
- Gateway fechado/erro no primeiro: exatamente uma chamada, zero aplicação e texto manual preservado.
- Proposta usa trava do próprio destino; não depende do seletor anterior.
- Conta/plano/campo alterados durante fila: resultados antigos não entram em outro contexto.

Preservar testes existentes. Se um teste antigo assumir substituição sem confirmação, informe o cenário e peça autorização específica; não marque confirmação automaticamente para fazê-lo passar. As autorizações anteriores não se estendem a novos testes.

Atualizar specs, TASKS, relatório e evidências. Depois dos testes focados, validar suíte completa/lint/build adequados. Retornar diff e resultados reais, sem declarar aprovação com base só em mocks ou sem resolver os achados. Não mexer em autenticação/BYOK/rotas antigas neste lote.
