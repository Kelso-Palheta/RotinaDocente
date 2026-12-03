# Central de Avaliações — revisão independente da Fase 1

03/12/2026. **Não aprovada para publicação.** A implementação local avança o domínio e as transações, mas não conclui o contrato funcional. Preservados código de apresentações, testes anteriores, dados e configuração de produção. Nenhuma chamada real de IA.

## Achados

| ID | Prioridade | Evidência e impacto | Aceite da correção |
|---|---|---|---|
| C-R1 | P1 | `frontend/src/dominio/formularios/estados.js:57`: `Number(null)` é zero, portanto `enviadoEmMs:null` de um destinatário recém-publicado é classificado como enviado. Vai para Realizadas antes de responder; também mascara encerramento sem envio. | Publicar→listar→Portal deve mostrar Pendente; rascunho continua pendente; somente recibo/data válidos mostram Realizada; encerrado sem resposta mostra Encerrada. |
| C-R2 | P1 | `components/formularios/EditorFormulario.jsx:61–64`: resposta do salvamento substitui o estado inteiro, embora campos continuem editáveis. Teste independente confirma perda do título digitado durante requisição lenta. `FormularioAluno.jsx:108` também combina recibo com respostas capturadas no início do envio enquanto renderer permanece editável. | Preservar edição posterior ou bloquear edição durante a operação, com estado explícito. Nunca apresentar conteúdo diferente do efetivamente confirmado como enviado/salvo. Proteger saída com edição não salva. |
| C-R3 | P1 | `EditorFormulario.jsx:26,76–89`: contador reinicia em1 a cada montagem. Reabrir formulário com `sec_n2/perg_s2` e adicionar seção gera os mesmos IDs e impede salvar com422. Reproduzido com validação real de domínio. | IDs únicos perante todo o formulário existente, após reabertura/cópia/remoção; IDs anteriores preservados. |
| C-R4 | P1 | `infraestrutura/formularios/FirestoreStore.js:47–77`: consultas docentes combinam `ownerUid`, ordenação por data e filtros opcionais; `frontend/firestore.indexes.json` só acrescenta índice de destinatários. Faltam declarações dos índices compostos docentes. | Declarar todos os índices exigidos pelas consultas expostas, sem aplicar em produção. Não considerar emulador prova de suficiência de índices de produção. |
| C-R5 | P2 | `RespostasAlunoService.js:98–110` limita a consulta antes de aplicar cursor em memória; `FirestoreStore.js:119–139` não recebe cursor. Em30 atribuições, segunda página devolve1 em vez de10 e encerra paginação. Central e Portal também ignoram `proximoCursor`, tornando invisíveis itens após primeira página. | Paginação real estável na consulta, inclusive revogações/múltiplos vínculos e empates; UI permite alcançar todos os itens sem varredura ilimitada. |
| C-R6 | P1 | `EditorFormulario.jsx:265–332`: não há edição de opções, inclusão/remoção de opções, exclusividade, ajuda, ordenação de perguntas/seções ou remoção de seção. Nova seleção fica presa a “Opção1/Opção2”. A cópia reutilizável de formulário existente também não é oferecida. | Concluir os controles do construtor aprovados em CF-11, sem exigir JSON manual e sem mudar IDs por posição; prévia igual ao aluno. |
| C-R7 | P2 | `FormularioAluno.jsx:25–27` manda ao login com `next`, mas `app/aluno/page.js:115,146` sempre manda a `/aluno/notas` e ignora retorno. Não há entrada para `/avaliacoes` no hub existente. | Link direto→login→seleção de vínculo→formulário atribuído; retorno interno validado e acesso revalidado; entrada docente encontrável no hub. |
| C-R8 | P2 | Quatro testes antigos do Portal falham com a consulta adicional. Execução independente confirma três expectativas globais de fetch incompatíveis e um mock sequencial esgotado (`undefined.then`). Isso não prova indisponibilidade da rede real, mas impede alegar suíte aprovada. | Adaptar somente fixtures/contagens por endpoint mediante autorização específica do usuário; preservar verificações de retenção, notas, erros e jogos. Não remover a integração para satisfazer mocks. |


| C-R9 | P1 | `RespostasAlunoService.js:59` e `:87–95` não verificam `vinculo.revogado`. Com vínculo revogado, matrícula ainda cadastrada e destinatário ativo, o acesso continua autorizado. O boletim existente já nega esse flag. Reprodução independente confirma autorização indevida. | Negar lista/leitura/rascunho/envio/replay com vínculo revogado; provar matriz de revogação de vínculo, matrícula e destinatário separadamente, usando campos reais. |
| C-R10 | P2 | `runtimeServidor.js:33–35` deriva consumo de ator aluno sem professor; serviços não fixam responsável após autorização canônica. CF-13 injeta professor manualmente, portanto não valida runtime real. | Medir consumo pelo runtime HTTP com cookie verificado; ator opaco preservado e responsável correto depois de autorizar aplicação, isolado entre vínculos e requisições concorrentes. |

Limitação adicional: páginas e autenticação da Central recusam contas Django, enquanto o projeto possui adaptador verificado existente. Documentar/conciliar compatibilidade exigida pelo plano e reutilizar o adaptador quando aplicável; não criar bypass ou presumir identidade apenas decodificando token.

## Verificações realizadas nesta revisão

- Novos testes da entrega: **10 arquivos,21 testes aprovados;1 arquivo/2 testes de emulador ignorados** na execução sem emulador. Comando: `cd frontend && npm test -- central_formularios CentralFormularios --maxWorkers=2` (antes de adicionar reproduções desta revisão).
- Novas reproduções independentes, sem modificar testes antigos: `CentralFormulariosRevisaoFase1.test.jsx`:2 falhas confirmam perda de edição/IDs duplicados;1 teste de atualização de revisão pelo componente pai passa. Não há evidência de bloqueio permanente do botão salvar nesse cenário.
- `central_formularios_revisao_paginacao.test.js`:1 falha confirma segunda página incompleta.
- Quatro testes antigos dirigidos do Portal:4 falhas confirmadas,2 testes adicionais passam. Junto às três reproduções do editor:6 falhas/5 aprovados. Logs em `docs/evidencias/2026-12-03-central-avaliacoes-fase1-revisao/`.
- `central_formularios_revisao_estado.test.js`:2 falhas reproduzem estados incorretos de destinatário com data nula. `central_formularios_revisao_revogacao.test.js`:1 falha reproduz vínculo revogado aceito. Assim, as reproduções novas totalizam6 falhas e1 aprovação; são RED de defeitos, não aceites aprovados.
- `git diff --check`: aprovado. Não repetidos build/suíte completa depois de já confirmar bloqueios; resultados de build/emulador/suíte do autor permanecem evidência da entrega, não execução independente desta revisão.

## Pendências e encaminhamento

Conservar autoavaliação0–10 como instrumento opcional e reflexão qualitativa. Não introduzir nota oficial ou lançamento no Diário. Corrigir achados, ampliar testes e comprovar percurso real UI→HTTP→serviços→Firestore local, não apenas mocks separados. Conferir cancelamento/troca de conta/contexto em todas as operações assíncronas, consumo por responsável e segurança com a revisão complementar. Não marcar CF-01..CF-15 completos somente com21 testes.

Repasse corretivo: `docs/prompts/2026-12-03-antigravity-central-avaliacoes-correcao-r1.md`. Nenhum código produtivo corrigido nesta revisão, nenhum commit/push/deploy da entrega reprovada. Testes novos RED permanecem locais para guiar correção. Homologação autenticada, índices e pendências de apresentações continuam separadas.
