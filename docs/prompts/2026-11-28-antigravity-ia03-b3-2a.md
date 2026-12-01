# Antigravity — B3.2a: importar lista de alunos localmente

Leia integralmente `specs/IA_IMPORTACAO_IDENTIFICAVEL_B3_2_SPEC.md` e execute `docs/plans/2026-11-28-ia03-alunos-locais-b3-2a.md`. Respeite AGENTS. B3.1 validado: 2540 aprovados, 11 ignorados, zero falhas. Autorizações anteriores de testes não abrangem este lote.

Migrar somente `frontend/src/components/diario/ImportModal.jsx` para leitura local e revisão explícita. Preservar importador XLSX/XLS/CSV, datas, normalização/deduplicação, callback e salvamento atuais. PDF digital por página; imagem/PDF escaneado via Tesseract local já instalado, com limites e encerramento/cancelamento. Não usar IA externa nem como fallback; não enviar nomes/documentos para anonimização. Deixar `importIA.js` legado intocado, porém sem uso neste consumidor.

Auditar o helper PDF local antes de reutilizar: limiar global de 50 caracteres e falta de cleanup não atendem PDF misto. Não alterar consumidores existentes silenciosamente. Revisão de candidatos/texto precisa permitir remover cabeçalhos/erros, não inferir nomes/identidades ou nascimento. Confirmar antes de adicionar alunos; edição/contexto invalida confirmação. Origem conta/turma/arquivo imutável e validação entre páginas, inclusive sem rerender; resposta antiga não aplica dados nem libera outra operação.

TDD com testes novos. Demonstrar OCR real local com nomes fictícios impressos e captura das fronteiras de rede; documentar downloads estáticos necessários sem conteúdo/PII em URLs, corpos ou logs. Sem chave de IA, nova dependência ou persistência adicional de arquivos/listas brutas. Se ferramenta/OCR falhar, registrar limitação e oferecer colagem/planilha, sem acionar provedor.

Não editar testes existentes: listar conflitos exatos para autorização posterior. Não alterar notas/associação/logins/banco. Não executar B3.2b (notas), B3.3 (rotas globais/RN-73) ou C; gate fechado. Sem segredos, dados reais, IA real, billing/Storage, commit/push/deploy ou mensagens externas.

Atualizar documentação e entregar `docs/analises/2026-11-28-ia03-b3-2a-conclusao.md` com evidências/limitações e riscos residuais (notas e helper legado ainda não migrados). Retornar para revisão independente.
