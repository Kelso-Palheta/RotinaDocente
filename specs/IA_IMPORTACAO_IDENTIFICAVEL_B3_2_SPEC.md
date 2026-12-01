# IA-03 B3.2 — Importação local de dados identificáveis

28/11/2026. B3.1 aprovado localmente: 2540 testes aprovados, 11 ignorados, zero falhas. Continuidade em dois lotes: **B3.2a, lista de alunos**; **B3.2b, notas do simulado**, aprovado tecnicamente localmente após segunda revisão independente (2592 testes aprovados, 11 ignorados). B3.2a aprovado após revisão independente (2562 testes aprovados, 11 ignorados). Antigravity implementa lote delimitado, chat revisa. Sem publicação/gate/novas dependências/migrações.

## Decisão de arquitetura

Nomes são necessários à importação; ocultá-los e tentar reconstruí-los com IA compromete associação. Nos novos fluxos do Diário, ler documentos e organizar candidatos no dispositivo, sem enviar nomes, datas, notas ou imagens a modelos externos. Professor confere e confirma antes de qualquer alteração da turma. Não usar LLM externo para anonimizar, resumir ou reconhecer esses documentos.

## B3.2a — Escopo executável

Somente `frontend/src/components/diario/ImportModal.jsx`, seus novos serviços/adaptadores de importação local e testes novos. Desconectar este consumidor de `utils/diario/importIA.js`; preservar o helper legado intocado e inventariado até decisão posterior, sem usá-lo como fallback. Não modificar importação de notas nem outros consumidores.

### Arquivos e leitura local

1. Preservar XLSX/XLS/CSV e `importarXlsxOuCsv`; não reescrever detecção de colunas/datas ou suas regras neste lote. Esses dados continuam locais e seguem para a revisão existente.
2. PDF digital: extração local por página com PDF.js, inclusive texto curto. PDF misto preserva ordem; somente páginas sem texto utilizável recebem OCR local de texto impresso. Imagens JPG/JPEG/PNG/WebP usam OCR local com Tesseract já instalado. Preservar limites atuais de 7 MB por imagem, 15 MB por documento e dez páginas escaneadas; impor limites antes de processamento custoso.
3. Auditar helper local `frontend/src/utils/atividades/pdfExtractor.js` antes de reutilizar: atualmente ele usa limiar global de 50 caracteres, pode perder páginas mistas e não encerra explicitamente o documento PDF. Criar adaptador próprio ou extrair o mínimo compartilhável com testes, sem mudar consumidores existentes silenciosamente. Usar worker de OCR local com encerramento e cancelamento controlados; não trocar visão manuscrita de outros módulos por OCR impresso.
4. Downloads de código/worker/modelos estáticos podem ser necessários: inspecionar os recursos efetivos e documentar origem. Nenhum conteúdo, nome do arquivo, identificador de aluno ou lista de turma pode compor URL, query, corpo, telemetria ou log externo. Diferenciar recursos estáticos de transmissão do documento. Sem chave de IA e sem `/api/extrair`, `/api/maritaca` ou outro endpoint de modelo neste fluxo, inclusive em erro/retry.
5. Se OCR local falhar, ficar indisponível ou não ler caligrafia, oferecer texto colado/editável ou planilha e preservar original para conferência. Não inventar nomes, completar abreviações, corrigir por semelhança nem acionar IA externa automaticamente. Não prometer precisão de manuscritos.

### Revisão e associação

- Separar texto original extraído de lista editável de candidatos. Permitir conferir/corrigir linhas, excluir cabeçalhos e selecionar candidatos. Texto ambíguo/tabela complexa deve exigir organização/revisão manual; não considerar qualquer linha como aluno confirmado.
- Confirmação inicialmente desmarcada e invalidada por edição ou troca de arquivo/turma/conta. Nenhum upload, OCR ou parser chama `onConfirm`, publica ou grava aluno automaticamente.
- Preservar contrato `{nome,dataNascimento?}`, normalização/deduplicação existentes, datas estruturadas e indicação de já cadastrados. Não inventar nascimento a partir de idade/matrícula, gerar/alterar login ou associar por posição. Duplicatas/homônimos precisam ser visíveis; não resolver ambiguidade silenciosamente nem alterar política de identificação existente neste lote.
- Manter turma/conta de origem e versão da operação. Trocar conta, turma, arquivo, fechar/reabrir modal ou cancelar invalida worker/resultados. Operação anterior não aplica candidatos nem libera outra. Validade precisa ser conferida após awaits e antes de cada página, sem depender exclusivamente de rerender.
- Cancelamento antes de confirmação não altera Diário. Preservar rascunho válido em erro quando contexto corresponder; tentativa só por ação docente, sem duplicação/retry oculto.
- Aplicação final mantém o callback/fluxo de salvamento vigente e seu escopo de conta/turma. Nenhuma persistência adicional de arquivos, bitmaps, texto extraído ou lista bruta em localStorage/Firestore; dados de aluno só entram pelo salvamento autorizado existente. Não registrar PII em erros/logs.

## B3.2b — Notas do simulado (escopo aprovado localmente)

Planejar parser local com seleção explícita de coluna de nome/nota e bimestre, revisão tabular e domínio existente `dominio/diario/importacaoSimulado.js`. Preservar zero versus ausência, vírgula decimal, escala original, notas existentes, outros bimestres/atividades, duplicatas e ambiguidade. Associação somente por nome completo normalizado, nunca ordem/fuzzy match. Não modificar estes fluxos/domínio nem regras de arredondamento neste lote.

## Testes e evidências obrigatórios

Testes novos RED/GREEN: XLSX/CSV continuam locais; PDF curto/misto em ordem; OCR local impresso sintético; candidatos versus cabeçalhos/linhas ambíguas; revisão/edição/duplicatas/datas; upload nunca aplica; confirmação invalidada; conta/turma/arquivo/modal trocados; interrupção multipágina sem rerender; cancelamento/worker encerrado; erro sem fallback externo e sem perda/duplicação.

Provar ausência de transmissão identificável capturando fronteiras reais de rede com material sintético, não só mockando um importador que afirma ser local. Permitir somente recursos estáticos documentados quando necessários. Guardar artefato/evidência de OCR real local com nomes fictícios impressos; registrar limitação de ferramenta/conectividade se não conseguir, sem simular comprovação. Não usar dados reais de alunos.

Revalidar importação estruturada, Diário, acessos/logins, notas intocadas e B1/B2/B3.1; lint, build e suíte completa. Não editar testes existentes sem autorização específica: listar cenário/fixture/expectativa incompatíveis. Não enfraquecer implementação para passar.

O importador legado ainda existente e a importação externa de notas continuam riscos residuais registrados; este lote não certifica todos os módulos. B3.3 (rotas globais/RN-73), adequação contratual C e gate permanecem pendentes.


## B3.2b — Contrato executável de notas locais (28/11/2026)

Estado: implementado localmente pelo Antigravity em 28/11/2026 (`importacaoSimuladoLocal.js`, `leitorPlanilhaSimuladoLocal.js`, `importacaoSimuladoLocalService.js`, ajuste aditivo `paginas` em `leitorDocumentoLocalOCR.js`, migração de `ImportarSimuladoModal.jsx` e propagação `contaId` em `TurmaView.jsx`), **aguardando revisão independente** antes de qualquer aprovação. Este complemento substitui a exigência de BYOK/pipeline visual externo da RN-63 exclusivamente no consumidor `ImportarSimuladoModal`. Não altera fórmulas, associação nem persistência canônica.

### Entrada e mapeamento

- Desconectar `ImportarSimuladoModal.jsx` de `utils/diario/importarSimuladoIA.js`; manter o helper legado e seus testes intactos, sem fallback ativo. Nenhuma chave/LLM ou endpoint de IA neste fluxo.
- Aceitar múltiplos PDF/JPG/JPEG/PNG/WebP e acrescentar XLSX/XLS/CSV com o SheetJS já instalado. Para planilhas, criar leitor de células brutas próprio: `importXlsx.js` importa alunos/datas, não notas; não reutilizar seu resultado como tabela de notas nem modificá-lo.
- XLSX: escolher explicitamente aba, linha de cabeçalho/início dos dados e colunas de nome e nota; CSV: preservar campos entre aspas e vírgula decimal, permitir conferir delimitador sem parser ingênuo por vírgula. Seleções inicialmente sem autorização de aplicação, mesmo quando o cabeçalho sugere coluna. Não escolher silenciosamente primeira aba/coluna numérica.
- PDF digital/misto e imagens: reutilizar `extrairTextoPdfPorPaginaLocal`/`extrairTextoImagemLocalOCR` do adaptador B3.2a, preservando cleanup, ordem, texto curto e cancelamento. Texto linearizado/OCR não preserva necessariamente colunas: não inventar sua estrutura. Permitir texto editável e organização manual em linhas nome/nota; tabelas ambíguas bloqueiam aplicação até mapeamento/correção explícitos. Preservar fonte/página/linha para conferência local.
- Revisar separadamente cada arquivo/aba. Mapeamento ou separador de um arquivo não se aplica implicitamente aos demais. Consolidar candidatos antes de verificar duplicatas entre arquivos.
- Limites: 15 MB por documento/planilha, 7 MB por imagem, dez páginas OCR por PDF; validar todos os arquivos antes de processamento custoso. Sem resultados parciais aplicados quando leitura de outro arquivo falhar. Retomada apenas explícita, sem duplicar candidatos; preservar rascunho válido do mesmo contexto. Downloads estáticos do OCR permitidos, sem documento/nomes/notas/arquivo/identificadores em URLs, corpos, telemetria ou logs externos.

### Revisão e aplicação

- Destino explícito: turma e bimestre vigente (1–4), escala visível de `notaMaximaSimulado`. No modal atual o destino vem do Diário; não trocar bimestre silenciosamente por cabeçalho do documento. Documento que indique outro período exige conferência e novo recorte; não importar automaticamente coluna de total, média, atividade ou recuperação.
- Reusar `prepararImportacaoSimulado` e `aplicarImportacaoSimulado` sem modificar regras: nome completo normalizado exato; homônimos, desconhecidos, duplicatas (mesmo valor inclusive), nomes abreviados/ilegíveis bloqueados. Nunca associar por ordem, semelhança ou preencher nome pelo roster.
- Preservar nota bruta até validação: `0` e `'0'` válidos; ausência/ilegível não vira zero. Vírgula decimal aceita; não converter escala, truncar/clamp, converter fórmulas Excel ou interpretar códigos como notas. Células de fórmula devem ser identificadas e exigir valor revisado manualmente; não confiar no valor cacheado como resultado atual. Rounding final vigente fica intacto.
- Mostrar candidatos, aluno correspondente, nota original/editável, nota existente e situação. Permitir remover/desmarcar linhas; preservar escolhas explícitas após editar outra linha. Duplicatas devem continuar detectadas sobre o lote consolidado antes de filtrar selecionados; não contornar ambiguidades por omissão silenciosa.
- Confirmação geral inicialmente desmarcada. Mudança de linha/seleção/mapeamento/arquivo/destino/roster/escala ou nota atual invalida a confirmação; revalidar prévia e estado corrente antes de aplicar. Campos já preenchidos, inclusive zero, são preservados. Não sobrescrever nota existente neste lote.
- Upload/leitura/mapeamento não chamam `onConfirm`; somente confirmação explícita envia os registros válidos selecionados no contrato atual `{nome,nota}`. Lote único pelo callback vigente `TurmaView` → `useNotas` → persistência canônica; sem writes paralelos, publicação ou salvamento por linha. Nenhuma mudança em atividades, outros alunos/turmas/bimestres, fórmulas, recuperação ou logins.
- Origem imutável inclui identidade da sessão/conta com namespace, turma, bimestre e versão da operação. Revalidar sem depender apenas de rerender, após awaits, entre páginas/arquivos e antes do callback. Troca de conta/turma/bimestre, cancelamento, desmontagem ou novo arquivo encerra leitura/worker e descarta resultados/erros/finally antigos; resposta antiga de salvamento não fecha novo modal nem anuncia sucesso em outra conta. Não aguardar efeito de React para impedir aplicação obsoleta.
- Sem persistência extra de imagens, documentos, texto/roster ou rascunhos brutos em storage/banco. Erros acessíveis sem PII em logs. Preservar rascunho no erro de aplicação da mesma origem e oferecer tentativa explícita, sem duplicar writes.

### Aceite e limites

Novos testes RED/GREEN detalhados no plano B3.2b. Evidência real de OCR com notas fictícias e captura CDP incluindo worker; provar ausência de transmissão documental no caminho do consumidor/serviço, além de testar leitor isolado. Testar planilha real sintética com duas abas e colunas concorrentes. Nenhuma chamada real a IA ou dado discente real. Regressão B3.2a e domínio de notas obrigatória, lint/build e suíte completa.

Autorização específica recebida em 28/11/2026: adaptar somente mocks de extração de `tests/unit/components/diario/ImportarSimuladoModal.test.jsx` e `tests/unit/components/diario/UploadSimuladoButton.test.jsx` ao serviço local e acrescentar seleção de colunas/confirmação explícita quando necessárias, preservando todas as verificações de notas, prévia, cancelamento e botões. Capturar baseline e comprovar preservação das asserções. Outros conflitos exigem autorização própria; não alterar testes de domínio/integrador legado nem enfraquecer produção. B3.3/RN-73/C permanecem fora do lote; gate fechado, sem commit/push/deploy.
