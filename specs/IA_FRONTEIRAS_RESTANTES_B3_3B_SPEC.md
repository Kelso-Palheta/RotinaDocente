# IA-03 B3.3b — Fronteiras restantes e sequência de execução

29/11/2026. B3.3a aprovado independentemente: 2597 testes aprovados, 11 ignorados, zero falhas. Nesta rodada apenas auditoria estática, especificação e repasse; nenhum código alterado pelo chat. Antigravity implementa lotes; revisão independente neste chat. Sem publicação/gate.

## Inventário inicial e prioridade

| Fronteira | Código observado | Tratamento |
|---|---|---|
| `/api/adaptacoes/imagem` | BYOK extraído, mas sem `autenticarDocenteIA`; erros antigos podem devolver/logar exceção bruta | B3.3b1: autenticação, resposta privada e erros sanitizados |
| `/api/adaptacoes/verificar-imagem` | Chave Gemini e leitura de referência/contexto visual sem autenticação docente comum | B3.3b1: autenticação pré-configuração/pixels/validação de imagem/rede |
| `/api/adaptacoes/imagem-fallback` | Prompt enviado a serviço externo com chave do projeto opcional, sem autenticação; exceções de fetch podem incluir URL/prompt/chave | B3.3b1: autenticação pré-body/rede e sanitização; preservar fornecedores/ordem existentes |
| `/api/adaptacoes/extrair-documento` | Parser servidor sem autenticação, `formData`, retorno de texto e exceção bruta/log do erro | B3.3b1: autenticar antes de ler documento, orçamento de corpo e resposta privada/sanitizada |
| `EditorVisualQuestao.jsx` | Dois POST de imagem/verificação com `getAIHeaders()` síncrono, sem composição autenticada | B3.3b1: usar credenciais verificadas assíncronas e origem imutável |
| `/api/calendario/importar` | Autenticado, encaminha `text`, disciplina e ano ao provedor sem declaração da cópia textual | B3.3b2: revisão textual antes de organizar conteúdos, em lote próprio |
| `/api/agentes` | Autenticado, schema/limite existentes; conversa/histórico seguem ao provedor | B3.3b3: revisar todo o contexto externo/histórico, sem consentimento genérico ou apagar histórico original |
| `/api/maritaca` | Gateway autenticado, orçamento RN-77, recebe mensagens/prompt/contents; ativo na correção de atividades e outros intermediários | B3.3b4: inventariar chamadores/formatos multimodais antes de projetar declaração; não ligar exigência global sem migração |
| `/api/apresentacoes/gerar` e `/narrar` | Autenticação/serviço próprios; geração por material/plano e texto de voz | B3.3b5: auditar payload real e cópia revisada de texto/objetivos/plano/voz; não presumir checkbox existente suficiente |
| `/api/ai/test` | Autenticado e prompt constante de teste; não encaminha texto livre discente observado | Preservar, regredir auth/segredos; não acrescentar revisão de redação ao teste de chave |
| `/api/adaptacoes/gerar`, `/api/extrair`, `/api/corrigir` | Contratos B1/B2/B3 estritos já aprovados | Preservar; regressões, sem reabrir implementação |
| `/api/assistencia-ia` | Gate fechado | Manter fechado; liberação depende também de C |
| Proxies `/api/aula-gamificada`, `/api/revisao-autonoma`, `/api/revisao` e integração simulado | Fronteiras distintas/backend; este inventário não audita todas as ações internas | Inventário posterior de chamadas IA no backend; não confundir proxy com ausência de envio externo |
| `/api/recursos-visuais` e rotas aluno/notas/acessos | Storage/identidade/persistência, não são simplesmente geração IA | Não alterar neste lote; controles existentes preservados |

Inventário parcial e rastreável, não declaração de segurança global. Busca final deve incluir fetch dinâmico, adapters e backend. Identificação clínica/textos/imagens podem continuar nos fluxos ainda não migrados; sem evidência de incidente ou uso real nesta auditoria.

## B3.3b1 — Contrato executável de contenção

### Autenticação e respostas

1. Nas quatro rotas de adaptações acima, chamar `autenticarDocenteIA(request)` antes de ler JSON/FormData/stream, extrair BYOK, acessar chave de serviço, resolver imagem remota, chamar parser ou provedor. Reutilizar Firebase/Django, revogação e Origin/Host existentes; chave de IA ou chave do serviço não autentica professor. Sem confiar em headers de identidade não verificados.
2. Responder com `respostaJsonPrivadaIA`, preservando contratos de sucesso/status/validações de domínio e `private,no-store`/nosniff em todos os ramos (inclusive erros de parser/provedor). Nenhuma escrita nova de dados ou credenciais.
3. Erros inesperados/fornecedores não podem ecoar texto, imagem, nome de arquivo, URLs com prompt/query de chave, headers ou exceção. Logs somente categorias/status conhecidos, nunca objeto `error`, `error.message`, `errText` ou corpo upstream bruto. Mensagens de validação próprias controladas continuam úteis; `error.seguro` vindo de helper deve ser auditado, não ser permissão automática para ecoar dado não confiável.
4. Preservar política existente de modelos/provedores/fallback, contagem de ações, cancelamento, limites e contratos de imagem v1/v2; não instalar nem ativar serviço pago. A rota fallback histórica continua inventariada, sem novo uso na UI; não remover funcionalidade/testes para evitar protegê-la. Não ler .env nem usar credenciais reais na auditoria; testes usam somente valores sintéticos.

### Editor visual autenticado

Usar `obterHeadersAutenticadosIA` com a identidade esperada vigente em produzir/verificar, em vez de acrescentar token fictício ou apenas os headers da prop. A chave deve pertencer à sessão ativa. Capturar origem imutável conta/sessão + professor + questão/documento/assinatura + operação; revalidar após cada await (headers, leitura de referência, fetch/json) e antes de iniciar nova chamada/aplicar resultado, inclusive sessão alterada sem rerender. Troca de conta/questão/documento, desmontagem/cancelamento descartam resultados e não liberam operação nova. Duplo clique não duplica chamadas. Preservar gerações locais exatas sem exigir IA/chave para operações puramente locais. Preservar aprovação, descrições, versão visual e imagem anterior em erro.

Manter contrato público de props se outros componentes dependem dele; inspecionar configuração passada por `/adaptacoes` e somente propagar contexto adicional indispensável. Sem reescrita geral do editor. Associação não pode ser reconstruída a partir da sessão atual depois do await.

### Parser servidor de documentos

- Autenticar antes de `formData` ou leitura de bytes. Validar multipart e alias `file|arquivo|documento`, mantendo sucesso `{sucesso,...resultado}` para arquivos admitidos.
- Aplicar limite real do corpo HTTP antes do parsing multipart: orçamento **16 MiB** (arquivo até **15 MiB** + envelope). `Content-Length` serve apenas para recusa antecipada; limite também conta bytes efetivamente lidos quando header ausente/falso. Interromper leitura ao exceder, retornar 413 sem chamar parser e sem buffer ilimitado. Não usar só `request.formData()` seguido de `file.size` como proteção total. Se encapsular stream/body, manter headers e boundary, com cancelamento e testes.
- Depois de parsing, recusar arquivo >15 MiB antes da extração e validar tipo suportado. Não mudar helper compartilhado ou adicionar OCR no servidor. PDF atualmente exige navegador; manter erro controlado orientando extração no cliente, sem IA/visão automática. DOC/DOCX/TXT/MD locais existentes não enviam dados a modelos.
- Erros não expõem conteúdo original, metadados ou stack; nenhum conteúdo em logs/storage. Não aumentar formatos nem permissões. Recursos de parsing liberados no cancelamento/falha; sem persistência adicional.

## Autorizações de testes recebidas em 29/11/2026

Somente fixtures de autenticação/headers dos arquivos:

- `tests/integration/adaptacoes_api.test.js` (cenários das rotas alvo; não tocar outras rotas já validadas).
- `tests/integration/documento_extracao.test.js` (somente requests HTTP ao endpoint; testes puros de parser intactos).
- `tests/integration/imagem_fallback.test.js`.
- `tests/integration/imagens_adaptadas_v2.test.js`.

Somente mocks de sessão/headers assíncronos dos arquivos:

- `tests/unit/components/adaptacoes/EdicaoDuranteImagem.test.jsx`.
- `tests/unit/components/adaptacoes/RevisaoVisual.test.jsx`.

Todas as verificações de imagens, erros, cancelamento e conteúdo devem ser preservadas. Não alterar nenhuma asserção existente nem fábrica de provedor para aceitar tudo; autenticação de testes precisa comprovar identidade sintética por Firebase/Django, sem desligar validador. Capturar baseline/AST/hashes. Outros conflitos precisam de autorização específica; não mudar testes nem afrouxar produção para passar.

## Estado de execução B3.3b1 (29/11/2026 — aguardando revisão independente)

Implementação e evidências entregues em `docs/analises/2026-11-29-ia03-b3-3b1-conclusao.md` e `docs/evidencias/2026-11-29-ia03-b3-3b1/`:

- **Quatro POST protegidos pré-I/O:** `imagem/route.js`, `verificar-imagem/route.js`, `imagem-fallback/route.js` e `extrair-documento/route.js` executam `autenticarDocenteIA` antes de ler corpo/stream/credenciais/rede/parser, respondem com `respostaJsonPrivadaIA` (`private, no-store`, `nosniff`) e sanitizam logs/erros.
- **Orçamento multipart real:** `frontend/src/infraestrutura/documentos/leituraMultipartLimitada.js` impõe **16 MiB** por contagem real de bytes em stream (além de recusa antecipada por `Content-Length`) com cancelamento imediato e arquivo até **15 MiB** (`413` antes da extração), recusando PDF no servidor sem OCR externo (`422`) e preservando `documentExtractor.js` intacto.
- **Editor visual autenticado:** `EditorVisualQuestao.jsx` usa `obterHeadersAutenticadosIA` assíncrono com identidade esperada, trava de duplo clique, captura de origem imutável (`conta`, `professorId`, `questaoId`, `assinatura`) e revalidação pós-`await` (inclusive troca de sessão sem rerender), preservando geração exata local e `manter` sem sessão/chave.
- **Conflito adicional fora das 6 autorizações (sem alteração nem afrouxamento produtivo):** `tests/unit/components/adaptacoes/ProvaConcorrenciaVisual.test.jsx` e `tests/unit/components/adaptacoes/TrocaDocumentoVisual.test.jsx` permanecem intactos (hashes verificados) e falham na suíte completa porque acionam `Produzir imagem` (tipo `ilustracao`) com `getAIHeaders: () => ({})` legado e sem mock de sessão autenticada/headers assíncronos.
- **Pendências explícitas:** B3.3b2–b5, minimização/anonimização de prompts/pixels/necessidades clínicas nas imagens, política histórica de prompt em URL no fallback (sem UI ativa), decisão contratual C e abertura do gate `/api/assistencia-ia` (`habilitado: false`) permanecem pendentes. Não declarar B3.3b encerrado após b1.

## Validação e limites

TDD para quatro POST reais, validação pré-I/O, erros privados e credenciais, limite real de stream, fluxo UI/sessão sem rerender, operação local sem IA. Regredir imagens v1/v2/fallback, editor/cancelamento, parser DOCX real sintético, B3.3a/B3.2. Lint/build/suíte completa após última edição. Somente dados fictícios e upstream simulado; sem IA real.

Autenticação e sanitização deste lote não resolvem revisão/anonimização de prompts, pixels, referência ou necessidades clínicas das rotas de imagem. **Essa minimização continua pendente**, assim como política histórica de prompt em URL/fornecedores e decisão contratual C. Não declarar B3.3b inteiro encerrado após b1. Gate fechado e sem commit/push/deploy.

### Autorização complementar — 29/11/2026

Após revisão independente, usuário autorizou acrescentar somente mocks assíncronos de sessão/headers em `tests/unit/components/adaptacoes/ProvaConcorrenciaVisual.test.jsx` e `tests/unit/components/adaptacoes/TrocaDocumentoVisual.test.jsx`, preservando todas as verificações de ordenação e descarte de resposta antiga. Capturar baseline/AST antes de adaptar; não alterar asserções, timeouts ou skips. A correção produtiva do cancelamento multipart deve preservar a reprodução independente intacta. Repasse `docs/prompts/2026-11-29-antigravity-ia03-b3-3b1-correcao.md`; execução e revisão ainda pendentes.

### Estado após revisão independente — 29/11/2026

B3.3b1 implementado e aprovado tecnicamente localmente: 2632 testes aprovados, 11 ignorados, zero falhas em suíte completa com dois workers; reprodução de cancelamento corrigida, fixtures estritamente autorizadas e asserções preservadas. Relatório `docs/analises/2026-11-29-ia03-b3-3b1-revisao.md`. Próximo escopo B3.3b2 (Calendário); demais b3–b5/minimização visual/C pendentes. Sem gate/publicação.
