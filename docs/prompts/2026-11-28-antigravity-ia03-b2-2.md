# Antigravity — B2.2: arquivos revisados antes de OCR

Leia integralmente `specs/IA_ARQUIVOS_REVISAO_B2_2_SPEC.md` e execute `docs/plans/2026-11-28-ia03-arquivos-b2-2.md`, respeitando AGENTS e documentação local.

B2.1 aprovado: 2491 testes passaram, 11 ignorados, zero falhas. Autorizações anteriores de adaptação de testes NÃO abrangem este lote.

Implementar uploads de redação, motivador e adaptações: preparação local, prévia com zoom/retângulos opacos, confirmação por página e envio somente dos bitmaps finais achatados. Depois do OCR, revisão textual B2.1 continua obrigatória. Selecionar/editar/cancelar não chama OCR/IA ou resolve credenciais. Preservar fonte e erros de escrita, PDF digital local, ordem do PDF misto, limites, contas e propriedade da operação em voo.

TDD com arquivos novos e prova real dos pixels exportados (mock de canvas isolado insuficiente). Contrato revisado de OCR verifica correspondência ao bitmap/MIME/finalidade antes do provedor, sem alegar anonimização. Sem novas dependências ou persistência de arquivos/base64. Não alterar notas/competências/gabaritos/histórico ou modelos/fallback.

ATENÇÃO: helpers compartilhados ainda atendem consumidores de B3. Não migrar/quebrar todos silenciosamente. Não ativar `exigirRevisaoConteudo:true` global em `/api/corrigir` nem remover imagem direta RN-73 neste lote: inventariar consumidores/testes e propor migração separada. Não declarar B2 inteiro concluído enquanto esses caminhos permanecerem.

Não editar testes existentes; relatar conflitos para autorização específica. Não ler/exibir segredos, chamar IA real, instalar dependências, migrar banco, ativar billing/Storage/gate, fazer commit/push/deploy ou enviar mensagens externas.

Atualizar TASKS/TESTS_SPEC/contratos aplicáveis e entregar `docs/analises/2026-11-28-ia03-b2-2-conclusao.md` com evidências e pendências. Retornar ao chat para revisão independente.
