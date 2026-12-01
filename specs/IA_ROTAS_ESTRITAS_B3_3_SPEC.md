# IA-03 B3.3 — Rotas estritas de OCR e correção de redação

29/11/2026. Estado: **implementado localmente pelo Antigravity (aguardando revisão independente antes de aprovar)** — `POST /api/extrair` migrado para `exigirRevisaoArquivo: true` e `POST /api/corrigir` para `exigirRevisaoConteudo: true`. Baseline anterior validado independentemente B3.2b: 2592 aprovados, 11 ignorados, zero falhas. Lote **B3.3a** delimitado às rotas públicas `/api/extrair` e `/api/corrigir`; fechamento de outros endpoints e decisão contratual continuam separados. Sem publicação ou abertura do gate.

## Inventário confrontado com código

| Caminho | Estado observado | Decisão neste lote |
|---|---|---|
| `app/redacao/page.js` | OCR revisado B2.2 e `construirPedidoExternoRedacaoRevisado` antes de `/api/corrigir` | Preservar foto/manuscrito pelo fluxo em etapas; correção manual continua disponível |
| `app/adaptacoes/page.js` e quatro consumidores B3.1 | Orquestrador/painel revisados, finalidade documental quando aplicável | Preservar; regressão obrigatória |
| `aplicacao/ai/orquestradorOCRRevisado.js` | Envia declarações de revisão ao `/api/extrair` | Único caminho ativo esperado para OCR externo revisado; comprovar no inventário final |
| `ImportModal.jsx` / `ImportarSimuladoModal.jsx` | Importação local B3.2a/b aprovada | Zero chamadas externas, inclusive erro/retry |
| `utils/diario/importIA.js` / `importarSimuladoIA.js` | Helpers legados desconectados dos modais | Manter intactos/inventariados, sem fallback ou novo chamador |
| `utils/atividades/visionExtractor.js` / `infraestrutura/documentos/extracaoVisual.js` | Helpers antigos ainda podem construir pedido sem revisão | Não mudar neste lote; rota estrita deve recusá-lo antes do provedor. Inventariar qualquer consumidor ativo encontrado |
| `components/apresentacoes/EstudioApresentacoesConteudo.jsx` | `extrairArquivoPDF(file,{headers:{}})` bloqueia resolução de chave/visão; oferece transcrição manual | Preservar bloqueio e processamento local; não ativar OCR do Studio por conveniência |
| `app/api/adaptacoes/extrair-documento/route.js` | Parser local de DOC/TXT; PDF exige navegador; não é rota de OCR externo | Sem habilitar visão servidor. Auditoria própria de acesso/logs/limites pendente fora deste lote |
| `lib/redacao/ai-provider.js:generateCorrection` | Ainda possui transcrição direta interna por `imageBase64` | Reter helper e testes legados intactos, porém impedir acesso a esse ramo pelo POST público. Não declarar o helper migrado/removido |
| `app/api/extrair/route.js` / `app/api/corrigir/route.js` | Flags públicas ainda `false` | Ativar contrato estrito no POST real após inventário final |

O inventário é estático e deve ser repetido na implementação, incluindo imports dinâmicos, helpers intermediários e novos chamadores. Se aparecer consumidor ativo não revisado, não desligar funcionalidade silenciosamente nem criar exceção; registrar e preparar migração específica antes do encerramento. O escopo não certifica todos os endpoints de geração.

## Decisão RN-73 para a fronteira HTTP

As fotos continuam aceitas na interface: preparação local → revisão visual/bitmap achatado → `/api/extrair` → texto editável/revisado → `/api/corrigir`. O POST público de correção passa a recusar `imageBase64` direto, inclusive combinado com texto ou declaração textual, usando o código/status estrito já previsto (`409 DIRECT_IMAGE_REQUIRES_B2_2`). Não criar campo alternativo, rota paralela, fallback ou transcrição interna automática no handler para contornar essa decisão.

A RN-73 mantém avaliação completa/parcial, competências, anulação, motivador, profundidade, critérios, salvamento e histórico. Não mudar `generateCorrection`, política de provedor/modelo/fallback ou arredondamento neste lote. Registrar explicitamente a compatibilidade interna remanescente; não expor fábrica configurada como permissiva em novo endpoint.

## Critérios de aceite B3.3a

1. POST real `/api/extrair` usa `criarHandlerExtrair({exigirRevisaoArquivo:true})`; sem declaração, adulteração de pixels/MIME/finalidade ou confirmação inválida falham antes de OCR/provedor. Declaração válida usa os pixels correspondentes e preserva finalidade `redacao`, `motivador` ou `documento`, limites, tratamento de erro e respostas privadas.
2. POST real `/api/corrigir` usa `criarHandlerCorrigir({exigirRevisaoConteudo:true})`; sem declaração ou snapshot divergente falha pré-provedor; texto revisado válido é o único enviado à correção. Imagem direta, sozinha ou com texto, falha 409 conforme contrato existente. Não aceitar nomes/identificação como substitutos de revisão.
3. Autenticação Firebase/Django, revogação, Origin/Host, isolamento BYOK e ordem das validações de erros básicos existentes permanecem. Não consumir credenciais/provedor em requests recusados por autenticação; requests autenticados inválidos não chamam IA. Sem eco de textos, imagens, nomes, chaves ou payloads em respostas/logs. `private,no-store` e headers de segurança preservados.
4. Texto digital/arquivos locais não viram OCR externo; nenhuma seleção/upload inicia geração/correção/salvamento automaticamente. Migrações B2/B3 preservam cancelamento, tarjas, revisão explícita e origem imutável entre awaits/páginas. Studio mantém `{headers:{}}` sem recuperar chave da sessão.
5. Nenhuma modificação no Diário/notas/logins/persistência. Helpers legados permanecem inventariados e sem uso pelos modais. Gate `/api/assistencia-ia` continua `habilitado:false`; a ativação destas duas validações locais não autoriza ativar o motor universal.
6. Documentação distingue correspondência criptográfica de anonimização: a declaração confirma snapshot, não demonstra ausência de dados pessoais, consentimento ou adequação contratual. B3.3b (restante inventário/minimização textual) e C permanecem pendentes.

## Autorização específica de testes (28/11/2026)

Usuário autorizou SOMENTE acrescentar declarações de revisão às fixtures HTTP destes quatro arquivos de integração:

- `tests/integration/redacao_extracao_imagem.test.js` (somente pedidos à rota; helpers legados diretamente testados permanecem).
- `tests/integration/redacao_rn73_api.test.js`.
- `tests/integration/ia_minimizacao_redacao_b1.test.js` (preservar sentinelas/identificação originais e todas as verificações de minimização; não apagar PII da fixture para fazê-la passar).
- `tests/integration/ia_rotas_autenticacao.test.js` (somente payloads de corrigir/extrair; preservar todas as falhas de autenticação/origem e demais rotas).

Também autorizado adaptar SOMENTE o trecho de compatibilidade legada sem revisão do cenário `POST padrão de /api/extrair mantém compatibilidade B3...` em `tests/integration/ia_ocr_revisado_b2_2.test.js`: status antigo 200 passa a 400 e chamada única passa a zero chamadas. Renomear o cenário para refletir contrato obrigatório; manter verificações de adulteração/revisão subsequentes intactas.

Capturar cópias/hashes/asserções AST antes de editar; demonstrar preservação integral, exceto as duas inversões explicitamente autorizadas. Nenhuma autorização para modificar outros testes, remover casos, relaxar expectativas ou alterar RN-73 interno de imagem direta. Helpers de fixture novos podem usar construtores reais de declaração, sem mockar/desligar validador HTTP. Se houver conflito adicional, identificar exatamente e retornar para autorização própria.
