# IA-03 B3.3b3b — Terceira revisão independente

29/11/2026. **Aprovado tecnicamente, localmente.** As reproduções independentes de troca de provedor e destino desconhecido passam intactas. Nenhum código produtivo ou teste foi alterado nesta revisão; somente documentação/evidências. Sem commit/push/deploy/gate.

## Correção conferida

O hook exige provedor conhecido na preparação e nas validações da revisão. Antes do fetch, exige presença e igualdade entre destino capturado, provedor local atual e provedor efetivo dos headers. Não há ramo permissivo para origem nula. Bloqueios preservam histórico/login e permitem nova revisão após configurar destino válido. Pergunta original só é persistida após validar headers e destino; transporte utiliza exclusivamente o snapshot textual confirmado.

Comparação independente integral dos quatro arquivos com o baseline da correção comprovou exatamente a substituição autorizada do getter vazio por `{ 'x-user-ai-provider': 'gemini' }`, sem qualquer outra diferença nesses arquivos. Reproduções anteriores, domínio, rota, prompts e demais arquivos protegidos permanecem iguais ao baseline recebido. Não foram encontrados novos bloqueios no escopo revisado.

## Verificação executada

Evidências próprias: `docs/evidencias/2026-11-29-ia03-b3-3b3b-terceira-revisao/`.

| Verificação | Resultado |
| --- | --- |
| Suíte completa, `--maxWorkers=2 --passWithNoTests` | 579 arquivos aprovados, 5 ignorados; **2703 testes aprovados, 11 ignorados, zero falhas**, 182,38 s; exit 0 (`suite-completa.log`) |
| Focados, repetição com `--maxWorkers=2` | 22 arquivos, **144/144** aprovados; exit 0 (`focados-dois-workers.log`) |
| Build | 50/50 páginas, exit 0 (`build.log`) |
| ESLint dos cinco arquivos produtivos do lote | Sem erros/avisos, exit 0 (`lint.log`) |
| Hashes protegidos | 32/32 OK (`hashes.log`) |
| Oito testes autorizados, comparação AST | 228/228 cadeias expect idênticas, sem normalização (`verificacao-ast.txt`) |
| Quatro getters, comparação integral com baseline | Somente substituição autorizada em cada arquivo (`quatro-getters.log`) |
| `git diff --check` | Limpo |

A primeira execução focada sem limitar workers, concorrente com build/suíte completa, registrou um timeout de 5000 ms no teste da prévia com 50 mensagens (143 aprovados, 1 timeout; `focados.log`). Repetição com dois workers passou sem alterar testes, configuração ou timeout; o mesmo teste passou na suíte completa. Evidência inicial preservada; não se afirma que o teste esteja imune à variação de carga. Logs também contêm avisos do jsdom sobre APIs canvas/áudio não implementadas; não substituem validação de mídia em aparelho.

## Limite da aprovação e próximos passos

B3.3b3b conclui a conferência da cópia externa integral dos agentes e a declaração de correspondência validada no servidor. Digest não comprova revisão humana, anonimato ou autorização contratual; namespace de storage não é criptografia. Validação usou dados sintéticos e transporte simulado, sem chamadas reais a IA.

Próxima etapa: **B3.3b4**, inventariar e fechar revisão/minimização no gateway `/api/maritaca` e correção de atividades. Permanecem recuperação explícita do legado, B3.3b5 (apresentações/voz), minimização visual e decisão contratual C. Gate `/api/assistencia-ia` permanece `habilitado:false`; nenhuma publicação.
