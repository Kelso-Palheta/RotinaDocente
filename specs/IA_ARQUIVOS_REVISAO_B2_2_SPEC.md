# IA-03 B2.2 — Revisão local antes de OCR

28/11/2026. Continuidade de B2.1 validado localmente: 2491 aprovados, 11 ignorados, zero falhas. Escopo: uploads de redação, texto motivador e atividades adaptadas. Antigravity implementa; chat revisa. Sem publicação ou habilitação IA-03.

## Fluxo e critérios de aceite

1. Selecionar/arrastar imagem ou PDF inicia somente preparação local. Ler, converter HEIC, renderizar, editar ou cancelar não chama OCR/IA, serviços externos nem resolve credenciais.
2. PDF: preservar camada textual digital local, mesmo curta; somente páginas sem texto utilizável precisam de visão. Preservar ordem do PDF misto, limites existentes de tamanho e dez páginas escaneadas. Conferir todas as páginas que irão para visão antes da primeira chamada. Encerrar documentos, canvas e buffers.
3. Exibir imagem/páginas em prévia legível, com zoom e retângulos opacos para ocultar dados pessoais. Mouse e toque, desfazer/remover marcações e conferência do resultado final. Sem detecção externa de dados ou desfoque reversível. Coordenadas relativas ao bitmap natural, considerando escala/proporção/orientação.
4. Confirmação por página inicialmente desmarcada; editar invalida. Conferência não comprova anonimização nem autoriza envio de dados pessoais ao Gemini Free. Se ocultar dados destruir sentido pedagógico, oferecer cancelamento/transcrição ou correção manual. Não corrigir erros do aluno na transcrição.
5. Exportar NOVO bitmap achatado, mesmo sem marcações. Cobertura integra os pixels, não só CSS/SVG ou metadados. Prévia final deve representar exatamente os pixels enviados. Não enviar original, EXIF, nome do arquivo, perfil ou dados locais junto ao provedor. Não reenviar original automaticamente quando a preparação falhar.
6. Somente ação docente explícita envia bitmaps conferidos ao OCR. O texto retornado passa depois pela revisão textual B2.1. Originais ficam locais para conferência; não sobrescrever arquivos/textos nem criar persistência adicional de imagem/base64/revisão em localStorage/Firestore/histórico. Descartar URLs e recursos ao cancelar/substituir/desmontar/trocar conta.
7. Identidade de operação/conta capturada antes de awaits; validar depois de conversão, renderização, autenticação, OCR e antes de aplicar texto/erro/estado. Arquivo A não pode sobrescrever B. Após invalidação não iniciar páginas restantes. AbortSignal quando possível; sempre descartar resposta obsoleta. Operação antiga não libera trava de outra.
8. Duplo clique não duplica a sequência. Erro preserva preparação enquanto contexto corresponder; nova tentativa exige ação explícita e informa páginas já processadas, sem repetir silenciosamente chamadas concluídas. Preservar política legada de fallback neste lote; se ela impedir garantia de chamada única, relatar precisamente esse limite.

## Arquitetura e alcance

Regras puras no domínio; renderização/exportação nos adaptadores; orquestração local na aplicação e componente reutilizável de apresentação. Reutilizar PDF.js/conversor HEIC existentes. Não instalar dependências nem substituir visão manuscrita por OCR impresso sem validação.

Uploads dos dois módulos devem parar de acionar helpers de visão automática antes da revisão. DOCX/TXT/PDF digital continuam locais. Helpers compartilhados têm outros consumidores: separar caminho novo e inventariar legados para B3, sem migrar ou quebrar todos silenciosamente.

Transporte revisado vincula declaração à impressão digital do bitmap final, MIME e finalidade, validada no servidor antes do provedor. Usar mecanismos existentes, sem nova criptografia própria. Correspondência não comprova ausência de dados pessoais; autenticação permanece independente. Se outros consumidores mantiverem contrato legado, identificar esse alcance explicitamente: não declarar a rota inteira protegida.

## Decisão separada — imagem direta em `/api/corrigir`

Recomendação: extração revisada → texto revisado B2.1 → correção textual. A implementação obrigatória já preparada rejeita imagem direta; **não ativar globalmente neste lote**, nem retirar suporte RN-73 ou criar bypass. Entregar inventário de consumidores/testes e proposta exata de migração para revisão. Exportação padrão atual permanece até decisão específica. B2 não será considerado integralmente concluído enquanto houver esse caminho e consumidores legados.

## Testes novos e evidências

- Zero rede de IA/OCR antes de confirmação, inclusive motivador/PDF misto; preparação independe de chave.
- Confirmação por página e invalidação, limites, ordem, texto digital curto sem visão, fonte preservada e encerramento de recursos.
- Provar pixels reais exportados: região coberta opaca, região não coberta preservada, coordenadas com zoom/orientação/toque e ausência de bytes/metadados originais no pedido. Mock de `fillRect` não basta sozinho; guardar artefato sintético e prova de renderização real no navegador disponível. Se indisponível, registrar aceite pendente, sem inventar evidência.
- Transporte revisado rejeita declaração ausente/divergente antes do provedor; sem sessão continua negado.
- Conta/arquivo trocado, cancelamento, duplo clique, erro e nova tentativa sem resultado antigo, páginas adicionais indevidas ou travamento. B1/B2.1, notas, competências, gabaritos, histórico e transcrição fiel preservados.

TDD com testes novos. Não editar testes existentes sem autorização específica; mapear conflitos exatos. Sem chamadas reais de IA, segredos, migrações, alterações de modelos/fallback/banco, billing/Storage ou gate. B3/C e ativação global continuam pendentes.
