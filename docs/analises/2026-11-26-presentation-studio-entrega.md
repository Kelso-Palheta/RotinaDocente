# Estúdio de Apresentações — entrega local

Data: 26/11/2026. Especificação: [`PRESENTATION_STUDIO_SPEC.md`](../../specs/PRESENTATION_STUDIO_SPEC.md).

## Resultado

Nova área docente em `/planejamento/apresentacoes`, ligada ao Planejamento e à lousa do Estúdio Pedagógico. Criação independente por tema ou material, ou aproveitamento de etapas selecionadas de planejamento próprio. O planejamento original não é modificado. Não há criação de salas, publicação para alunos nem lançamento de notas.

O editor oferece sete composições, três temas, edição de conteúdo/notas, reordenação, duplicação, exclusão e inclusão de slides. Gráficos usam dados editáveis; o quiz permite revelação manual do gabarito. O player explica ideias por etapas, com pausa/repetição, teclado e tela cheia. Geometrias Three.js são manipuláveis por mouse/toque, carregadas sob demanda, com alternativa estática caso WebGL não esteja disponível.

Arquivos raster, áudio e vídeo podem ser anexados localmente. Narração é gerada por ação explícita para um slide, reproduzida por controle nativo e guardada no projeto. Não há música/voz em autoplay, chamadas em lote, retries ou troca automática de modelo.

## Gemini e custos

- Texto estruturado: `gemini-3.8-flash`; voz: `gemini-2.5-flash-preview-tts`. O modelo global salvo pelo usuário não decide o modelo desta integração.
- Gateway REST próprio, sem fallback do adaptador global. JSON Schema no contrato `responseJsonSchema`, validação independente da saída, orçamento de entrada/saída e limites de tempo/tamanho.
- Uma ação gera uma chamada. 429 encerra o pedido e preserva o rascunho; nova tentativa depende de nova ação do professor.
- Nenhuma chave central, ferramenta de busca paga, geração de imagem/vídeo, serviço premium ou faturamento foi ativado.
- **A API key não comprova ausência de faturamento.** O professor precisa usar projeto Free e conferir cotas no AI Studio. O software não consegue assegurar custo zero para chave de projeto faturado.
- Material Free pode ser usado pelo Google para melhorar produtos. A interface orienta a remover dados pessoais; o vínculo com planejamento envia somente campos pedagógicos das etapas selecionadas, sem listas de alunos/notas.

Fontes oficiais verificadas: [preços](https://aistudio.google.com/docs/pricing), [limites](https://ai.google.dev/gemini-api/docs/rate-limits), [contrato REST](https://aistudio.google.com/api-reference/generate-content). Modelos/preços podem mudar e exigem revalidação antes de publicação.

## Persistência e arquivos

IndexedDB real, separado por UID, com revisão esperada conferida em transação. Até 50 apresentações por conta, 20 slides por apresentação e 15 MB por projeto. Reabertura, cópia, exclusão e conflito entre abas possuem validação. Sem sincronização em nuvem: limpar dados do navegador remove o projeto. O perfil de navegador compartilhado não fornece isolamento criptográfico entre pessoas.

JSON editável mantém conteúdo, mídias e notas privadas. PPTX/Word preservam textos editáveis e imagens, sem notas privadas. PDF/PNG usam composição estática simplificada. Animação, áudio, vídeo e interação 3D permanecem no player; sólidos são descritos nos arquivos exportados, não convertidos em modelos 3D manipuláveis de PowerPoint. Gabarito do quiz não é acrescentado automaticamente às exportações públicas.

Extração de PDF textual, DOCX e TXT é local. PDFs escaneados não disparam chamadas de visão automaticamente: é necessário colar uma transcrição. Isso evita usar o adaptador legado com retries/modelos que não seguem a política desta expansão.

## Validação e evidências

- Testes novos verificam esquema, limites, operações, privacidade, HTTP docente/origem/corpo, modelo sem fallback, cota/truncamento, TTS/PCM→WAV, vínculo com plano por UID, IndexedDB/conflito, exportações e controles do editor/player.
- Navegador real: criação/reabertura de biblioteca sintética, duplicação, salvamento v2, recarga e reabertura usando IndexedDB; geração dos cinco arquivos; player, WebGL e telas desktop/celular. Nenhuma exceção de JavaScript, overflow horizontal ou exposição de notas no player observada.
- Rota real sem autenticação: HTTP 401, antes de qualquer geração.
- Revisão independente conferiu teclado após foco nos controles, preservação de imagens no Word, gateway e override transitivo. Nenhuma pendência material nesses pontos. Conversão WebP está implementada; não foi exercitada nessa rodada visual.
- As respostas Gemini dos testes são simuladas. **Geração/narração com chave real ainda não foram validadas.** Não foi consumida cota de uma chave do usuário para estes testes.

Capturas, exportações sintéticas, logs e auditoria: [`docs/evidencias/2026-11-26-apresentacoes/`](../evidencias/2026-11-26-apresentacoes/). A rota temporária de captura foi removida; ela não integra o build final.

### Resultados dos comandos

Última suíte geral executada sem build concorrente: **2.259 testes aprovados, 10 ignorados preexistentes, zero falhas**. Após o ajuste final da pausa de mídia, os **43 testes novos** (incluindo a regressão adicional) foram executados e aprovados. Testes antigos não foram alterados nesta tarefa. As tentativas anteriores em paralelo com build registraram timeout de 5 segundos em um teste antigo do acervo; o limite e a implementação daquele teste foram preservados.

Build de produção final: aprovado, sem a rota temporária de validação.

Lint completo: zero erros, 23 avisos; lint dos novos arquivos: zero erros e um aviso de imagem HTML. O `<img>` exibe raster local/data URL sem serviço de otimização em nuvem. Avisos antigos do ambiente jsdom sobre mídia não equivalem a testes reprovados.

## Segurança comercial e continuidade

Dependências novas fixadas: Three.js, PptxGenJS, docx, JSZip; fake-indexeddb somente nos testes. Licenças e avisos em [`docs/licencas/apresentacoes/`](../licencas/apresentacoes/). Override restrito de `image-size@2.1.0` corrige os advisories transitivos identificados no exportador; a auditoria final não assinala os novos pacotes.

A auditoria completa ainda assinala **63 entradas preexistentes** (2 críticas, 16 altas, 44 moderadas, 1 baixa). Isso não significa 63 vulnerabilidades únicas nem comprova exploração em produção; são entradas da árvore de dependências. Também permanece o gate anterior de isolamento das regras Firestore de `alunoLogin/notasAluno`. A entrega local não resolve nem oculta essas pendências, e não deve ser considerada aprovação para comercialização.

Ficam para fases seguintes da spec: timeline/cinema avançados, acervo licenciado de mídia e modelos 3D, simulações por disciplina, sincronização e colaboração. Não se instalou todo o catálogo auditado; bibliotecas redundantes e licenças especiais foram reservadas para avaliação por lacuna real.

Sem commit, push, publicação ou ativação de Storage. Retomar o lembrete de Firebase Storage após estas implementações, conforme pedido anterior; a etapa depende de decisão sobre infraestrutura/faturamento.
