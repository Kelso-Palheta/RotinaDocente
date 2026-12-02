# Aula Gamificada — Lote B: estado de leitura materializado

30/11/2026, atualizado em01/12/2026. **Publicado**, implementação `31b5c69`, após validação local, SDK/regras em emulador e autorização expressa do usuário; homologação real permanece pendente. A revisão inicial de01/12 constatou o esboço incompleto, superado pela implementação direta autorizada. Projeções atômicas, GET readOnly, agregados e compatibilidade implementados; reparo administrativo deliberado e diagnóstico sanitizado preservados. Sem alteração de faturamento, migração em massa ou novas dependências. Liberação em `docs/analises/2026-12-01-publicacao-jogos-consumo.md`; resultados técnicos em `docs/analises/2026-12-01-aula-gamificada-lote-b-conclusao.md`.

## Problema e decisão

Cada `GET estado` relê participantes e respostas acumuladas. Aumentar intervalo contém frequência, mas mantém amplificação por alunos/rodadas. Comparadas: cache em memória serverless (não compartilhado, eventual e insuficiente); só filtrar rodada atual (ainda cresce com turma e quebra consumidores de totais históricos); **projeções duráveis e versionadas, atualizadas com as mutações**, adotadas neste desenho.

Manter documentos canônicos de sala/conteúdo/participante/resposta como autoridade. Projeções são derivadas reconstruíveis e não substituem logs, recibos ou notas. Nenhuma mudança de regra de jogo/pontuação/revelação/autorização faz parte deste lote.

## Persistência e isolamento

Novos documentos internos sob `aulaGamificadaSalas/{codigo}/projecoes/`:

- `publica`: estado comum autorizado ao estudante, sem `eu`, recibos individuais, identidades privadas, escolhas alheias ou segredos antecipados. Ranking/gabarito somente nas fases já permitidas.
- `docente`: projeção detalhada autorizada ao professor, incluindo presença/participação/distribuição e plano quando cabível. Nunca acessível pela rota de aluno ou cache público.
- `agregados`: dados internos mínimos para aplicar deltas de pontos/equipes, presença, resposta/progresso da rodada e totais acumulados sem reler histórico inteiro. Não copiar todos os recibos/respostas textuais históricas para este documento. Não devolver o objeto bruto pela API.

Envelope dos três: versão própria do schema de leitura, código/identidade da sala, `controleRevision` correspondente à sala, rodada/fase e `versaoLeitura` monotônica. **Não incrementar `sala.revision` apenas porque um aluno respondeu**: esse campo controla concorrência dos comandos existentes. Toda mutação que afeta leitura atualiza versões/projeções na mesma transação; não usar atualização eventual como garantia de consistência.

Manter rules atuais: acesso direto do cliente a esses documentos deve continuar negado. Confirmar isso em teste; não abrir Firestore para eliminar custo de autorização. Nenhum payload público contém agregado interno ou projeção docente por acidente. Projeções não armazenam chave/token/cookie.

## Leitura recorrente

1. Autenticar como hoje; ler sala e validar docente proprietário ou vínculo/matrícula/participante atual do aluno. Preservar revogação a cada requisição, sem cache de autorização. Aluno retirado da turma, vínculo revogado e professor de outra sala continuam bloqueados imediatamente.
2. Ler projeção do papel e somente documentos direcionados necessários ao próprio aluno: participante já obtido na autorização, recibo da rodada/escopo individual ou equipe e conteúdo privado interno quando a modalidade exige calcular faces/feedback. Nunca listar respostas/participantes no caminho quente de sala preparada.
3. Compor `eu`/recibo/faces apenas para o participante autorizado. Não compartilhar resposta individual por código de sala ou retornar alternativa de colega. Grupos compartilhados preservam representante/membros e pontuação coletiva, sem lookup baseado apenas em nome/alunoId ambíguo.
4. `servidorAgora`, estado de prazo e `aberta` são calculados com relógio atual, não congelados na projeção. Não manter pergunta aberta porque relógio materializado ficou antigo.
5. Ler sala, autorização, projeção e recibo em snapshot consistente. Adaptador Admin de Aula Gamificada pode adicionar leitura transacional **readOnly**; SDK instalado possui ReadOnlyTransactionOptions. Não usar transação de escrita com locks de polling nem modificar o store compartilhado da Revisão por conveniência. Adaptadores de teste devem representar snapshot consistente. Validar versão/coerência antes de responder; mismatch/corrupção => 503 controlado sem servir mistura de rodadas ou fallback pesado silencioso.
6. API externa mantém forma e privacidade atuais. `GET estado` de sala preparada deve fazer **zero listagens** de participantes/respostas e ler no máximo **8 documentos para aluno / 3 para docente**, incluindo autorização e caminhos vazios. Verificar também grupos/memória e não otimizar ocultando leituras na contagem.

## Escritas e compatibilidade

1. Domínio puro de agregação/projeção; casos de uso orquestram. Inventariar todos os ramos de criarSala, entrar/reentrada, responder (incluindo memória/heróis/aberta/grupo), comandar/transições, revelar, corrigir_aberta, alterar_representante, confirmar_presenca, reinício/encerramento e alterações de avaliação que mudam dados visíveis. Não concluir enquanto houver mutação que deixa projeção obsoleta.
2. Aplicar deltas idempotentes. Repetir requestId devolve recibo anterior sem duplicar pontos/presença/projeção. Dois alunos concorrentes não perdem atualização; retries de transação não repetem efeitos externos ou notificações. Todas as leituras transacionais precedem escritas.
3. Responder não pode reconstruir projeção listando todo o histórico por tentativa: usar agregado anterior e os documentos alterados. Comandos raros podem reconstruir a partir das listas já necessárias, preservando totais entre rodadas. Não trocar economia de GET por releitura crescente a cada resposta.
4. Avaliar tamanho em bytes, índices, fanout e limites reais do SDK/Firestore; não copiar logs ilimitados ou embutir conteúdo de todas as rodadas. Documentos devem ter margem abaixo do limite do banco; falha de orçamento não pode deixar resposta persistida sem projeção coerente. Testar turma grande e disputa transacional, sem assumir que um contador serial em memória representa contention real.
5. Sala antiga sem projeções: reconstrução **única, autorizada e transacional**, a partir de dados canônicos, sem reiniciar rodada/tempo/pontos/recibos ou alterar revisão de controle. Revalidar existência dentro da transação: concorrentes convergem para a mesma versão. Medir custo frio e retries separadamente; não prometer que a preparação inicial é gratuita. Não reexecutar reconstrução a cada poll nem migrar todos os dados de produção nesta etapa.
6. Projeção já existente porém corrompida/incoerente não deve provocar tempestade de rebuild de alunos: retornar erro controlado e registrar diagnóstico mínimo; reparar por caminho servidor autorizado e deliberado. Não servir estado docente ao aluno como fallback.
7. Sem renomear schema de jogo existente. Usar versão própria de leitura; preservar clientes/sessões/salas antigas. Não remover caminho de referência de projeção legada usado nos testes de equivalência até a validação completa.

## Capacidade e medições obrigatórias

Baseline: medição existente de 1/15/30/60 alunos em espera/rodadas acumuladas. Repetir com cold start, sala preparada e mutações reais. Contabilizar documentos retornados (incluindo consulta vazia), leituras/escritas de preparação, por entrada/resposta/comando, retries e bytes; não contar só chamadas.

Meta quente O(1) por cliente independente de N/R: <=8 aluno, <=3 docente. A título de **projeção conservadora, não medição**: 30 alunos + professor a 5 s no teto de 8/3 => 2916 leituras/min, 43740 em 15 min ou 145800 em 50 min, antes de preparação/mutações/outros módulos. Portanto esse teto não garante aula longa gratuita. Entregar tabela de orçamento para 15/30/60 alunos e 15/50 min, separando intervalos/fases e custo total. Indicar ajustes de frequência ou arquitetura adicional necessários antes de prometer suporte ao Spark; não ativar cobrança nem aumentar polling neste lote.

## TDD, autorização e aceite

Criar testes novos de agregação, equivalência de projeção entre legado/novo para todas as modalidades/fases e papéis, segurança/revogação, leituras constantes, atomicidade/replay/concorrência, frio/compatibilidade, ausência de listagens e orçamento de tamanho. Preservar Lote A e notas/avaliação.

**Autorização específica recebida em 30/11/2026 (“autorizo”):** adaptar somente contador/categorização, preparação dos cenários e expectativas de custo em `tests/unit/aula_gamificada_medicao_leituras.test.js`, preservando cenários 1/15/30/60 alunos/rodadas e verificações de autenticação/autorização. Separar custo frio de quente, reportando ambos, sem simplesmente ignorar preparação. Demais testes intocados; novos conflitos exigem escopo/autorização próprios. Não criar fallback produtivo para manter custo antigo no teste.

Aceite: invariantes de privacidade/pontuação iguais, metas medidas, bootstrap preservando sala, teste de adaptador readOnly e todas as validações necessárias verdes; lint/build/suíte completa, hashes e diff check; relatório de capacidade e revisão independente. Sem publicação, billing ou garantia de restabelecimento de produção.


## Decisões de implementação — 01/12/2026
A atualização é centralizada no decorador transacional da aplicação, não espalhada por cada ramo de negócio: escritas canônicas ficam em buffer e são confirmadas com as projeções após todas as leituras. Matriz de mutações documentada nas evidências. O cache privado de memória no participante evita a nona leitura em matrículas legadas com três caminhos; contém apenas último recibo/faces permitidas e nunca altera recibos canônicos. Hash canônico não criptográfico detecta corrupção acidental antes da composição; autorização permanece Firebase/matrícula atual. Jogos remotos individuais sem polling preservam o caminho próprio.

Custos e latências são medidos localmente e não equivalem à fatura/capacidade de produção. Documento tem orçamento conservador de850KiB em JSON UTF-8, além dos limites nativos. Ver orçamento de15/50min e contenção no relatório final; homologação em turma real permanece pendente.

## Especificação de correção da concorrência no recebimento (`02/12/2026`)
Conforme `docs/analises/2026-12-02-diagnostico-concorrencia-emulador.md` e `docs/analises/2026-12-02-diagnostico-concorrencia-revisao.md`, a gravação síncrona dos 4 documentos compartilhados da sala (`aulaGamificadaSalas/{codigo}`, `projecoes/agregados`, `projecoes/publica`, `projecoes/docente`) dentro de cada `responder()` gera contenção e aborts (`10 ABORTED: Transaction lock timeout.`) sob rajadas concorrentes.

Para eliminar a contenção estrutural sem mascarar falhas ou reduzir concorrência:
1. **Escrita privada na resposta do aluno (`responder`):**
   - `responder()` valida sala, autorização/vínculo/matrícula, prazo, rodada, conteúdo, agregado íntegro (`503` se corrompido) e idempotência por `recibos[chaveRecibo]` dentro da transação, mas **grava apenas os documentos privados do aluno/equipe** (`respostas/{rodada}_{escopo}` e `participantes/{id}`), sem escrever em `aulaGamificadaSalas/{codigo}` ou `projecoes/*`.
   - Retries de cliente (mesmo `requestId`) e retries internos de transação continuam deduplicados por `recibos[chaveRecibo]`, sem duplicar pontos ou respostas.
2. **Verificação de recebimento pelo professor e consolidação incremental por rodada (R-C1 — 02/12/2026):**
   - Durante `fase === 'pergunta'`, `estado(professor)` (via `consolidarPergunta`) lê `sala`, `projecoes/agregados`, `participantes` e **apenas as respostas da rodada atual** (`tx.list('respostas', [['rodada', '==', Number(sala.rodada)]])`), aplicando `atualizarAgregados` sobre o agregado anterior para preservar acumulados individuais e de equipes (`pontosEquipes`) de rodadas anteriores **sem reler o histórico de rodadas anteriores** (custo docente constante por rodada, independente de 1, 5 ou 20 rodadas acumuladas).
   - Se não houver diferença entre o agregado calculado e `anterior.dados`, retorna com **0 escritas**. Se houver novas respostas/alterações, atualiza `agregados`, `publica`, `docente` e `versaoLeitura + 1` em transação única.
   - Em sala parada (`espera`, `feedback`, `ranking`, `encerrada`) ou logo após `preparar()`, `estado(professor)` preserva leitura O(1) sem listagens ou escritas extras; `estado(aluno)` preserva O(1) (`<= 8` leituras, `0` listagens, `0` escritas) em todas as fases.
   - **Orçamento honesto (simulação estática, não fatura real):** para turma de `N` alunos em `fase === 'pergunta'`, cada ciclo completo de polling a intervalo `I` consome `6 * N` leituras dos alunos + `(4 + 2 * N)` leituras docentes em `consolidarPergunta` (`~64` leituras/poll docente para `N = 30`, constante em `1`, `5` ou `20` rodadas), além do custo único de bootstrap, `7` leituras / `2` escritas por `responder()` (plus eventuais retries) e comandos de transição (`comandar`). Não reutilizar a fórmula antiga `(6 * N + 2)` durante `fase === 'pergunta'`.
3. **Avanço, encerramento, reinício e notas (`comandar`):**
   - `comandar()` (`encerrar_rodada`, `revelar`, `ranking`, `proxima`, `encerrar_sala`, `nova_versao`, `corrigir_aberta`, `alterar_representante`, `confirmar_presenca`) já lê diretamente as coleções canônicas `participantes` e `respostas`, não dependendo de `projecoes/*` eventualmente atrasadas.
   - A sincronização de notas no Diário continua consumindo exclusivamente os documentos canônicos confirmados.
4. **Recuperação de processamento interrompido:**
   - Como `respostas/{rodada}_{escopo}` e `participantes/{id}` são a fonte canônica persistida na resposta do aluno, qualquer interrupção antes da atualização das projeções é recuperada automaticamente na próxima consolidação do `estado(professor)`, em qualquer `comandar()` ou via `/reparar-leitura`, sem perda de respostas confirmadas.
5. **Adaptações autorizadas em testes existentes (`autorizo` / `A`):**
   - `tests/integration/aula_gamificada_custo_leitura_v2.test.js:8,10`: em `fase === 'pergunta'`, `estado(professor)` faz `2` listagens (`participantes` e `respostas`) com `0` escritas quando já consolidado (mantendo `0` listagens / `2` leituras em `espera`/`feedback`/`ranking`/`encerrada` e `0` listagens / `6` leituras para aluno); `responder()` passa para `2` escritas privadas (`respostas` e `participantes`).
   - `tests/integration/aula_gamificada_estado_leitura.test.js:3`: `estado(professor)` em `fase === 'pergunta'` respeita o orçamento de consolidação sob demanda (`<= 36` leituras para 30 alunos sem escritas extras), mantendo `<= 8` leituras e `0` listagens para aluno.
   - `tests/integration/aula_gamificada_lote_b_emulador.test.js:18,32`: `versaoLeitura` passa a incrementar por lote consolidado (`2`), mantendo `respondentes` igual a `2` e `30`.
