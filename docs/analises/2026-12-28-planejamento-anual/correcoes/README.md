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
- Primeira entrega: 44 testes novos em 10 arquivos: domínio, HTTP, transporte, DOCX e componentes; execuções focadas aprovadas.
- Revisão independente: 34 testes novos executados pelo revisor e revisão das proteções de preservação, contas e IA, sem bloqueador identificado. Os 10 testes complementares de separadores/provedores/cancelamento passaram na execução principal.
- Leitura pelo extrator real, além da suíte: TXT e DOCX preservam `Arte & Cultura <comparação> — revisão de cores e formas.`; DOCX com quebra preserva `Primeiro conteúdo\nSegundo conteúdo`. Script original da auditoria, sem alterações. Aviso de HMR do ambiente não impediu a execução.
- Build final aprovado. Lint final: zero erros, 29 avisos existentes.
- Primeira suíte completa: 791 arquivos e 3.610 testes aprovados, 18 arquivos/31 testes ignorados, uma falha por timeout de 5 segundos em teste anterior às mudanças. Execução final sem build/lint concorrentes: **794 arquivos / 3.621 testes aprovados; 18 arquivos / 31 testes ignorados; zero falhas; exit 0**, em 247,26 s (`npm --prefix frontend test -- --maxWorkers=4`). Uma falha inicial em `RevisaoConteudoB2Concorrencia.test.jsx`, executado junto de build/lint, não se reproduziu isoladamente: 2/2 passaram sem alterar o teste. Não tratar essa reprodução isolada como aprovação da suíte completa.

## Homologação e publicação

Suíte completa aprovada. Pendentes até registrar evidência: commit/push, publicação e percurso no navegador com IA real. Na retomada, o Chrome autenticado estava indisponível; foi reconectado pelo usuário e o acesso ao Planejamento foi confirmado. Usuário autorizou temporariamente o acesso da extensão a URLs de arquivo, com restauração após o teste. A configuração ainda não foi alterada; nenhuma credencial foi extraída e nenhuma chamada real de IA foi simulada como concluída.

O anual sintético da auditoria anterior permanece identificado por `AUDITORIA ANUAL — 28-12-2026 — teste de percurso`. Sua criação/edição/reabertura anterior não substitui a homologação destas correções.

O teste pessoal do professor permanece uma etapa própria: [guia dos três percursos](../../../guias/2026-12-28-planejamento-anual-teste-real.md). Não avançar aos demais motores antes de concluir esse percurso com o professor.

## Homologação da primeira versão publicada

Commit `57ac95e`, deploy `dpl_GPtmDWhXjc29YAY9GA7WQvUunDuK`, status Ready e aliases `rotinadocente.com.br`, `www.rotinadocente.com.br` e endereço Vercel confirmados.

- Manual: criado `AUDITORIA — ANUAL MANUAL — 28-12-2026`, sem turmas. Quatro conteúdos/objetivos preenchidos. Cancelar substituição preservou os dados; aplicar e restaurar recuperou os quatro períodos. Salvamento confirmado na nuvem; edição do objetivo do segundo período, aviso ao tentar sair, novo salvamento e recarga/reabertura preservaram a edição e o conteúdo do quarto período. Aviso resolvido desapareceu.
- Arquivos no navegador: TXT e PDF digital trouxeram os quatro conteúdos; DOCX anual preservou os quatro parágrafos e um DOCX adicional preservou literalmente `Arte & Cultura <comparação> — revisão de cores e formas.`. Upload funcionou no perfil reconectado, sem mudar permissões da extensão. A tentativa anterior de abrir configurações da extensão foi bloqueada; não foi contornada.
- Criação IA: duas tentativas explícitas com material sintético retornaram erro público 503, conservando a solicitação de 312 caracteres. O diagnóstico pela conexão existente respondeu com Gemini 3.6 Flash e chave salva no cofre. Não trocar, consultar ou excluir a chave. Não confundir conexão OK com geração anual concluída.
- Ajuste complementar: para modelos Gemini 3, usar o mesmo endpoint OpenAI-compatible da conexão validada, selecionado antes da chamada, sem fallback; modelos anteriores conservam o envelope nativo. Erro não mapeado inclui somente o HTTP do provedor, sem eco de corpo/credencial. Sete testes novos, com RED observado, mais 15 existentes do transporte passaram: 22/22. Revisão independente complementar sem bloqueador concreto; exige homologação real da geração completa.
- Referências técnicas consultadas: [migração Gemini 3.6](https://aistudio.google.com/docs/whats-new-gemini-3.6) e [diagnóstico de parâmetros/erros](https://aistudio.google.com/docs/troubleshooting). As recomendações do provedor não autorizam instalar skills externas nem modificar outros motores.

Suíte completa complementar, lint/build, publicação do ajuste e conclusão dos dois percursos reais de IA: pendentes de registrar abaixo.

Validação complementar concluída: **795 arquivos / 3.628 testes aprovados, 18 arquivos / 31 testes ignorados, zero falhas**, em 214,57 s. Build aprovado; lint sem erros e com os mesmos 29 avisos. Nenhum teste existente alterado. Homologação real dos dois modos de IA continua necessária após publicar o ajuste.
