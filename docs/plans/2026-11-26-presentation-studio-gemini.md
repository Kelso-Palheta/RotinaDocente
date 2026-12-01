# Presentation Studio — implementação incremental

**Goal:** Transformar plano ou material em apresentação pedagógica usando Gemini Free e recursos locais, sem cobrança/infrastrutura nova.
**Architecture:** Domínio puro valida apresentação e orçamento; gateway Gemini isolado sem fallback; aplicação autoriza contexto de plano; IndexedDB local separado por UID; templates React/Motion e Three lazy; exportadores por formato. Reutilizar BYOK e auth existentes sem alterar módulos de notas.
**Tech Stack:** Next16/React19, Motion/jsPDF existentes; Three/PptxGenJS/docx permissivos sob demanda.

1. Registrar política e roadmap em specs, mapear testes.
2. Testes novos de schema, operações, orçamento, JSON malformado e exportação; executar RED, implementar domínio.
3. Testes HTTP/gateway: docente, origem, cota, modelo, timeout, sem fallback/chaves; executar RED e implementar.
4. Testes IndexedDB/revisão e UI: rascunhos, geração, erros e conta; implementar editor/player/local.
5. Complementar 3D/voz/exportação com testes e verificação visual sintética. Preservar planos/fontes e notas privadas.
6. Suíte completa, lint/build, revisão independente; registrar limites e manter local sem push. Storage e licenças restritas ficam para evolução.
