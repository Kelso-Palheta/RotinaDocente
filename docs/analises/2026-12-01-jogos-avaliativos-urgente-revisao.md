# Revisão independente — jogos avaliativos urgentes

01/12/2026. **Não aprovado para publicação.** Revisão do checkout local com Lote B preservado e entrega do Antigravity. Nenhuma implementação ou teste existente alterado nesta revisão. Upgrade do Firebase não foi verificado e não foi modificado.

## Achados bloqueantes

1. **P1 — recarga automática pode perder rascunho do Diário.** `frontend/src/hooks/diario/usePersistenciaDiario.js:18-20` verifica `salvo` apenas antes de iniciar `carregar({descartarRascunho:true})`. Durante o await, a fila admite nova edição. Reprodução: iniciar recarga externa, salvar rascunho, resolver carga antiga e falhar salvamento offline. Resultado: memória/cache voltam a “Original”, sem rascunho. Invalidação por geração/serialização e recuperação segura devem proteger edições que começam durante a carga; não basta checar estado antes do await. Evento externo nunca autoriza descartar edição local.
2. **P1 — edição não mantém atividades avaliativas do Portal.** `CicloAtividadesService.js`, ramos in-place/nova versão (~418/~541), não criam/atualizam `atividades/ag_${codigo}_${turma}`. Converter revisão→avaliativa retorna sucesso, mas o documento da atividade continua ausente. Nova versão sofre a mesma lacuna; troca de turma pode deixar atividades antigas. Reutilizar materialização transacional do ciclo de criação, preservando atividades/entregas históricas e notas.
3. **P2 — editor usa DTO sem os campos exigidos.** `EditarSalaModal.jsx:56-67` envia `estado.turmaIds || []` e `estado.questaoIds || []`. O DTO real `service.estado → normalizarEstadoSala` não contém esses campos; qualquer edição desse percurso falha422 “Selecione pelo menos uma turma autorizada.” A fixture UI sintética não representa o DTO real. Carregar configuração editável por contrato docente próprio ou complementar projeção exclusiva do professor; não expor campos privados ao aluno.
4. **P2 — remover turma em sala não iniciada retorna503.** `CicloAtividadesService.js:440` exclui participantes, mas `EstadoLeituraService.pendentes` rejeita deletes. Reprodução com sala t1+t2 editada para t1 aborta503. Tratar remoções legítimas pré-aplicação com deltas/reconstrução atômicos sem afrouxar proteção após respostas; não simplesmente ignorar exclusões na projeção.
5. **P2 — prazo passado aceito na edição.** `CicloAtividadesService.js:341-348` chama `validarAplicacao(config)` sem segundo argumento `agora`, colocando relógio dentro de config e omitindo modalidade. Prazo1 com relógio1000 é salvo normalmente. Aplicar as mesmas validações da criação e testes de prazo/modalidade/grupos/experiência.
6. **P2 — editar título desloca prazo remoto.** `EditarSalaModal.jsx:18` formata `datetime-local` com `toISOString()` (UTC), mas salva interpretando como horário local. Em America/Belem, round-trip sem mudança adiciona3h. Usar componentes locais e preservar epoch exato quando prazo não foi editado.

## Evidência

- Testes direcionados da entrega: **14/14 aprovados em8arquivos**. Não cobrem os cenários acima; sucesso não autoriza publicação.
- Reprodução independente repetida neste chat com store sintético: DTO real422; conversão avaliativa sem atividade; remoção turma503; prazo passado persistido; corrida de carga/salvamento perde rascunho. Nenhum acesso a dados reais.
- Cálculo de fuso com `TZ=America/Belem` comprova deslocamento+3h.
- Hashes recebidos confirmam núcleo do Lote B/rules/pontuação preservados. Alterações intencionais em serviço principal/ciclo/handler constam do diff.
- Reinício 2D por callback instável tem correção coerente com a causa; confirmações/recibos Heróis receberam testes novos. Homologação real390px/rede lenta declarada pendente pelo próprio executor. Não certificar percurso completo por testes isolados.

Reproduções preservadas em `docs/evidencias/2026-12-01-jogos-avaliativos-urgente-revisao/`: `node-loader.mjs`, `reproduzir-editor.mjs`, `reproduzir-rascunho.mjs`, `hashes-baseline.json` e logs locais ignorados pelo Git. Executar scripts com `node --loader ./docs/evidencias/2026-12-01-jogos-avaliativos-urgente-revisao/node-loader.mjs <script>`. Os testes são sintéticos, sem Firebase real.

## Complemento solicitado pelo usuário

Filtros comuns na preparação de qualquer sala/jogo e na revisão autônoma: série/ano, disciplina e conteúdo/busca por nome. Contrato em `specs/JOGOS_FILTROS_SERIE_CONTEUDO_SPEC.md`; ainda não implementados. `BancoQuestoes` já tem parte da lógica de filtros; `PrepararSala` renderiza lista geral. Catálogo autônomo atualmente descarta `anoEscolar` e agrupa por conteúdo/dificuldade: incluir o campo também no servidor e na assinatura/seleção de sessão, preservando compatibilidade e autorização.
