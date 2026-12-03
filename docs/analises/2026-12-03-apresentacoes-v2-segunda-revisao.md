# Segunda revisão — Apresentações V2

03/12/2026. Escopo: correção local S-R1..S-R5. **As cinco falhas anteriores foram corrigidas. Nenhum novo defeito funcional confirmado; resta S-R6, critério visual16:9 ainda não atendido.** Entrega permanece local, sem publicação.

## Encerramentos confirmados

- S-R1: cancelamento pertence somente à geração. Salvar mantém campos bloqueados; controle de edição protege o rascunho. Não simular interação real alterando campos HTML desabilitados por `fireEvent`.
- S-R2: controlador/identidade existem antes da obtenção assíncrona do token; cancelamento pré-token impede HTTP.
- S-R3: finally e conclusão verificam propriedade da operação; resposta antiga não libera geração nova. Narração também recebe contexto/sinal próprio.
- S-R4: divisão da comparação é baseada no array completo; itens revelados conservam coluna, sem mostrar pontos futuros.
- S-R5: quiz/sólido voltaram a renderizar imagem/alt; quiz preserva subtítulo/pontos, sem revelar notas ou resposta correta antecipadamente.

As três reproduções S1 anteriores foram reexecutadas sem edição e passaram3/3. Código e testes novos de layouts conferidos. Wrapper real remonta por `key={uid}` e mantém callback de token estável por conta; não classificar como defeito produtivo um rerender artificial sem essa fronteira.

## S-R6 — P2: enquadramento desktop curto não é16:9

Em `frontend/src/components/apresentacoes/SlideVisual.jsx:64`, o palco usa largura livre e alturas mínimas, sem regra de proporção para conteúdo curto. A nova evidência `desktop-1280-curto-16x9.png` e `viewport-metricas.json` da própria entrega medem **1232×640**, proporção1,925.16:9 corresponde a1,778; com largura1232, altura aproximada693 seria necessária. O título do arquivo não comprova o requisito.

A spec exige enquadramento16:9 em tela larga e o repasse anterior reiterou esse aceite. Concluir esse ajuste no palco curto de editor/player, preservando conteúdo longo por expansão/rolagem ou orientação explícita, sem corte, redução ilegível de fonte ou exclusão de conteúdo. Viewport móvel não precisa ser forçado a16:9. Validar medidas reais em1280/1440, player/tela cheia, conteúdo longo e390/768px. Não reabrir as cinco correções encerradas para isso.

## Validação desta revisão

- Suíte completa fresca:645 arquivos aprovados/9 ignorados;3122 testes aprovados/18 ignorados; exit0. Ignorados não contabilizados como aprovados; emulador não reexecutado nesta mudança de UI.
- Build Next.js exit0; lint dos três arquivos do escopo0 erros/3 avisos; diffcheck aprovado.
- Baseline21/21 hashes preservados, incluindo testes anteriores, package e rules.
- Captura390 agora é viewport real e informa innerWidth/scrollWidth390. Imagem inspecionada sem recorte horizontal; correção da lacuna anterior confirmada.768 também tem medidas explícitas, sem alegar homologação autenticada móvel.
- Bundle antes/depois registrado sob configuração comparável: JS+13882 bytes, CSS+617 bytes na medição entregue, sem dependências novas. Isto não mede latência ou desempenho de uma sessão real.

Evidências desta revisão em `docs/evidencias/2026-12-03-apresentacoes-v2-segunda-revisao/`; capturas/métricas da entrega em `docs/evidencias/2026-12-02-apresentacoes-v2-r1/`. Sem fonte/teste existente/banco/dependência/produção/IA real alterados pelo revisor. Gemini real, Storage e recursos avançados permanecem pendentes separadamente.

Próximo passo delimitado: `docs/prompts/2026-12-03-antigravity-apresentacoes-enquadramento.md`, antes de concluir o aceite visual e preparar publicação.
