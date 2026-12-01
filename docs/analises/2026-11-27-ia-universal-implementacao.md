# Assistência universal de IA — primeira etapa local

Data: 27/11/2026. Implementação iniciada após “vamos implementar”. Esta entrega cobre base e piloto de uma aula regular, não a expansão universal de todos os módulos.

## Implementado

- Configuração ativa BYOK em `sessionStorage`, por conta e namespace Firebase/Django. Helper síncrono e hook compartilham o principal explicitamente confirmado pelo contexto de autenticação. Presença de SDK Firebase não substitui identidade Django confirmada.
- Conta anônima, identidade divergente ou sessão indisponível não recebe chave. Troca de principal/logout remove a chave anterior; não há nova gravação de segredo no Firestore/localStorage. Chave antiga global/remota não é migrada automaticamente: reconectar explicitamente.
- Modal apaga draft e visibilidade ao trocar conta. Respostas e timers antigos são invalidados por geração monotônica, inclusive fechar/reabrir e desmontar.
- Domínio fechado de assistência para objetivo, orientação de uma etapa por ID e avaliação. Projeção mínima exclui roster, turmas, apoios individuais e objeto integral do plano. Tipos, limites e campos extras são validados.
- Serviço de assistência sem persistência, com identidade docente, revisão explícita do recorte e schema pequeno. Transporte Gemini reutiliza a política limitada do Studio; uma chamada, modelo explícito, chave no header e nenhum fallback/retry.
- Painel no plano regular de conteúdo de **uma aula**. Recorte visível, sugestão comparável, aceite individual, descarte e salvamento separado. Mudanças de plano/campo/conta invalidam retornos antigos; vínculo anual é preservado. Nenhuma nota, frequência, avaliação oficial ou jogo é publicado pela assistência.
- Endpoint `POST /api/assistencia-ia`, autenticado e com origem própria. **Gate de produção fechado**: responde 503 ao docente, sem encaminhar pedido ao Gemini. Não existe env/body/query para contornar o gate. As prévias foram testadas com dependências simuladas; a interface não fabrica conteúdo quando a integração está bloqueada.

## Revisão e validação

24 testes novos foram aprovados em seis arquivos. Revisão independente encontrou draft de chave atravessando contas, escolha ambígua de principal e resposta/timer após reabrir modal; correções foram testadas. Revisão final desse delta não encontrou novo P1/P2. Isso não certifica todos os fluxos legados.

A execução anterior à adaptação autorizada terminou com **2377 aprovados, 11 ignorados e 1 falha**. A falha é o cenário existente em `tests/integration/redacao_extracao_imagem.test.js` que exige recuperar a chave global de localStorage. Esse comportamento conflita com o isolamento aprovado. Pedido de autorização foi enviado para adaptar somente a configuração de sessão/conta desse cenário, mantendo as verificações de transcrição, provedor, chave, modelo e media type. O usuário autorizou a adaptação em 27/11/2026: somente o cenário de sessão/conta foi alterado; as cinco verificações originais e todo o conteúdo fora do cenário foram preservados. Os 16 testes do arquivo passaram. A suíte completa após adaptação terminou com **2378 aprovados, 11 ignorados e zero falhas**. Não reintroduzir leitura global para mascarar a falha.

Lint final: zero erros e 29 avisos preexistentes de interfaces/recursos. Build final aprovado. Evidências em `docs/evidencias/2026-11-27-ia-universal/`. Os hashes de todos os testes existentes no início da auditoria foram preservados; apenas testes novos foram adicionados. Mantida decisão de trabalho local: nenhum commit, push ou deploy nesta etapa.

## Limites e pendências

| Item | Estado |
|---|---|
| IA-01 isolamento ativo | Implementado localmente; limpeza de segredos remotos/globais históricos continua separada, sem apagar dados silenciosamente |
| IA-02 transporte estrito | Implementado para nova assistência; gateway legado e seus consumidores ainda não migrados |
| IA-03 termos/dados/público escolar | Não resolvido; chamada real bloqueada. Consentimento em checkbox não abre o gate |
| IA-04 autorização legada | Nova rota autentica; rotas IA antigas ainda exigem revisão/migração individual |
| Teste legado de chave global | Adaptação específica autorizada e realizada; arquivo com 16 testes aprovados; suíte completa com 2378 aprovados/11 ignorados/zero falhas |
| Segurança do navegador | sessionStorage não é criptografia nem proteção contra XSS; persistência por sessão reduz retenção e isolamento acidental, não elimina risco de código no mesmo origin |
| Catálogo/modelos | Reutilizado catálogo atual do Studio; homologação futura e disponibilidade real permanecem pendentes; nenhuma chamada real nesta entrega |
| Registro universal/cobertura total | Futuro; piloto limita-se a três destinos e plano de uma aula, sem afirmar cobertura de todos os formulários |
| Completar formulário/autonomia/BNCC | Próximas fases; não entregues por este piloto |
| Storage e imagens adaptadas | Mantidos locais/adiados; sem ativação ou nova cobrança |
| Autenticação forte de aluno/RBAC | Pendências anteriores preservadas |

## Arquivos e compatibilidade

Camadas novas: `dominio/assistencia-ia`, `aplicacao/assistencia-ia`, `infraestrutura/assistencia-ia`, `components/assistencia-ia` e rota API. Configuração ativa usa `AIConfigContaRepository` e `sessaoClienteIA`. O repositório global antigo permanece exclusivamente para compatibilidade histórica/testes existentes; não é mais importado pelo serviço/hook/helper ativos.

Não foram instaladas dependências, criadas coleções, executadas migrações ou realizadas chamadas reais ao provedor. Alterações anteriores do worktree preservadas. Tudo local: sem commit, push ou deploy, conforme decisão vigente.

### Encerramento da adaptação autorizada

Autorização explícita recebida: “sim, autorizado”. Conferência automática confirma conteúdo idêntico fora do cenário e preservação das cinco verificações. Não houve alteração da implementação para recuperar chave global. Evidências em `docs/evidencias/2026-11-27-ia-universal/escopo-teste-autorizado.json` e `suite-completa-apos-autorizacao.txt`. Novas chamadas Gemini continuam bloqueadas pelo gate IA-03; fases e pendências anteriores permanecem abertas.
