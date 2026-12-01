# IA-03 B3 — Consumidores legados de documentos e OCR

28/11/2026. Continuidade autorizada após B2.2 local: 2520 testes aprovados, 11 ignorados, zero falhas. Antigravity executa lotes delimitados; chat revisa. Sem publicação, ativação de gate, dependências novas ou migrações.

## Inventário confrontado com código

| Consumidor | Comportamento observado | Destino |
|---|---|---|
| `components/calendario/ImportPlanejamentoModal.jsx` | `extractTextFromDocument(...,{allowImages:true})`, depois ação distinta de organizar texto com IA | B3.1 |
| `components/atividades/AtividadeForm.jsx` | Mesmo helper com imagens, associado ao ID de material | B3.1 |
| `components/aula-gamificada/GeradorIAQuestoes.jsx` | Mesmo helper com imagens, material para geração de questões | B3.1 |
| `components/planejamento/ImportarPlanoAnual.jsx` | Helper sem `allowImages`; PDF escaneado ainda pode cair em visão pela implementação PDF compartilhada | B3.1 |
| `utils/diario/importIA.js` + `components/diario/ImportModal.jsx` | OCR e pedido de extração dos nomes completos enviados à IA | B3.2 |
| `utils/diario/importarSimuladoIA.js` + `components/diario/ImportarSimuladoModal.jsx` | OCR e pedido contendo nomes/notas por bimestre | B3.2 |
| `components/apresentacoes/EstudioApresentacoesConteudo.jsx` | PDF com `headers:{}` impede visão; oferece transcrição manual de escaneados | Preservar processamento sem IA; teste de não regressão |
| `app/api/adaptacoes/extrair-documento/route.js` | Parser servidor, sem imagens habilitadas; restrição do PDF cliente não equivale a suporte de visão | Auditar separadamente, sem habilitar OCR servidor |

O caminho PDF compartilhado deve ser analisado independentemente da opção `allowImages`: essa opção controla imagens avulsas, não garante processamento local de todo PDF. Inventário é ponto inicial: pesquisar importadores e fetches adicionais antes de propor exigência global de revisão.

## B3.1 — Lote executável: quatro consumidores pedagógicos

Migrar somente os quatro primeiros componentes para preparação local, `PainelRevisaoArquivoIA`, edição segura de tarjas e orquestrador autenticado revisado existentes. Reutilizar as correções B2.2: invalidação antes da exportação, bitmap achatado real, revisão de página/operação/conta e modo documental. Não duplicar rasterizador, criptografia ou painel por módulo. Se necessário, extrair coordenação reutilizável sem refatorar os dois módulos já validados além do indispensável e testado.

### Critérios de aceite

1. Seleção/arraste, conversão, pré-análise, edição e cancelamento não chamam OCR/IA nem resolvem credenciais. TXT/DOCX/PDF digital, inclusive texto curto, continuam locais. Respeitar formatos e limites já oferecidos por cada tela; não ampliar formatos silenciosamente.
2. Páginas visuais recebem prévia e cobertura opaca exportada. Todas as páginas externas devem estar conferidas antes da primeira chamada. Falha de tarja bloqueia confirmação/envio da versão anterior. Finalidade de OCR destes materiais é `documento`.
3. Somente ação docente explícita envia o bitmap final revisado ao OCR. O texto volta ao campo editável existente e nunca aciona automaticamente geração de questões, organização com IA, salvamento, publicação ou aplicação de planejamento.
4. Em Atividades, capturar conta, atividade, ID de material e versão do arquivo: remover material durante OCR não permite recriá-lo; arquivo A não pode sobrescrever B, nem resultado cair em outro material. Troca de atividade também invalida.
5. Calendário: capturar conta/turma/ano e sessão do modal. Fechar/reabrir, trocar turma ou arquivo descarta respostas antigas. Preservar a revisão de tópicos e o salvamento explícito existentes.
6. Questões: capturar conta/contexto/modal e versão do material; preservar tipo, dificuldade, quantidade, banco e revisão antes de salvar. Plano anual: preservar fonte anual, vínculo curricular, revisão do rascunho e salvamento explícito; importar arquivo não deve substituir plano salvo.
7. Cancelamento/conta/arquivo/contexto em cada await: impedir páginas adicionais após invalidação, descartar resultado obsoleto, liberar recursos/travas sem liberar operação mais nova. Duplo clique não duplica a sequência. Erro mantém preparação válida para recuperação explícita sem reenviar páginas concluídas.
8. Não persistir bitmap/base64/cópias de revisão em Firestore/localStorage/histórico; não transmitir original, EXIF ou nome de arquivo ao provedor. Preservar original local e contratos B1/B2.1/B2.2, sem regressão no Estúdio que hoje bloqueia visão via `headers:{}`.

Esta migração protege o envio visual nesses quatro fluxos. **Não certifica ausência de dados pessoais no texto digital ou em gerações posteriores.** Revisão/minimização textual nesses outros endpoints deve continuar registrada como pendência; não apresentar um checkbox como anonimização.

## B3.2 — Dados identificáveis de alunos: planejar, não implementar neste lote

Os importadores precisam dos nomes para associar registros; tarjar nomes e adivinhá-los depois é inadequado. Priorizar importação estruturada/local (CSV/XLSX/texto digital), parser determinístico e revisão tabular docente. OCR local impresso pode ser avaliado com dependências existentes e qualidade comprovada; não presumir leitura fiel de manuscritos. Conteúdo identificável não deve ser enviado a outro modelo para ser anonimizado. Mapear contrato, escala, zero, ausência, vírgula decimal, bimestre, duplicatas e ambiguidade antes de mudar esses fluxos. Não remover funcionalidade, alterar notas ou substituir associação por ordem da lista nesta etapa.

## B3.3 — Ativação global e RN-73: decisão posterior

Manter exports atuais de `/api/extrair` e `/api/corrigir`. Não ativar exigência global de revisão nem remover imagem direta RN-73 neste lote. Depois de inventário/testes de todos os consumidores, apresentar migração exata e decisão específica. Gate IA-03 e adequação contratual continuam pendentes.

## Validação e autorização de testes

Testes novos RED/GREEN para cada integração e coordenação compartilhada: zero rede antes de confirmação; fonte/campo correto após OCR; texto digital local; falha de tarja; material removido; arquivo/contexto/conta trocados; modal reaberto; duplo clique; erro/retomada; ausência de aplicação/salvamento automático. Reusar prova raster real B2.2 e reexecutá-la se alterar exportação/coordenadas.

Regressões dos quatro módulos, B1/B2.1/B2.2, importações/notas e Estúdio sem visão; lint, build e suíte completa. Não editar testes existentes sem autorização específica: listar arquivo, cenário e expectativa incompatível, preservando verificações de domínio. Relatar falhas reais e escopo incompleto.
