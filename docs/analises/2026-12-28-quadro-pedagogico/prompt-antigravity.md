# Pacote delimitado — Antigravity com Gemini

**ADIADO em 28/12/2026. Não executar este pacote antes da retomada autorizada da melhoria do quadro.**

Este prompt prepara a fase visual após a definição dos contratos; não autoriza expansão de backend ou publicação.

## Prompt para copiar

No projeto `/Users/kelsopalheta/Developer/RotinaDocente`, prepare a base visual do Quadro Branco Infinito Pedagógico existente. Leia `AGENTS.md`, `specs/RULES.md`, `specs/PRD.md`, `specs/TESTS_SPEC.md`, `specs/ESTUDIO_PEDAGOGICO_SPEC.md` e `docs/analises/2026-12-28-quadro-pedagogico/architecture.md`. A referência à ferramenta DeepSeek foi substituída pelo usuário por Antigravity com Gemini.

Primeiro confira o diff local e a existência dos contratos de catálogo/modelos/estilos da fase 1. Se faltarem, entregue uma proposta de contrato e exemplos em documento, sem implementar um formato definitivo ou alterar a persistência. Preserve todas as mudanças existentes, inclusive reparos não relacionados.

Escopo quando houver contratos aprovados: modelos próprios editáveis (mapa conceitual, linha do tempo, comparação e sequência), três estilos (sketchnote, minimalista e científico) e pequenos manifestos originais de recursos. Comece com termos genéricos/placeholders; não produza afirmações científicas com selo de validação. Declare que os modelos ainda precisam de revisão visual e pedagógica.

Arquivos a consultar: `frontend/src/dominio/recursos-visuais/cena.js`, `frontend/src/components/recursos-visuais/ExcalidrawCanvas.jsx`, `EditorVisual.jsx`, `EstudioConteudo.jsx`. Isole código novo de domínio em `frontend/src/dominio/recursos-visuais/`; não reescreva o editor nem os modelos legados. Proponha mudanças de UI somente depois de consolidar o contrato.

Antes do código, mapeie os critérios em spec própria e escreva testes novos em `tests/unit/recursos-visuais/`, sem modificar ou excluir testes existentes. Faça RED → GREEN. Não instale dependências; utilize somente APIs públicas comprovadas do Excalidraw 0.18.1 quando necessário. Não copie fontes internas privadas do pacote.

Critérios: objetos independentes; IDs únicos com remapeamento de vínculos; textos vinculados a cartões e setas a nós; layouts determinísticos; estilos sem mudar o conteúdo; elementos dentro do orçamento de 1.000 objetos e 2,4 MB; cores legíveis; rótulos PT-BR; créditos/licença por recurso; não regredir `criarModelo` e `normalizarCena`. Não prometer edição interna de imagem raster ou SVG importado como imagem.

Restrições: sem IA externa real, busca na internet, alteração de autenticação/cofre, persistência, migrações, regras Firebase, notas/Diário, publicação ou compartilhamento; sem chave/API em arquivo/log; sem relaxar `normalizarCena`; sem unDraw/OpenMoji ou outros ativos externos nesta fase. Nenhum dado real de aluno.

Execute os testes novos e os existentes do módulo; informe exatamente o comando e resultado. Execute lint apropriado. Entregue diff e capturas de uma prévia local se houver UI, liste limitações e decisões pendentes. Não faça commit, push ou deploy neste pacote: devolva para revisão técnica e pedagógica no chat coordenador.
