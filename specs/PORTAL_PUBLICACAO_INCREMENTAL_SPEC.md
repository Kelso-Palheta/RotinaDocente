# Publicação incremental no Portal — 04/12/2026

Implementação e publicação em produção autorizadas pelo proprietário, junto do envio opcional de formulários ao Diário. Homologação usa dados sintéticos; não lançar/publicar notas reais como teste.

## Comportamento

O fluxo atual de Conferir e publicar envia `modo: "alteradas"` e `turmaId` explícito quando uma turma foi escolhida. Selecionar Todas continua sendo ação deliberada; ausência de turma exige escolha e nunca seleciona Todas automaticamente. Reabrir resultado de uma turma não amplia a próxima publicação para todas.

O servidor compara por aluno e período o conteúdo acadêmico do Diário canônico salvo com o boletim efetivamente publicado (privado e legado quando aplicável). Desconsidera ordem de propriedades e metadados de atualização; preserva diferença entre zero e ausência. Atividades, escalas, nomes apresentados e recuperação correspondente integram o conteúdo visível. Não transportar notas de colegas. Ano completo compara os quatro bimestres e recuperações; um bimestre só modifica esse bimestre e a recuperação do semestre correspondente.

Idêntico: retornar `sem_alteracao`, sem escrever boletim nem registros de acesso. Alterado/novo: registrar acesso e gravar boletim atomicamente por aluno, com data do servidor. Requisições concorrentes idênticas têm um efeito; retry de resposta perdida identifica conteúdo já publicado e não regrava. Não reescrever a turma no Diário apenas porque uma publicação inteira ficou sem alterações.

A turma e o aluno pertencem ao UID autenticado; somente IDs estáveis, turma não arquivada e matrícula atual. O corpo seleciona escopo e contém a versão exibida para conferência, nunca autoridade de dono/notas. Antes de cada commit, reler Diário e comparar a origem acadêmica exibida pelo cliente com a canônica; divergência retorna conflito individual, sem publicar dados antigos ou trocar para dados novos sem conferência. Fonte e boletim participam da mesma transação. Todos os reads precedem os writes. Resultados são individuais; falhas podem ser repetidas explicitamente. Rejeitar IDs/turmas/alunos duplicados, escopo incoerente e corpos excessivos antes de I/O.

Manter contratos antigos do endpoint sem `modo` para clientes já abertos e testes de caracterização existentes. Esse ramo não é usado pelo novo fluxo da tela. Não relaxar autorização nem regras Firestore. Sem regravação automática em receber resposta, calcular nota, enviar ao Diário ou abrir a tela.

## Arquitetura

- `dominio/diario/publicacaoIncremental.js`: projeção acadêmica e comparação/novo snapshot puro.
- `aplicacao/diario/PublicacaoNotasService.js`: validação de escopo, fonte canônica e publicação transacional individual; reutiliza RegistroAcessoAlunoService com writes adiados na mesma transação.
- `infraestrutura/diario/publicacaoServidor.js`: adaptador Admin transacional com cache de leituras por transação.
- `app/api/publicar-notas/route.js`: autenticação existente e seleção explícita do novo contrato; ramo legado preservado.
- Modal/página: modo incremental, turma fixa no payload, contagem separados publicados/sem alteração/falhas e preservação de contexto.

## Aceites e testes novos

PI-01: primeira publicação grava; repetir idêntica faz0writes inclusive acesso/timestamp. PI-02: alterar1 aluno publica1; outra turma/alunos/períodos intactos. PI-03: zero, limpar nota, recuperação, critérios e escala; formatos e metadados voláteis não viram alteração acadêmica. PI-04: isolamento UID/IDs, matrícula, arquivamento, origem divergente e corpo inválido. PI-05: concorrência/retry e falha de commit sem efeitos parciais no emulador real. PI-06: formulário→Diário continua manual e separado; Rules privadas publicadas antes da API nova em produção. PI-07: tela envia modo/escopo, não amplia turma ao reabrir resultado e distingue Sem alteração de Publicado. PI-08: contratos/testes antigos preservados, suíte completa, lint, build, revisão independente e smoke após produção.

Nenhum teste anterior pode ser alterado para aprovar esta implementação.
