# Antigravity — B3.1: quatro consumidores pedagógicos de OCR

Leia integralmente `specs/IA_CONSUMIDORES_B3_SPEC.md` e execute `docs/plans/2026-11-28-ia03-consumidores-b3-1.md`, respeitando AGENTS.

B2.2 validado localmente: 2520 testes aprovados, 11 ignorados, zero falhas. Autorizações anteriores de testes NÃO abrangem este lote.

Migrar somente uploads destes componentes para preparação/revisão visual B2.2 antes do OCR:
- `frontend/src/components/calendario/ImportPlanejamentoModal.jsx`
- `frontend/src/components/atividades/AtividadeForm.jsx`
- `frontend/src/components/aula-gamificada/GeradorIAQuestoes.jsx`
- `frontend/src/components/planejamento/ImportarPlanoAnual.jsx`

Reutilizar painel/exportação/edição segura/orquestrador existentes. Selecionar/editar/cancelar não chama OCR/IA nem resolve credenciais. PDF digital curto continua local; bitmap revisado usa modo de documento. Falha de tarja não permite imagem anterior. Após OCR, somente preencher campo revisável; não gerar/salvar/publicar automaticamente.

Proteger conta/contexto/arquivo/operação e, em atividades, ID de material: material removido não reaparece com resposta antiga. Fechar/reabrir modal ou trocar turma/ano/atividade descarta resultado obsoleto. Preservar plano anual, banco, notas e salvamento explícito. Sem persistência adicional de bitmaps/base64.

TDD com testes novos e regressões. Não modificar testes existentes: mapear conflitos exatos para autorização posterior. Não enfraquecer implementação ou asserções para passar. Preservar Estúdio que usa `headers:{}` e não faz visão.

NÃO executar B3.2 (listas de alunos/notas), B3.3 (exigência global/RN-73) ou C. Não tarjar nomes necessários à associação e tentar reconstruí-los com IA; registrar necessidade de importação local determinística. Não ativar revisão global em `/api/extrair` ou `/api/corrigir`, gate, billing/Storage; sem dependências, migrações, segredos, chamadas reais de IA, commit/push/deploy ou mensagens externas.

Atualizar documentação/pendências e entregar `docs/analises/2026-11-28-ia03-b3-1-conclusao.md` com evidências e alcance residual. Retornar ao chat para revisão independente.
