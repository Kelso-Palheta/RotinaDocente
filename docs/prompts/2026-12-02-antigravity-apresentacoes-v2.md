# Antigravity — retomada do Estúdio de Apresentações

Projeto `/Users/kelsopalheta/Developer/RotinaDocente`. Usuário autorizou retomar criação de slides, priorizando Gemini Free e qualidade visual. Leia AGENTS.md, `specs/RULES.md`, `PRD.md`, `TESTS_SPEC.md`, `PRESENTATION_STUDIO_SPEC.md`, **`APRESENTACOES_EVOLUCAO_V2_SPEC.md`** e **`docs/plans/2026-12-02-apresentacoes-retomada-v2.md`**.

Implemente localmente duas fatias:

**S1 primeiro — geração confiável:** reproduzir UI→rota→serviço→gateway, cobrindo tema, trecho de PDF e planejamento próprio. Uma chamada por ação; modelo escolhido respeitado, erros sanitizados, cota/cancelamento/duplo clique/resposta tardia e rascunho preservado. Verificar documentação oficial de Free Tier e schema. Não repetir os erros antigos nem presumir que ainda existem: há correção de complexidade JSON Schema já implementada. Não inserir fallback/retry/reparo pago e não refatorar toda a camada universal por conveniência. Só corrigir defeitos confirmados; testes novos devem atravessar componentes reais com transporte Gemini simulado.

**S2 — qualidade visual:** melhorar os sete layouts existentes para que tenham composições próprias: capa, conteúdo, comparação, sequência, gráfico, quiz e sólido. Reutilizar Motion/Three.js, três temas e o mesmo renderizador editor/preview/player. Tipografia/legibilidade, hierarquia,16:9 responsivo, revelação por etapas, transições leves, teclado e reduced-motion. Preservar conteúdo longo sem truncamento silencioso, projetos antigos, notas privadas, áudio/vídeo, fallback3D, JSON/IndexedDB por UID e exportações. Sem geração de fotos/vídeos/GLB por IA, instalação de editor concorrente ou novos pacotes. Se S2 demorar, entregar S1 primeiro para revisão.

TDD com arquivos novos definidos no plano; preservar testes existentes. Se alteração antiga for indispensável, indicar arquivo/assertion e solicitar autorização específica, sem editá-la. Executar dirigidos, suíte, build, lint e diffcheck; capturas sintéticas desktop390/768px, modelos visuais distintos e dados densos. Medir efeito no bundle e registrar limites. Não declarar Gemini real ou homologação visual apenas por mocks.

**Limites:** não usar chave privada/local, API real automaticamente, banco/salas/notas de produção, Storage, novas dependências, migração ou modelos pagos. Não ativar faturamento. Não mexer em jogos/Diário/consumo e não reabrir os lotes já publicados. Nenhum commit/push/deploy: entregar diff local para revisão aqui. Manter atualizados specs, TASKS, relatório e evidências; registrar pendências sem marcar recursos futuros como implementados.

Roteiro real após entrega: proprietário acessa `/planejamento/apresentacoes`, confirma projeto Free e gera3 slides de tema sintético pela interface. Não peça que cole chave no chat. API key não revela plano de cobrança e disponibilidade não é garantida pelos testes.

Entregáveis: código local, testes novos RED/GREEN, capturas, medidas, conclusão S1/S2 e roteiro real. Referências oficiais na spec, verificadas02/12/2026; revalidar se necessário antes de trocar modelos. Não instalar todo o catálogo GitHub: preservar futura comercialização proprietária e adotar bibliotecas novas somente quando houver lacuna e auditoria específica.
