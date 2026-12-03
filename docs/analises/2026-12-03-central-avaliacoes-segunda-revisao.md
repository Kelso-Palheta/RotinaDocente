# Central de Avaliações — segunda revisão independente, R1

03/12/2026. **Não aprovada para publicação.** Revisão do código local e das correções alegadas em `2026-12-03-central-avaliacoes-r1-conclusao.md`. Nenhuma alteração no código produtivo, teste existente, produção, dependências ou notas oficiais. Revisão complementar independente de segurança/persistência executada.

## Correções confirmadas e limites

C-R1 (data nula), C-R3 (IDs), C-R9 (vínculo revogado) passaram nas reproduções originais. C-R2 preserva edição durante save e bloqueia campos durante envio, mas ainda não resolve publicação/saída/contextos descritos abaixo. C-R4 tem declarações dos índices docentes; deploy não executado. C-R6 acrescentou controles de opções, ajuda, ordem, exclusividade, remoção de seções e cópia. C-R7 acrescentou hub e retorno interno após login; homologação autenticada segue pendente. Django é verificado pelo adaptador existente no servidor, mas os headers do cliente ainda não chegam a todos os endpoints. C-R10 corrigiu parte da atribuição de responsável; listagem não está integralmente coberta.

## Achados que impedem aceite

| ID | Prioridade | Evidência / cenário | Correção e aceite |
|---|---|---|---|
| C-R11 | P1 | `frontend/src/app/avaliacoes/[id]/page.js:16–46`: `formulario/turmas` anteriores não são limpos ou vinculados ao UID/contexto. Trocar professor A→B e receber403 mantém campos privados de A na tela de B; erro fica oculto porque formulário antigo existe. Reprodução nova confirma dois campos com título privado após troca. `AcompanhamentoAplicacao` também mantém dados/detalhe e não protege ações manuais tardias por conta/contexto. | Limpar/bloquear dados imediatamente na mudança de identidade/recurso; invalidar operações pendentes e conferir identidade antes/depois de token/HTTP. Resposta antiga não deve alimentar novo contexto. Provar leitura, save, publicação, paginação e detalhe de respostas. |
| C-R12 (C-R2 parcial) | P1 | `app/avaliacoes/[id]/page.js:69–104`: PublicarFormulario usa última revisão persistida do pai; edições locais ficam só no EditorFormulario. Editar título/perguntas e clicar Publicar publica snapshot antigo silenciosamente. Reprodução usa componentes reais e API simulando versão persistida; recebeu “Versão antiga”. `beforeunload` do editor não protege o Link interno de volta à Central; aluno continua sem proteção de saída de respostas não salvas. | Bloquear publicação até salvar ou salvar/confirmar exatamente o conteúdo pretendido antes de publicar. Nunca publicar versão diferente da apresentada sem consentimento explícito. Proteger navegação interna/saída com alterações não salvas, sem impedir saída deliberada. |
| C-R13 (Django parcial) | P2 | `CentralAvaliacoes.jsx:24–26,43–45` e `AcompanhamentoAplicacao.jsx:17–19,33–36` extraem só token e descartam `x-user-ai-auth-provider`. O servidor presume Firebase sem esse header, portanto Django falha na segunda página e no acompanhamento/respostas/encerrar/revogar. Duas reproduções novas confirmam header ausente. | Usar o conjunto de headers verificados da conta em todas as operações; testar percurso Django pela UI além do verificador isolado. Não fabricar Origin/autorização no cliente para mascarar falha. |
| C-R5 reaberto | P2 | `RespostasAlunoService.js:101–113` filtra revogados depois do limite da consulta, calcula cursor apenas sobre restantes. Com21 atribuições recentes revogadas e22ª ativa, devolve[]/cursor:null; atividade ativa fica inacessível. Reprodução nova RED. | Paginar sem perder itens após filtragem; consulta/índice por estado ou avanço limitado com cursor de itens realmente percorridos. Não fazer varredura ilimitada nem encerrar cursor por página filtrada vazia. Provar múltiplos vínculos, empates, revogações e ausência de duplicatas. |
| C-R10 parcial | P2 | `RespostasAlunoService.js:101,118`: consulta collectionGroup de destinatários e leitura das aplicações continuam fora do escopo de responsável; runtime inicia aluno com responsável nulo. Apenas leitura de cadastro/rascunho e parte dos fluxos individuais foram corrigidos. | Atribuir operações posteriores à autorização ao professor canônico correto, por vínculo/aplicação, com separação entre responsáveis. Provar runtime HTTP/cookie real simulado e instrumentação, sem injetar professor artificial para esconder omissão. Identificações anteriores à autorização podem ser neutras, explicitamente contabilizadas. |

## Testes e evidências desta revisão

- Central antes das novas reproduções: **15 arquivos aprovados,1 falhou,1 ignorado;32 testes aprovados,1 falhou,2 ignorados**. Falha única: reprodução antiga de paginação com store simulado sem cursor; contrato mudou legitimamente. A correção do contrato real precisa continuar coberta pelo store/HTTP; adaptar mock não resolve o novo defeito com revogados.
- `CentralFormulariosSegundaRevisao.test.jsx`: **4 RED**, reproduzindo perda do header Django em duas telas, dados privados após troca de conta e publicação de versão antiga. Não são falhas artificiais de timeout ou seletores.
- `central_formularios_revisao_r1_revogados_paginacao.test.js`: **1 RED**. Nenhum teste existente alterado. Os cinco novos RED guiam a próxima correção.
- Quatro testes antigos dirigidos do Portal: continuam com fixtures/contagens globais incompatíveis com nova API; precisam autorização específica. Logs em `docs/evidencias/2026-12-03-central-avaliacoes-r1-segunda-revisao/`.
- Baseline SHA-256 conferido independentemente: **9/9**, preservando apresentações, regras e package. `git diff --check` aprovado.
- Build/emulador/suíte completa da R1 foram relatados pelo autor; não repetidos nesta revisão após confirmação dos bloqueios. Não alegar execução independente ou suíte integral aprovada. Sem chamadas externas de IA ou acesso a produção.

## Próximo passo e autorização restrita pendente

Repasse: `docs/prompts/2026-12-03-antigravity-central-avaliacoes-correcao-r2.md`. Corrigir implementação e novas reproduções, depois executar validações. Nada publicado.

Cinco adaptações de testes existentes podem ser legítimas, mas ainda não autorizadas: `BoletimFalhaSecao.test.jsx`, `PortalJogosAtividadesCiclo.test.jsx`, `PortalHistoricoRedacoes.test.jsx`, `PortalRetencao.test.jsx` (somente fixtures/contagens por endpoint para a nova API independente) e `central_formularios_revisao_paginacao.test.js` (somente store simulado com cursor real). Preservar todas as verificações de domínio, notas, retenção, erros e quantidade/identidade de formulários. Corrigir bugs novos independentemente dessa autorização.

Autoavaliação opcional0–10 e valor pedagógico preservados. Sem nota oficial/lançamento no Diário. Homologação autenticada e índices permanecem pendentes, assim como apresentações e adaptação multijogo, que são escopos separados.
