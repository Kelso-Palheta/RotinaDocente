# Apresentações V2 Implementation Plan

**Goal:** tornar geração/recuperação verificáveis e melhorar a composição visual com bibliotecas existentes.

**Architecture:** manter documento declarativo schema1, gateway restrito Gemini e IndexedDB por UID. Evoluir fronteiras HTTP/UI e renderizador compartilhado; nenhuma execução de código gerado nem mudança em notas/Storage.

**Tech Stack:** Next.js/React, Motion, Three.js, PptxGenJS, docx, jsPDF, Vitest já instalados.

Execução externa pelo Antigravity, com TDD por tarefa e entrega local para revisão. Ler `specs/APRESENTACOES_EVOLUCAO_V2_SPEC.md` e guardrails. Não criar commits, push, deploy ou instalar dependências na implementação externa; as instruções de commits frequentes da skill não substituem este escopo específico do repasse.

## Tarefa1 — baseline e contrato S1

Arquivos a ler: `frontend/src/dominio/apresentacoes/modelo.js`, `frontend/src/aplicacao/apresentacoes/ApresentacoesService.js`, `frontend/src/infraestrutura/apresentacoes/{rota,http,GeminiGratisGateway}.js`, `frontend/src/components/apresentacoes/EstudioApresentacoesConteudo.jsx`, `frontend/src/hooks/useAIConfig.js` e testes atuais em `tests/unit/apresentacoes`.

1. Executar `cd frontend && npm test -- apresentacoes Apresentacoes --maxWorkers=2`; registrar contagens/falhas sem corrigir testes existentes.
2. Mapear caminho real de headers/token/entrada/saída/aborto. Identificar defeitos reproduzidos e comparar modelo/JSON Schema com fontes oficiais da spec.
3. Criar `tests/integration/apresentacoes_fluxo_v2.test.js` e `tests/unit/components/ApresentacoesGeracaoV2.test.jsx`: UI→HTTP→serviço→gateway fake; chamada única, erro/cancelamento/conta desmontada, rascunho preservado, PDF com trecho revisado e plano autorizado.
4. Confirmar RED pelo comportamento faltante; implementar somente nos arquivos necessários; confirmar GREEN. Se caminho atual já passa, registrar cobertura nova e não inventar refactor obrigatório.
5. Atualizar API_SPEC/TESTS_SPEC caso necessário, sem mudar protocolo de outros módulos.

## Tarefa2 — renderização S2

Arquivos: `frontend/src/components/apresentacoes/SlideVisual.jsx`, `PlayerSlides.jsx`, `EditorSlides.jsx`, `Solido3D.jsx`; domínio `modelo.js` apenas se indispensável para contrato retrocompatível. Pode extrair componentes privados de layouts em `frontend/src/components/apresentacoes/layouts/`.

1. Definir composições dos sete layouts e regras de texto longo em fixture sintética; registrar referência visual antes da alteração.
2. Criar `tests/unit/components/ApresentacoesLayoutsV2.test.jsx` com semântica/conteúdo, redução de movimento, gabarito privado e mídia pausada. Confirmar RED nos comportamentos novos.
3. Implementar renderização compartilhada, preservar texto e schema. Não adicionar código IA/CSS remoto/URLs arbitrárias; não duplicar player ou incorporar outro editor.
4. Validar GREEN, edição/preview/player, importação de projetos antigos e exportações existentes. Transição não pode refazer chamada Gemini ou reproduzir mídia sem gesto.

## Tarefa3 — verificação operacional e visual

1. Executar dirigidos novos+antigos, suíte geral `npm test -- --maxWorkers=2`, lint dos alterados, `npm run build` e `git diff --check`; não contabilizar ignorados como aprovados.
2. Registrar capturas dos sete layouts desktop e amostras em390/768px, texto longo, três temas e fallback3D. Usar dados sintéticos sem alterar produção; nenhuma rota temporária de teste no build final.
3. Comparar bundle antes/depois e checar limpeza de mídia/recursos. Anotar limitações reais de PPTX/PDF, sem alegar exportação animada.
4. Atualizar `docs/analises/2026-12-02-apresentacoes-v2-conclusao.md`, evidências em `docs/evidencias/2026-12-02-apresentacoes-v2/` e TASKS. Separar S1/S2; pode entregar S1 antes se S2 demorar.
5. Fornecer roteiro de homologação Gemini real via interface do proprietário: material sintético,3 slides, uma chamada explícita; não executar nem acessar chave privada nesta entrega. Depois, revisão independente neste chat antes de publicação.
