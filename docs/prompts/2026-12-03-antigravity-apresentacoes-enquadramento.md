# Antigravity — concluir enquadramento16:9 das apresentações

Projeto `/Users/kelsopalheta/Developer/RotinaDocente`. Ler AGENTS.md, `APRESENTACOES_EVOLUCAO_V2_SPEC.md` e `docs/analises/2026-12-03-apresentacoes-v2-segunda-revisao.md`.

**S-R1..S-R5 encerrados. Não refatorar geração, cancelamento, salvamento ou mídia novamente.** Única pendência local desta revisão: S-R6, palco desktop curto não cumpre16:9. `SlideVisual.jsx:64` mantém alturas mínimas sem proporção; a captura chamada16x9 mede1232×640(1,925), quando16:9 é1,778.

Completar enquadramento do slide curto em tela larga no renderizador compartilhado de preview/player. Manter largura e proporção verificáveis; espaço extra pode ser preenchido pelo próprio palco, sem esticar imagens/texto. Conteúdo longo deve continuar integralmente acessível por expansão/rolagem/orientação editorial explícita; não cortar para forçar proporção ou encolher texto até ficar ilegível. Mobile390/768 deve continuar adaptável. Preservar cabeçalho, rodapé, controles de apresentação, reduced-motion, vídeo/áudio, imagens e3D.

Especificar primeiro o comportamento curto/denso; criar teste novo significativo antes da implementação. Capturar browser em viewport real1280/1440 e390/768, registrar boundingClientRect do palco e razão com tolerância de arredondamento. Demonstrar curto16:9, conteúdo longo legível/acessível e ausência de overflow horizontal. Testar player/tela cheia além do HTML isolado. Não renomear screenshots/métricas para sugerir que1232×640 é16:9.

Preservar projetos/schema1/exportações e todas as correções anteriores. Sem novas dependências, edição de testes antigos sem autorização específica, IA real automática, banco, notas, Storage ou alteração de módulos alheios. Rodar novos testes, dirigidos de apresentações, build/lint/diffcheck e suíte conforme regras do projeto; ignorados não contam como aprovados. Atualizar TASKS/conclusão/capturas/métricas. Entrega local para revisão, sem commit/push/deploy.
