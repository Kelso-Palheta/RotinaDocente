# Correções do percurso anual — 28/12/2026

Escopo autorizado: AN-01..05 da auditoria, criação manual, organização de currículo fornecido e criação livre com IA. A expansão do quadro e a passagem para outras ferramentas continuam adiadas.

## Alterações

- DOCX: entidades XML decodificadas uma vez como texto, quebras e tabulações preservadas, sem executar marcação ou resolver entidades externas. TXT/PDF/DOC legado mantidos.
- Abertura: erro identificável com nova tentativa e retorno à lista; não oferece editor vazio salvável após a falha.
- Estrutura: prévia e confirmação antes de substituir períodos; cancelamento e restauração da última estrutura em memória. A restauração conserva título/contexto e deixa de estar disponível após salvar.
- Edição: ano/tipo contam como pendência na importação; descarte restaura valores iniciais. Aviso de saída resolvido desaparece após salvar/descartar.
- IA: entradas distintas para organizar currículo literal e propor conteúdos por disciplina/série/objetivos. Ambos exigem revisão antes do editor e salvamento explícito. A proposta não afirma validação oficial/científica e inclui orientação explícita para não inventar códigos BNCC ou referências. A revisão docente continua necessária.
- Transporte anual: usa provedor/modelo configurados e conexão existente, inclusive cofre, com uma chamada por gesto, limites de tamanho/tempo e cancelamento. Sem troca automática de modelo nem tentativa extra após erro/cota; segredo não aparece em URL ou erro público. Demais consumidores do transporte antigo preservados.

Sem migração, reescrita de planos existentes, alteração de notas, Diário ou vínculos de turmas. Geração não grava no banco. Nenhum arquivo de teste existente foi alterado.

## Evidências locais

- Reprodução RED dos defeitos antes das mudanças e testes novos para os dois modos de IA.
- 44 testes novos em 10 arquivos: domínio, HTTP, transporte, DOCX e componentes; execuções focadas aprovadas.
- Revisão independente: 34 testes novos executados pelo revisor e revisão das proteções de preservação, contas e IA, sem bloqueador identificado. Os 10 testes complementares de separadores/provedores/cancelamento passaram na execução principal.
- Leitura pelo extrator real, além da suíte: TXT e DOCX preservam `Arte & Cultura <comparação> — revisão de cores e formas.`; DOCX com quebra preserva `Primeiro conteúdo\nSegundo conteúdo`. Script original da auditoria, sem alterações. Aviso de HMR do ambiente não impediu a execução.
- Build final aprovado. Lint final: zero erros, 29 avisos existentes.
- Primeira suíte completa: 791 arquivos e 3.610 testes aprovados, 18 arquivos/31 testes ignorados, uma falha por timeout de 5 segundos em teste anterior às mudanças. Execução final sem build/lint concorrentes: **794 arquivos / 3.621 testes aprovados; 18 arquivos / 31 testes ignorados; zero falhas; exit 0**, em 247,26 s (`npm --prefix frontend test -- --maxWorkers=4`). Uma falha inicial em `RevisaoConteudoB2Concorrencia.test.jsx`, executado junto de build/lint, não se reproduziu isoladamente: 2/2 passaram sem alterar o teste. Não tratar essa reprodução isolada como aprovação da suíte completa.

## Homologação e publicação

Suíte completa aprovada. Pendentes até registrar evidência: commit/push, publicação e percurso no navegador com IA real. Na retomada, o Chrome autenticado estava indisponível; foi reconectado pelo usuário e o acesso ao Planejamento foi confirmado. Usuário autorizou temporariamente o acesso da extensão a URLs de arquivo, com restauração após o teste. A configuração ainda não foi alterada; nenhuma credencial foi extraída e nenhuma chamada real de IA foi simulada como concluída.

O anual sintético da auditoria anterior permanece identificado por `AUDITORIA ANUAL — 28-12-2026 — teste de percurso`. Sua criação/edição/reabertura anterior não substitui a homologação destas correções.

O teste pessoal do professor permanece uma etapa própria: [guia dos três percursos](../../../guias/2026-12-28-planejamento-anual-teste-real.md). Não avançar aos demais motores antes de concluir esse percurso com o professor.
