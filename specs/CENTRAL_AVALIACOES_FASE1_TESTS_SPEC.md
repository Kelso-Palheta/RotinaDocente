# Central de Avaliações Fase1 — critérios e testes

03/12/2026. Novos testes; nenhuma autorização para alterar os existentes. Ciclo RED→GREEN por caso. A matriz é complemento do TESTS_SPEC global.

| ID | Aceite verificável | Teste novo proposto |
|---|---|---|
|CF-01|tipos fechados,IDs estáveis/únicos, limites/required, NA distinto de ausente/zero, reflexão textual e autoavaliação numérica opcional0–10 finita/até2 decimais, rejeitando fora da faixa, strings e NaN/Infinity, seleção exclusiva|`tests/unit/central_formularios_modelo.test.js`|
|CF-02|duas factories completas, campos/escala/equidade, cópia sem mutar modelo, autoavaliação0–10 opcional preservada, nenhuma conversão em nota oficial ou sincronização com Diário|`tests/unit/central_formularios_modelos_jogos.test.js`|
|CF-03|criar/editar com revisão, conflito preserva rascunho; publicar somente versão válida/própria e destinatários reais|`tests/integration/central_formularios_publicacao.test.js`|
|CF-04|snapshot imutável, duas turmas independentes, replay idempotente, payload alterado409, publicação parcial nunca aberta|mesmo arquivo CF-03|
|CF-05|cookie/Bearer verificados, UID/turma/aluno não escolhidos no body, matrícula/vínculo revogado, dono alheio, origem externa e corpo excessivo negados|`tests/integration/central_formularios_acesso.test.js`|
|CF-06|rascunho próprio/revisão/recarga, schema por versão, erro de rede não mostra sucesso nem apaga edição|`tests/integration/central_formularios_respostas.test.js` e componente aluno|
|CF-07|envio atômico, repetição mesmo recibo0writes, conteúdo diferente409, prazo encerrado bloqueia novo envio mas replay confirmado funciona|CF-06|
|CF-08|envios30 simultâneos e replay concorrente mesmo aluno, encerramento concorrente, falha de commit/retomada, resposta canônica e recibo iguais|`tests/integration/central_formularios_emulador.test.js`|
|CF-09|links não autorizam sozinhos, sem login retorna fluxo existente, redirecionamento interno seguro e sem identidade/segredo na URL|`tests/unit/components/CentralFormulariosAluno.test.jsx`|
|CF-10|cards reais na mesma aba de atividades, estados corretos sem transformar encerrado em enviado, falha própria não apaga jogos/boletim|`tests/unit/components/CentralFormulariosPortal.test.jsx`|
|CF-11|editor: adicionar/ordenar/copiar/remover antes de publicação, preview idêntico ao renderer, duplo clique/troca de conta/resultados tardios/salvar seguro|`tests/unit/components/CentralFormulariosEditor.test.jsx`|
|CF-12|dashboard/lista própria paginada, contagens coerentes com revogação, sem leitura de respostas textuais para contar; detalhe só autorizado|`tests/integration/central_formularios_recebimento.test.js`|
|CF-13|medir1/30/60 alunos, payload/bytes, frio/quente, rascunho/envio/replay, professor/Portal, ator/responsável, sem polldefault ou contador quente por resposta|`tests/integration/central_formularios_custo.test.js`|
|CF-14|SDK cliente não acessa raízes novas, mesmo usuário proprietário; Admin exige backend verificado; sem mudança de notas/coleções de jogos|emulador CF-08 + integrações|
|CF-15|teclado, labels/erros/foco,390/768/desktop reais, texto longo sem overflow, nenhuma IA/rede externa no fluxo manual|componentes + capturas sintéticas|

Adicionar cobertura de `selecao_unica`, opcionais vazios, NA obrigatório, revisão concorrente, alterada ordem das perguntas com IDs preservados e ID estranho no payload. Não usar snapshots artificiais como única prova de publicação/envio: incluir UI→HTTP→serviço→store.

Testes de auth devem usar identidade verificada pelo adaptador injetável; não criar bypass produtivo, token genérico ou comparação apenas de nomes para compatibilizar fixtures. Provar também zero escritas em notas/atividades do Diário e ausência de chamadas de sincronização de notas em todos os fluxos da Central. A leitura autorizada do cadastro de turmas/alunos continua permitida. Todos os reads transacionais antes de writes; retries não repetem efeitos externos. Logs e fixtures sem dados/chaves reais.

Comandos previstos: `cd frontend && npm test -- central_formularios CentralFormularios --maxWorkers=2`; depois `npm test -- --maxWorkers=2`, lint dos alterados, `npm run build` e `git diff --check`. Firestore real local via emulador/projeto `demo-*`/JDK21 portátil já existente; guards impedem host externo. Testes ignorados são declarados, não aprovados. Medir contenção com SDK real, não apenas store sequencial em memória.

Aceite final: dois modelos utilizáveis por professor/aluno, sem professor ao vivo; testes novos/antigos aprovados nas execuções adequadas, relatório de consumo/bytes, capturas reais e revisão independente. Sem deploy, banco real, dados de alunos, IA real ou instalação de dependências na entrega externa.

## 03/12/2026 — Acompanhamento: resposta visível e retorno das ações

Complemento CF-12/CF-15: após abrir uma resposta com lista longa de destinatários, mover foco e rolagem para a região de detalhe somente após renderização. Manter largura do acompanhamento estável e responsiva. Informar carregamento da resposta, bloquear abertura concorrente e mostrar erro para retorno vazio ou versão indisponível. Atualização manual deve sinalizar andamento e conclusão, mesmo sem novos envios, sem mostrar sucesso após falha. Preservar isolamento de conta/recurso e descarte de respostas tardias. Regressões novas: `tests/unit/components/CentralFormulariosAcompanhamentoUX.test.jsx`; testes anteriores preservados.
