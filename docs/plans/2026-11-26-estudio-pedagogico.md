# Estúdio Pedagógico Implementation Plan

**Goal:** Entregar recursos visuais privados do professor ligados ao Planejamento.

**Architecture:** Domínio puro valida cenas e modelos; serviço controla propriedade, revisão e vínculo; adaptadores Firestore/Storage e HTTP autenticado; componente cliente encapsula Excalidraw. Sem mudanças de autenticação compartilhada ou notas.

**Tech Stack:** Next 16.2.9, React 19.2.4, Excalidraw 0.18.1, Firebase Admin, Vitest.

1. Registrar contrato em `specs/ESTUDIO_PEDAGOGICO_SPEC.md` e mapear em TESTS_SPEC.
2. Criar testes novos em `tests/unit/recursos-visuais/` e `tests/integration/recursos_visuais.test.js`; executar e registrar RED.
3. Implementar `frontend/src/dominio/recursos-visuais/cena.js`, `aplicacao/recursos-visuais/RecursosVisuaisService.js` e adaptadores `infraestrutura/recursos-visuais/`; executar GREEN.
4. Adicionar testes de interface; implementar rota `/planejamento/recursos-visuais`, editor isolado, biblioteca, vínculo opcional, exportações e saída protegida. Executar testes específicos.
5. Instalar pacote fixado, hospedar fontes e preservar avisos. Validar suíte completa, lint e build; revisar diff e autorização por proprietário separadamente. Registrar evidências.
6. Commit seletivo dos arquivos desta entrega e push somente com validações aprovadas. Preservar modificações anteriores. Rollback: flag servidor e reversão do commit, sem excluir dados.

## Decisões
Persistência confiável faz parte do MVP; não publicar editor que prometa salvar usando apenas memória/localStorage. Autosave fica para evolução: salvamento explícito evita gravar versões incompletas e permite validar política de custo antes. Biblioteca de três modelos, único editor; não criar submódulos duplicados. Armazenamento de imagens adaptadas existente não é alterado.
