# Acompanhamento de formulários — abertura de resposta e atualização

**Estado final:** correção publicada em produção e homologada em desktop/390px. Build padrão remoto aprovado. Os bloqueios locais e a ausência inicial de publicação descritos abaixo são históricos.

## Diagnóstico

Investigação na sessão docente já autenticada em produção, somente leitura. A resposta já estava carregada no DOM, abaixo dos 32 destinatários: título do detalhe em y=2002px para viewport de 693px. Fechar o detalhe reduziu a largura do main de 993px para 663px. Após atualizar a lista e abrir novamente, a resposta voltou a aparecer em y=1914px. Portanto o clique executava; a posição fora da tela e a variação de largura escondiam seu resultado. Atualização manual desabilitou o botão durante a requisição e o reabilitou depois, sem confirmação visível de conclusão.

Nenhuma resposta, nota ou cadastro real foi alterado. Este registro contém apenas medidas agregadas, sem nomes ou textos de estudantes.

## Correção

`AcompanhamentoAplicacao.jsx` define largura total limitada pelo máximo existente, permite encolhimento e quebra de palavras, move foco e rolagem ao detalhe depois de renderizar, informa carregamento da resposta e bloqueia abertura durante operação em andamento. Retorno vazio ou versão ausente produz erro explícito. Atualização informa andamento no botão e conclusão em região de status; falha não mantém confirmação antiga. Guardas de sessão, sequência e desmontagem preservadas.

## Regressões

Arquivo novo `tests/unit/components/CentralFormulariosAcompanhamentoUX.test.jsx`: quatro casos, todos falharam antes da implementação e passaram depois. Cobrem lista de 32 alunos, conteúdo em leitura, foco e chamada de rolagem; resposta lenta; confirmação e falha de atualização; resposta vazia. Nenhum teste anterior alterado.

Dirigidos de componentes CentralFormularios: 12 arquivos, 30 testes aprovados. A rolagem foi simulada no jsdom; a geometria da versão corrigida ainda requer conferência no navegador após publicação. Não houve chamada de IA nem mudança de backend/banco.

Verificação global: `npm test -- --maxWorkers=2` terminou com EXIT0: 683 arquivos aprovados, 13 ignorados; 3212 testes aprovados, 23 ignorados, zero falhas. `npm run lint`: zero erros e 27 avisos preexistentes. Os avisos de APIs de canvas/áudio não implementadas no jsdom não impediram a aprovação da suíte.

## Limite de validação e publicação

`npm run build` falhou na compilação Turbopack do CSS do Excalidraw: criação de processo/abertura de porta interna recusada (`Operation not permitted`, os error 1). Repetição com execução escalada reproduziu a restrição. Tentativa alternativa `npm run build -- --webpack`, sem alterar configuração, falhou no import `node:https` por `pptxgenjs/dist/pptxgen.es.js`, alcançado pelo exportador de apresentações. Nenhum desses arquivos foi modificado nesta correção; o fallback Webpack não comprova sucesso do build padrão.

Build não aprovado. Não houve commit, push ou deploy, conforme a regra de não publicar com verificações falhando. Alterações permanecem locais para revisão. Falta executar o build padrão em ambiente que permita a porta interna e conferir o detalhe/estabilidade de largura no navegador com a versão corrigida.

## Build padrão validado na Vercel e liberação autorizada

O usuário autorizou expressamente resolver o bloqueio e publicar após validações. O bloqueio local de porta foi reproduzido; para validar o mesmo código sem alterar configuração de bundler, executado build padrão na infraestrutura Vercel, em prévia isolada. `npm run build`/Next16.4.6 Turbopack compilou em 4,6s e gerou 57/57 páginas. Deployment `dpl_DWHVa5Zdr7yEbJjPTuPKKhec9ebY`, URL `https://rotinadocente-et8on2uwq-kelso-palhetas-projects.vercel.app`, confirmado `Ready` via `vercel inspect`. A CLI de streaming retornou erro de autorização ao concluir; a consulta independente confirmou que o deploy terminou com sucesso.

Não foram modificados package.json, dependências, exportador de apresentações ou next.config. O fallback Webpack foi apenas diagnóstico; a validação aprovada usa o bundler padrão. O ambiente local continua sujeito à restrição de porta, mas o bloqueio de liberação foi superado pelo build remoto completo. Código-fonte idêntico ao validado pela suíte de 3212 testes e lint; não houve alterações produtivas depois desses checks.

## Publicação e homologação concluídas

Commit de implementação `699d87d2ea84f208c631bd32cdea23e44c6dbf93`, push atômico para `origin/codex/estudio-pedagogico` e `origin/master`. Deploy de produção `dpl_3gG5CXSqUDeSVGBrAM9EXuWRiTR1`, revisão `https://rotinadocente-7jaslpnub-kelso-palhetas-projects.vercel.app`, confirmado READY e associado a `https://rotinadocente.vercel.app`. O build de produção também executou o comando padrão com sucesso.

Homologação na sessão real docente após recarregar: desktop1350px, main1024px antes/depois de abrir resposta, detalhe em y16px com foco, sem overflow lateral. Em viewport390px: main390px antes/depois, scrollWidth390px, detalhe em y16px com foco. Atualização mostrou `Atualizando lista…` e depois `Lista atualizada.`. Viewport temporário restaurado. Nenhuma nota, resposta ou cadastro real alterado; apenas leitura e ações de interface locais.

Smoke público aprovado16/16: páginas200 e endpoints privados401 com cache privado/no-store. Evidências agregadas, sem dados de estudantes: `docs/evidencias/2026-12-03-acompanhamento-formularios-ux/validacao.json` e `smoke.json`.
