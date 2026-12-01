# Estúdio de Apresentações — Gemini gratuito primeiro

## Decisão do usuário — 26/11/2026
Priorizar funcionalidades que usam Gemini Developer API em projeto Free e execução local no navegador. Não ativar faturamento, Storage, serviços premium, chaves centrais ou fallback pago. Manter mudanças locais, sem push, conforme decisão anterior vigente. Todas as propostas da auditoria ficam registradas abaixo; não significam instalar todos os candidatos.

## Arquitetura
Planejamento é fonte opcional, não requisito: tema/material avulso → roteiro JSON validado → editor por templates → player docente → exportações. Reutilizar autenticação Firebase, BYOK, banco de planejamentos, identidade visual, Motion, extração de documentos e jsPDF. Esquema de apresentação independente de Excalidraw; as duas ferramentas pertencem ao Estúdio Pedagógico. Não criar salas discentes nem alterar notas. Alunos acompanham projeção; quiz aqui é demonstração didática, sem publicação avaliativa.

## Entrega prioritária

### Ajuste de usabilidade — anexo e contexto da turma (26/11/2026)
- Diagnóstico operacional: requisição observada de 91 s atingiu timeout local de 90 s; consulta sem credencial ao endpoint Google respondeu em 1,8 s (HTTP 403 esperado). Timeout deve ser diferenciado de DNS/conexão e cancelamento, sem expor erro bruto. Gemini 3.1 Flash-Lite passa a padrão para novas sessões, alinhado ao fluxo de criação de slides; escolha explícita do 3.8 permanece respeitada, sem fallback. Isso não constitui teste real de geração nem garantia de disponibilidade.
- Materiais com mais de 24 mil caracteres não são descartados nem exigem dividir o PDF externamente. Extrair e manter o texto localmente (até 2 milhões de caracteres), distribuí-lo em partes revisáveis de até 24 mil e mostrar total/parte selecionada. Só a parte escolhida e revisada entra no pedido Gemini, nunca o documento inteiro em chamadas ocultas. Troca de parte exige nova revisão, preserva edições anteriores de cada parte e não consome IA. Novo arquivo/falha de extração limpa as partes anteriores. O limite de geração permanece inalterado.
- Anexo PDF textual/DOCX/TXT sempre visível, com ação identificável, nome do arquivo e estado de extração/sucesso/falha. Não confundir upload de material com importação de projeto JSON. Falha limpa texto anterior e não permite reutilização inadvertida; limite 15 MB no arquivo e 24 mil caracteres por trecho enviado, sem transcrição de scans por IA automática.
- Série/ano escolar em seleção com etapas do ensino básico e opção personalizada; contexto herdado de planejamento permanece legível. Objetivos recebem sugestões locais por tema/série, adicionadas somente por clique, sem substituir o texto já escrito, sem chamada IA nem códigos BNCC inventados.
- Indisponibilidade Gemini deve distinguir rejeição do pedido (HTTP 400), ausência do modelo (404), quota (429), acesso e indisponibilidade temporária. Não devolver texto bruto do provedor, chaves ou material. Acrescentar seleção manual entre modelos textuais com Free Tier verificado: Gemini 3.8 Flash e Gemini 3.1 Flash-Lite. Nenhuma troca/retry automática. Modelo escolhido é validado no servidor e enviado exatamente ao endpoint escolhido; voz permanece no modelo TTS homologado. O status HTTP sanitizado ajuda o diagnóstico sem presumir a causa a partir do print.
- Testes novos cobrem visibilidade/anexo, conteúdo extraído, falha sem reaproveitamento, série, sugestões sem sobrescrita/IA, seleção explícita de modelo e diferenciação dos erros. Preservar todos os testes existentes.
- Entrada no Planejamento e navegação Lousa/Apresentações; professor autenticado.
- Criação manual ou Gemini por tema, texto/material e recorte de planejamento próprio. Um planejamento anual precisa de recorte explícito, sem transformar ano inteiro em uma aula por engano.
- Apresentação com 3–12 slides na geração, até 20 na edição; layouts abertura, conteúdo, comparação, processo, gráfico, quiz e sólido 3D. Temas vibrante, documental e claro. Texto editável, ordem, duplicação, exclusão, notas privadas e roteiro de narração.
- Animações por etapas controladas pelo professor, reprodução automática opcional, pausa/repetição e redução de movimento. Player em tela cheia sem notas docentes, teclado sem interferir nos campos.
- Esquemas explicativos tipados em DOM/Motion produzidos pelo programa a partir de dados validados, gráficos e sólidos geométricos WebGL manipuláveis. Não chamar esquemas de fotografia ou prometer geração de modelos GLB realistas pela API textual.
- Narração Gemini Flash TTS disponível no Free, sob ação explícita por slide, sem chamadas automáticas em lote; cache no projeto. Áudio só começa por gesto do usuário. Reprodução pausa ao sair do slide. Arquivos locais de imagem/áudio/vídeo são opcionais e não exigem API paga.
- Salvar/listar/reabrir/excluir no IndexedDB particionado por UID, com revisão concorrente e falha explícita. Indicar “neste navegador”; não fingir sincronização em nuvem. Exportar/importar JSON portátil; exportações PPTX e Word editáveis, PDF/PNG estáticos com perdas de animação/3D declaradas.

## Política Gemini
Fontes oficiais: https://ai.google.dev/gemini-api/docs/pricing e https://ai.google.dev/gemini-api/docs/rate-limits (26/11/2026).
Gemini 3.8 Flash é referência inicial de texto estruturado; Gemini 2.5 Flash Preview TTS para voz. Lista fechada, sem modelos Pro, imagem/vídeo, ferramentas pagas, grounding ou modelos legados com redirecionamento de cobrança. Disponibilidade e cota dependem do projeto, não da chave isoladamente. O sistema não consegue certificar o plano de faturamento só com API key; informar ao professor que precisa usar projeto Free. Não prometer custo zero em chave de projeto faturado.
Uma chamada por ação; sem reparo, retry ou troca automática de modelo após 429/403/404/503. Limitar texto, saída, tempo e tamanho de respostas. Tratar truncamento/recusa/JSON inválido sem apagar rascunho. Credencial só em headers, não em URL, logs, IndexedDB ou exportações. IA retorna dados, nunca JS/HTML/SVG arbitrário executável. Só enviar campos pedagógicos, nunca listas de alunos, notas ou dados pessoais; professor revisa conteúdo e referências. Conteúdo Free pode ser usado pelo provedor para melhorar produtos: material didático sem dados identificáveis.

## Segurança e limites
API exclusivamente docente, origem própria em POST, no-store, corpo limitado por bytes; erros não devolvem payload/chave do provedor. Vínculo com planejamento verificado no servidor. Falha de acesso não pode virar geração de material de outra conta. Estado assíncrono descartado ao trocar conta/desmontar. Modelos, animações, ações, cores e geometria em catálogos fechados. Imagens somente formatos raster e mídia local com limites; nenhum embed/URL remoto livre. IDs reservados e campos desconhecidos excluídos. Notas privadas nunca entram no player/exportação pública por padrão.

### Contratos desta entrega
- `POST /api/apresentacoes/gerar`: Bearer Firebase docente, origem própria, headers BYOK Gemini; tema, disciplina, anoEscolar, objetivos, material até 24 mil caracteres, quantidade 3–12, temaVisual e vínculo opcional `planoId/etapaIds`. Corpo HTTP limitado a 125 mil bytes. Retorna `{apresentacao}` validada; não salva automaticamente.
- `POST /api/apresentacoes/narrar`: mesmos controles, `{texto}` de até 450 caracteres; retorna WAV mono 24 kHz/16 bits, sem salvar credencial nem tocar automaticamente.
- Gateway REST `generateContent` com `responseMimeType` e **`responseJsonSchema`** em JSON Schema padrão. Catálogo de esquema interno convertido para tipos minúsculos no transporte. Uma única chamada; resposta limitada, conclusão `STOP` obrigatória.
- IndexedDB: até 50 projetos por conta, até 20 slides e 15 MB totais por projeto; imagem/áudio individual até 2 MB e vídeo até 8 MB. Revisão esperada conferida em transação de escrita para impedir sobrescrita entre abas. Não é isolamento de segurança entre pessoas que compartilham o mesmo perfil de navegador.
- PDF/PNG são composições estáticas simplificadas; PPTX e Word mantêm textos editáveis e imagens. Áudio, vídeo, animações e WebGL permanecem no player; sólido exportado como descrição, não modelo manipulável. JSON é backup completo com notas privadas e mídias.
- Fontes dos contratos: [REST](https://aistudio.google.com/api-reference/generate-content), [preços](https://aistudio.google.com/docs/pricing), [limites](https://ai.google.dev/gemini-api/docs/rate-limits). Verificados em 26/11/2026; disponibilidade efetiva na conta exige teste real posterior.

## Roadmap consolidado dos repositórios auditados
| Grupo | Candidatos | Decisão |
|---|---|---|
| Base existente | Excalidraw MIT; Tiptap core MIT; Motion core MIT; Tesseract Apache; PDF.js Apache | Reutilizar, sem duplicar; corrigir vulnerabilidades em tarefa própria antes de publicação |
| Primeira expansão | PptxGenJS MIT; docx MIT; Three.js MIT | Exportações e sólidos didáticos locais, carregamento sob demanda |
| Player | Reveal.js MIT | Comparar em PoC com player React próprio; não instalar segundo motor de imediato |
| Geração | Presenton Apache | Referência/PoC isolada, não clonar backend nem duplicar BYOK |
| PDFs | pdfme MIT | Futuro para templates editáveis; manter jsPDF atual |
| Estrutura visual | Markmap MIT; Mermaid MIT; React Flow MIT; Fabric MIT | Avaliar por lacuna; primeiro diagramas tipados próprios; evitar 4 editores redundantes |
| Matemática | MathLive MIT; Manim MIT | Entrada LaTeX e vídeos científicos em evolução; Manim exige worker isolado e não executa código IA livre |
| Gráficos/tabelas | ECharts Apache; TanStack Table MIT; Jspreadsheet CE MIT | Não substituir Recharts/Diário agora; auditoria transitiva CE pendente |
| Agenda/horário | FullCalendar Standard MIT; timetable Apache; Chronosolve Apache | Futuro com benchmark; Premium FullCalendar tem licença própria; Chronosolve Python3.13 difere do backend3.11; considerar OR-Tools direto |
| Avaliações externas | SurveyJS runtime MIT; H5P variável; h5p-standalone wrapper MIT | Banco/avaliação próprios primeiro; Creator SurveyJS pago; bibliotecas/conteúdos H5P auditados por pacote e sandbox |
| Colaboração | Yjs MIT | Adiar transporte, autorização e persistência colaborativa |
| 3D expandido | React Three Fiber MIT; Drei MIT; Model Viewer Apache | Alternativas conforme necessidade; não duplicar versões Three. GLB/AR e acervo 3D licenciado futuros |
| Movimento extra | Anime MIT; Lottie player MIT; Impress MIT; Slidev MIT | Não duplicar Motion/player; Lottie só ativos aprovados; Slidev é outro fluxo de autoria |
| Condições especiais | GSAP licença própria; Theatre core Apache/Studio AGPL; Remotion própria; PPTist AGPL; PhET código e simulações separados | Sem incorporação ao SaaS fechado sem resolver condições comerciais. Não pressupor que uso educacional autoriza material NC em SaaS pago |

## Fases e gates
1. Motor Gemini, formatos tipados, editor/player local, voz sob demanda, exportações e ligação com planejamento: testes novos RED/GREEN, suíte antiga preservada, lint, build e capturas desktop/celular sintéticas.
2. Segurança pré-comercialização: isolamento das regras alunoLogin/notasAluno, dependências vulneráveis e inventário de ativos/avisos. Não publicar automaticamente esta expansão enquanto pendências e decisão de manter local vigorarem.
3. Storage/compartilhamento privado, backup e retomada entre dispositivos: depende de ativação futura autorizada.
4. Autoria visual avançada, timeline, GLB/hotspots, simulações específicas e acervo por disciplina, sempre com fallback/a11y e limite de desempenho.
5. Vídeo/MP4, renderização e colaboração: só após medir infraestrutura/licença/custos. Gratuidade do Gemini não torna renderização/Storage gratuitos.

## Critérios de aceite
Round-trip sem dados secretos; professor cria, edita, duplica, reordena, salva, reabre e apresenta. Erros e cotas preservam rascunho. Plano alheio negado. JSON IA malformado, scripts, URLs, ação desconhecida e tamanhos excessivos recusados. Nenhuma nota/partida alterada. Quiz revela feedback sem avaliar boletim. 3D com fallback e cleanup, áudio interrompido na troca de slide. Exportações testadas estruturalmente e perdas comunicadas. Testes reais de Gemini só com chave/projeto Free autorizado, sem expor credenciais; fixtures não provam disponibilidade da conta.

Diagnóstico HTTP 400: ler no máximo 16 KiB da resposta de erro e traduzir somente causas reconhecidas (schema, parâmetro, chave ou região) para mensagens fixas. Nunca devolver texto bruto, chave ou material; sem repetição automática.

Correção comprovada do HTTP 400: o Gemini recusou a complexidade do schema. O schema de transporte mantém tipos e campos, mas omite limites combinatórios de arrays e intervalos numéricos; prompt e validador de domínio mantêm todos os limites. Nenhum fallback ou afrouxamento da validação local.
