# Validação do cofre de IA — 2026-12-08

## Resultado

- Suíte completa: **756 arquivos aprovados, 17 ignorados; 3.438 testes aprovados, 28 ignorados; nenhuma falha**. Saída 0.
- Comando: `caffeinate -i -m -s npx vitest run --dir ../tests --maxWorkers=1`, executado em `frontend/`. Duração: 483,24 segundos. Nenhum aumento de timeout ou exclusão adicional de testes.
- Lint completo: saída 0, zero erros e 27 avisos.
- Build local de produção aprovado e build na Vercel aprovado, prévia em estado `Ready`: `https://rotinadocente-iu4zhrhqs-kelso-palhetas-projects.vercel.app`.
- Regras no emulador Firestore: dois cenários aprovados, incluindo negação de 20 operações de SDK para anônimo, titular, outro professor e aluno; acesso Admin permitido e subcoleções privadas.
- Revisões independentes de contrato e segurança aprovadas após as correções de concorrência, separação de ambientes, cabeçalhos e redação de respostas.
- Na prévia, consulta HTTP ao cofre sem sessão recusada com `401 UNAUTHORIZED`.
- Regras privadas compiladas e publicadas em `dashboard-gestao-notas` com `--only firestore:rules`; sem publicação de índices ou Storage.

## Ajustes protegidos expressamente autorizados

Somente uma condição de reconhecimento de URL em cada mock existente: `extrair_texto_vision_provider.test.js` e `ai_provider_byok.test.js`. A API Gemini recebe a chave em `x-goog-api-key`, sem credencial na URL; os mocks passam a reconhecer o pathname `/v1beta/models`. Todos os cenários, respostas simuladas e asserções foram preservados. Quinze testes relacionados passaram na verificação pontual.

## Execução remota e repetição da suíte

A tentativa remota com dois processos parou por timeout de 5 segundos em um teste preexistente de leitura de imagem do acervo. O arquivo passou isolado com seus 18 cenários. A suíte inteira foi então executada localmente com um processo, preservando os limites de tempo originais, e passou. Não houve alteração na implementação do acervo nem em seus testes para contornar esse resultado.

## Limites da evidência

Testes de provedor e persistência utilizam credenciais e dados sintéticos. Nenhuma chamada real a um provedor pago nem uso de chave real do professor. Este relatório registra as validações anteriores à liberação do site. O estado final do deploy de produção deve ser conferido separadamente pelo SHA do commit e pelas verificações HTTP do domínio público.

Evidências locais: `/private/tmp/rd-cofre-suite-completa-final.log`, `/private/tmp/rd-cofre-lint-final.log`, `/private/tmp/rd-cofre-build-local.log`, `/private/tmp/rd-cofre-preview-build-validacao.log` e `/private/tmp/rd-cofre-rules-emulador.log`.
