# Conclusão Local — Central de Avaliações, Correção R3 (03/12/2026)

## 1. Correções Implementadas (`C-R13`, `C-R11`, `C-R14`, `C-R5`, sem commit/push/deploy)
- **C-R13 (`frontend/src/app/avaliacoes/aplicacoes/[id]/page.js`):**
  - Wrapper real agora passa `key={`${uid}::${id}`}`, `contaUid={uid}` e `obterHeaders` (além de `obterToken`), preservando `x-user-ai-auth-provider: 'django'` em leitura, abertura de resposta, encerramento e revogação.
- **C-R11 (`AcompanhamentoAplicacao.jsx` e `CentralAvaliacoes.jsx`):**
  - Troca de `contaUid`, `aplicacaoId` ou `resolverHeaders` limpa `dados`, `detalhe`, `erro` e `ocupado` imediatamente durante o render antes de qualquer requisição de rede.
  - `contextoSeqRef` e `vivoRef` descartam operações antigas inclusive após `await resolverHeaders()`, `await fetch()`, `await res.json()` e desmontagem.
- **C-R14 (`AcompanhamentoAplicacao.jsx`):**
  - Separação entre `contextoSeqRef` (identidade/recurso), `carregarSeqRef` (`carregar()` / `useEffect`) e `mutacaoSeqRef` (`encerrar`, `revogar`, `abrirResposta`). O `carregar()` pós-mutação não invalida o `finally` da mutação, permitindo `revogar/encerrar → Ver resposta` sem recarregar a página.
- **C-R5 (`frontend/src/aplicacao/formularios/RespostasAlunoService.js`):**
  - Merge paginado por professor com fronteira segura (`cutoff`) e cursor v2 por vínculo (`{ v: 2, f }`), evitando saltar atividades ativas de um vínculo após 21+ destinatários revogados de outro vínculo (`central_formularios_terceira_revisao_paginacao`) e mantendo paginação exata sem perda de fronteira (`central_formularios_correcao_r1` `20 + 10` itens).

## 2. Verificações Executadas
- **Testes dirigidos Central R1 + R2 + R3 (`8/8` arquivos, `18/18` testes GREEN):**
  - `CentralFormulariosTerceiraRevisao.test.jsx` (`3/3`)
  - `central_formularios_terceira_revisao_paginacao.test.js` (`1/1`)
  - `CentralFormulariosR3AceitesUI.test.jsx` (`2/2`)
  - `CentralFormulariosSegundaRevisao.test.jsx` (`4/4`)
  - `central_formularios_revisao_r1_revogados_paginacao.test.js` (`1/1`)
  - `central_formularios_r2_aceites.test.js` (`1/1`)
  - `CentralFormulariosR2AceitesUI.test.jsx` (`2/2`)
  - `central_formularios_correcao_r1.test.js` (`4/4`)
- **Emulador Firestore (`demo-rotina-central-r3`):** `central_formularios_emulador.test.js` (`2/2` GREEN).
- **Build, Lint, Diff e Hashes:** `npm run build` (`EXIT=0`), `npm run lint` (`0` erros, `27` warnings pré-existentes), `git diff --check` limpo e baseline hashes `9/9` e `5/5 OK`.
- **Pendências preservadas (sem autorização para editar fixtures):** os 4 testes antigos do Portal (`C-R8`) e `central_formularios_revisao_paginacao.test.js`, além das fixtures antigas de 2–3 alternativas da Aula Gamificada (`M-R6`).
