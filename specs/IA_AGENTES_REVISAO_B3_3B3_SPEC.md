# IA-03 B3.3b3 — Conversas dos agentes: isolamento antes da revisão externa

29/11/2026. Baseline B3.3b2 aprovado independentemente: 2655 testes aprovados, 11 ignorados, zero falhas. Estado atual: **B3.3b3a aprovado localmente na segunda revisão independente**, após correção da guarda de cópia; 2679 testes aprovados, 11 ignorados, zero falhas. Relatório: `docs/analises/2026-11-29-ia03-b3-3b3a-segunda-revisao.md`. B3.3b3b e recuperação legada explícita pendentes. Sem gate/publicação.

## Evidência e divisão

`hooks/agentes/useAgentChat.js` usa `agente_history_{agentId}` e `agente_history_backup_{agentId}` sem conta. O hook protege troca de agente/desmontagem, mas não captura conta de origem para ler/gravar histórico, limpar, enviar ou receber resposta. `obterHeadersAutenticadosIA` autentica a chamada, porém isso não determina a propriedade do histórico carregado antes. Conversa global pode reaparecer em outra conta no mesmo perfil de navegador. Inspeção estática não é prova de incidente.

A cópia externa não deve ser montada sobre histórico de proprietário indeterminado. Separar:

- **B3.3b3a (executável agora):** isolar histórico/backup e operações por conta e agente, preservando dados legados sem atribuição automática.
- **B3.3b3b (posterior):** conferir cópia editável de todas as mensagens realmente enviadas, inclusive respostas anteriores do assistente e pergunta atual; exigir declaração em `/api/agentes`. Não implementar esse contrato/painel no lote a.

## B3.3b3a — Chaves e propriedade

1. Usar identidade canônica `firebase:<uid>` ou `django:<id>` da sessão atual; UID textual igual em provedores distintos não compartilha chave. Não confiar em token/key/agentId como proprietário. Nunca registrar tokens ou chaves de IA em nome/conteúdo de storage.
2. Chave nova explícita: `agente_history_v2:${encodeURIComponent(contaCanonica)}:${agentId}`; backup de corrupção `agente_history_backup_v2:${encodeURIComponent(contaCanonica)}:${agentId}`. Centralizar construção em domínio puro novo (`dominio/agentes/HistoricoConta.js`, sugerido), sem dependência de browser/banco. Validar os dois agentId existentes e identidade com namespace; sem chave global como fallback.
3. Sem sessão canônica válida: não ler conteúdo de histórico, não gravar/apagar, não enviar IA. Conversa deve ficar vazia/bloqueada ou apresentar orientação de login; mensagens de outra conta não devem aparecer. Não criar namespace `null`, vazio ou convidado para compartilhar dados.
4. Históricos/backups antigos globais ficam **intactos**: não ler seu conteúdo como conversa ativa, não mesclar, apagar ou migrar automaticamente para a conta conectada. Também não enviar esse conteúdo ao provedor. Não presumir que o último login seja o proprietário. Recuperação/importação explícita desses dados exige etapa futura própria; registrar que dados antigos foram preservados, mas ainda não atribuídos a contas. Não introduzir tela de recuperação que exponha todo o conteúdo a qualquer sessão nesta etapa.
5. Corrupção/falta de quota/storage indisponível no namespace novo mantém comportamento atual: validar histórico, backup antes de limpar inválido, preservar conteúdo original quando backup falha, aviso acessível, continuar só em memória se necessário. Backup é sempre do mesmo proprietário/agente; não sobrescrever backup de outra conta. Limpar histórico afeta somente chave ativa da conta/agente; backups e chaves legadas não são apagados implicitamente.
6. Logout/troca de conta não apagam conversas de outras contas; deixam de exibi-las. Ao voltar à conta original, seu histórico pode ser carregado sem mistura. Não prometer criptografia ou defesa contra código malicioso no mesmo origin: namespace separa contas na aplicação, não torna localStorage um cofre.

## Origem e concorrência do hook

Capturar origem imutável de conta/agentId/chave/versionamento da conversa/operação. Revalidar ANTES de leitura/gravação/removeItem, de invocar resolvedor de headers/rede, após cada await (headers/fetch/json) e antes de aplicar/persistir resposta. `contaEsperada` deve ser a origem, não a conta encontrada depois de aguardar. Nova conta não adota rascunho antigo, pergunta pendente ou retry de outro proprietário.

Troca de conta deve disparar nova leitura/renderização pelo contexto de autenticação existente; inspecionar `useOptionalAuth`/`useAuth` e registrar integração. Não alterar a autenticação global/SDK/registro de sessão por conveniência. Além da reatividade normal, guarda de operações deve funcionar quando getter da sessão muda sem rerender. Antes de send/retry/clear de instância obsoleta, não ler/gravar/apagar/enviar nem migrar dados; invalidar operação e orientar recarregar contexto.

Abortar requisição em troca de conta/agente, clear e unmount; descartar respostas/erros/finally obsoletos sem recriar chave apagada ou liberar operação mais nova. Trava síncrona evita dois envios antes de React renderizar. Manter StrictMode, retry da mesma pergunta sem duplicação e ausência de limpeza implícita após erro. Cancelamento não equivale a sucesso e não dispara chamada automática em login/troca de agente/recuperação.

ChatWindow continua mostrando/copíando/exportando somente a conversa ativa da conta/agente exibidos. Verificar sincronização da tela na troca de conta; não entregar ações com mensagens da instância antiga depois que contexto troca. Preservar copiar/exportar, limpar com confirmação, chips, responsividade e avisos; não redesenhar módulo. Se houver trabalho assíncrono dessas ações ligado ao histórico, aplicar mesma guarda de origem no mínimo necessário e registrar delta.

## Limites e preservação

Preservar `ConversaAgente.js`: mensagens locais `user|assistant`, recuperação normalizada, até 50 mensagens na API, 32000 caracteres/mensagem, 256 KiB de corpo atual e prompts exclusivamente no servidor RN-14. Não alterar `/api/agentes`, seus prompts, fornecedor/modelo/parametrização ou acrescentar declaração externa neste lote. O envio ainda não terá revisão explícita da cópia: essa pendência é B3.3b3b e deve continuar clara.

Não criar nova persistência remota, metadados de aluno, migração de banco, telemetria ou upload de backups. Esquema do conteúdo das mensagens locais continua existente; só a chave/propriedade muda. Erros/logs sem texto de conversa, chave BYOK, tokens ou histórico bruto. Nunca usar IA externa para detectar/remover identificação do histórico.

## Autorização específica recebida — 29/11/2026

Somente fixtures de sessão e referências às chaves de histórico/backup nos quatro arquivos:

- `tests/unit/components/agentes/AgentesHistoricoRevisao.test.jsx`.
- `tests/unit/components/agentes/AgentesHistoricoRobustez.test.jsx`.
- `tests/unit/components/agentes/AgentesHistoricoRevisaoIndependente.test.jsx`.
- `tests/unit/components/agentes/AgentesHistoricoDesmontagemRetry.test.jsx`.

Todas as verificações de conteúdo, recuperação, retry e descarte de resposta preservadas. Permitido substituir os literais/constantes de chave global pela chave nova da conta sintética na preparação e nas verificações correspondentes; não transformar asserts em comparações permissivas, mudar quantidades/expectativas de conteúdo, remover casos ou alterar timeout/skip. Capturar baseline e comparar AST normalizando virtualmente somente essas substituições de chave autorizadas; zero outras diferenças. Novos testes devem provar explicitamente que chaves globais antigas ficam intactas/inativas, não apenas reescrever fixtures antigas para omitir o legado.

`AgentesHistoricoAviso`, `AgentesResponsividade` e `AgentesReutilizacao` mockam o hook: preservar esses testes e contratos de UI. Qualquer conflito adicional exige autorização própria e relatório exato; não afrouxar propriedade no código para fazer fixture sem sessão passar.

## Aceite e continuidade

TDD novo para chaves/propriedade, contas com IDs iguais e namespaces diferentes, troca de conta em qualquer await e sem rerender, limpeza/backup/quota/corrupção/StrictMode/retry/desmontagem, fonte legada intocada/inativa e resposta tardia sem regravação. Inspecionar storage/rede real da fronteira no teste, sem mockar o hook inteiro como comprovação de isolamento.

Validar novos testes, quatro adaptações estritas, testes UI de copiar/exportar e rotas de agentes intactas, demais B2/B3, lint/build/suíte completa após última edição. Somente identidade/conversas sintéticas e fornecedor simulado. Sem depender de chave real, dado real ou serviço externo.

B3.3b3a não encerra revisão de conteúdo. B3.3b3b, gateway/correção de atividades, apresentações/voz, minimização visual, C/termos, recuperação legada explícita e limpeza futura continuam pendentes. Gate fechado; sem commit/push/deploy.
