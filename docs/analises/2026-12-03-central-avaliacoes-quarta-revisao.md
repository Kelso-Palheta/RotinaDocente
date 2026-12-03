# Central de Avaliações — quarta revisão independente (R3)

03/12/2026. **R3 ainda não aprovada para publicação.** Escopo: C-R13, C-R11, C-R14 e C-R5, preservando demais lotes. Nenhuma fonte produtiva, teste anterior, dependência, nota ou dado de produção alterado nesta revisão.

## Correções confirmadas

Os quatro cenários da terceira revisão passaram: wrapper real de acompanhamento fornece provider Django, acompanhamento limpa dados ao trocar conta, revogar→refresh→ler resposta funciona e merge alcança atividade antes perdida entre professores. Sequências de contexto/carregamento/mutação estão separadas no acompanhamento. Novos aceites do autor também passaram no conjunto dirigido. Baselines9/9 e5/5 conferidos independentemente; diffcheck aprovado.

## Achados remanescentes

| ID | Prioridade | Evidência / cenário | Aceite |
|---|---|---|---|
| C-R11 reaberto | P1 | `frontend/src/app/avaliacoes/[id]/page.js:92–95` confere contexto depois de fetch, mas não depois de await res.json(). Salvar comoA, deixar corpoJSON pendente, trocar paraB e receber403, depois terminarJSON deA restaura formulário privado deA na tela deB. Teste novo reproduz dois campos privados reaparecendo. A correção do acompanhamento não cobre essa página. | Conferir identidade/recurso e montagem depois de TODA etapa assíncrona antes de setState/retorno; invalidar também corpoJSON tardio em salvar/publicar. Não confiar só em key do filho, porque o pai recebe e repassa dados antigos. Cobrir página real e respostas JSON pendentes. |
| C-R5 integração Portal | P2 | `frontend/src/app/aluno/notas/page.js:415` só mostra seção com itens/erro, ignorando cursorFormularios. Serviço limita10 rodadas; página de somente revogados pode legitimamente vir vazia com proximoCursor. Sem outras atividades, “Carregar mais formulários” fica escondido e aluno não alcança atividade depois do orçamento. Reprodução nova com resposta vazia+cursor confirma ausência do botão. | Renderizar continuação quando cursor existe mesmo sem itens, permitir avançar páginas vazias sem laço automático ilimitado; manter erro/retry e notas/jogos intactos. Provar serviço limitado→API→Portal até item ativo posterior. |

## Verificações

- Dirigidos Central antes de novas reproduções: **22 arquivos aprovados,1 falhou,1 ignorado;46 testes aprovados,1 falhou,2 ignorados**. Falha conhecida do store simulado antigo sem cursor em `central_formularios_revisao_paginacao.test.js`; adaptar permanece dependente de autorização específica.
- Novo `tests/unit/components/CentralFormulariosQuartaRevisao.test.jsx`: **2 RED** comprovam JSON tardio cruzando conta e continuação escondida. Nenhum teste anterior alterado.
- Evidências `docs/evidencias/2026-12-03-central-avaliacoes-quarta-revisao/dirigidos.log` e `reproducoes.log`. SHA-2569/9 e5/5; `git diff --check` aprovado.
- Build/lint/emulador da R3 são resultados do autor, não repetidos nesta revisão após bloqueios confirmados. Suíte global ainda possui fixtures antigas de Portal/paginação e falhas do lote multijogo separado. Não declarar suíte inteira aprovada.

## Encaminhamento

Repasse `docs/prompts/2026-12-03-antigravity-central-avaliacoes-correcao-r4.md`. Corrigir os dois achados e retornar para próxima revisão. Sem publicação/commit/push. Índices e homologação autenticada seguem pendentes. Autoavaliação0–10 e reflexão preservadas, sem nota oficial/lançamento no Diário. Multijogo e apresentações continuam em escopos próprios.
