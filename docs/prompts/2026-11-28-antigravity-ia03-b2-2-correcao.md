# Antigravity — corrigir bloqueios B2.2

Leia `docs/analises/2026-11-28-ia03-b2-2-revisao.md`, spec B2.2 e AGENTS.

1. P1: em redação e adaptações, invalidar confirmação/bitmap imediatamente ao editar tarja, antes da exportação. Em falha, impedir envio/reconfirmação da imagem anterior. Liberar somente a revisão atual gerada/exibida; conclusão obsoleta não pode revalidar edição posterior, sessão/operação/conta diferentes. Preservar retângulos e recuperação explícita segura.
2. P2: finalidade `motivador` deve manter seu snapshot, mas executar OCR em modo de documento; redação continua no modo próprio. Não alterar modelos/fallback.

Reproduções novas existentes (não editar):
- `tests/unit/components/RevisaoArquivoB22FalhaTarja.test.jsx` comprova envio de bitmap anterior após falha de cobertura.
- `tests/integration/ia_ocr_motivador_b22_revisao.test.js` exige modo de documento para motivador.

Registrar RED/GREEN; adicionar testes novos para falha de tarja em Adaptações e conclusão obsoleta após edição sucessiva. Revalidar os 23 testes B2.2, regressões B1/B2.1/autenticação, raster real, lint e build.

Não alterar testes existentes. Os conflitos de `tests/unit/components/adaptacoes/UploadVisual.test.jsx` e do cenário imagem/PDF de `tests/unit/components/redacao/CriacaoSegura.test.jsx` continuam sem autorização; manter e relatar separadamente. Não relaxar revisão ou expectativas para passar.

Sem alterar notas/histórico, autenticação, gate, consumidores B3, ou ativar revisão global em `/api/corrigir` e `/api/extrair`. Sem novas dependências, dados reais, chamadas reais de IA, commit/push/deploy. Atualizar conclusão/TASKS e retornar para revisão independente.
