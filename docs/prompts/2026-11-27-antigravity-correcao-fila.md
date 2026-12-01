# Antigravity — correção final da fila com editor real

Projeto `/Users/kelsopalheta/Developer/RotinaDocente`. Preservar AGENTS, regras, alterações alheias, gate IA-03 fechado e trabalho somente local. Não modificar autenticação, credenciais, rotas, dependências ou testes existentes.

As quatro correções anteriores foram inspecionadas: confirmação inicia desmarcada, revisão de vazios exigida, loop percorre seleção e trava considera destino. Validação focada atual: 28 aprovados/1 falha; a falha do primeiro cenário antigo de `AssistenciaPlano.test.jsx` exige autorização específica ainda pendente para inserir somente clique de confirmação. Não contornar a confirmação nem alterar esse teste sem resposta do usuário. Permissões anteriores eram para outro cenário de transcrição.

## Bug reproduzido pelo chat

No editor real `PlanejarAula.jsx`, `onAplicar={setPlano}`. `aplicarItemFila()` muda o plano, disparando o bloco de sincronização de `AssistenciaPlano.jsx`, que executa `setFilaPropostas([])` em qualquer mudança de plano. Logo aceitar orientação elimina a avaliação ainda não aceita. O teste atual usa apenas `vi.fn()` para onAplicar e não reproduz a integração real.

Reprodução executável, falhando depois de aceitar a primeira proposta:
`docs/evidencias/2026-11-27-ia-universal-revisao/fila-integrada.test.jsx`.
Log: `docs/evidencias/2026-11-27-ia-universal-revisao/fila-integrada-falha.txt`.

## Trabalho delimitado

1. Acrescentar teste novo em `tests/unit/components/planejamento/AssistenciaPlanoFilaIntegrada.test.jsx` com wrapper `useState` e `onAplicar={setPlano}`, usando a reprodução. Demonstrar falha antes do código.
2. Ao aplicar um item, remover só esse item e preservar os demais que continuam válidos. Validar contexto da proposta e travas novamente; não aceitar fila antiga cegamente.
3. Distinguir atualização local decorrente do aceite conhecido de troca externa de plano/conta/contexto. Troca externa continua invalidando retorno/fila antiga; não remover a proteção global de obsolescência para fazer o teste passar.
4. Se aceitar objetivo alterar o contexto compartilhado das propostas restantes, invalidar somente as dependentes e explicar que precisam de nova geração. Não reenviar chamadas automaticamente.
5. Testar dois aceites sucessivos com estado real: orientação depois avaliação, ambos preservados no rascunho; nenhuma outra propriedade alterada. Testar edição manual/troca de conta/plano invalidando propostas antigas e falha parcial preservando as prévias válidas.
6. Atualizar relatório, TESTS_SPEC e TASKS com o estado real. Executar testes focados; suíte completa só quando o cenário antigo tiver autorização e adaptação mínima. Não declarar suíte aprovada com falha conhecida.

Não implemente funções extras. Retorne diff e evidências; nenhuma publicação ou nova chamada real ao Gemini.

### Atualização do chat — autorização aplicada

Usuário autorizou somente inserir o clique de confirmação no primeiro cenário de `AssistenciaPlano.test.jsx`. O chat aplicou esse clique e validou os quatro testes do arquivo, sem alterar qualquer outra verificação. A autorização está consumida; outros testes existentes continuam protegidos. Corrigir e validar a perda da fila no editor com estado real permanece pendente.
