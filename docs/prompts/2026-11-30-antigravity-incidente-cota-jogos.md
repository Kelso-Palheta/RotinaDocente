# Antigravity — PRIORIDADE: cota de leituras interrompeu jogos e portal

Leia AGENTS.md, specs/RULES.md, PRD.md, TESTS_SPEC.md, `docs/analises/2026-11-30-incidente-aula-gamificada-cota.md` e **`specs/AULA_GAMIFICADA_COTA_CONTENCAO_SPEC.md`**. Pausar novos recursos de jogos e não misturar mudanças com IA-03 b4a já entregue. Preservar todos os arquivos alheios; usar checkout atual.

## Executar agora, somente local

Aplicar **Lote A** da spec: erro de quota reconhecido conservadoramente como 503 SERVICE_QUOTA_EXCEEDED + Retry-After 60, mensagem correta ao usuário, cooldown de reconexão, intervalo padrão de polling de 5 s e suspensão de polling periódico com aba oculta. Preservar cronômetro local, prazos/estado do servidor, ações explícitas, recibos/idempotência, pontuação, notas, autenticação e isolamento. Não apagar/reiniciar salas ou simular aceite de respostas.

Arquivos prováveis: `frontend/src/infraestrutura/aula-gamificada/httpServidor.js`, `frontend/src/components/aula-gamificada/api.js`, `useSalaGamificada.js` e, somente se necessário, apresentação de conexão em `SalaAlunoView.jsx`/`SalaDocenteView.jsx`. Justificar ampliação. Não modificar serviço de notas, gateway IA, rules, billing ou schema.

## Antes de editar produção

Capturar hashes/baseline e ler specs/testes existentes. Criar novos testes RED indicados na spec; executar falha pertinente. Implementar mínimo e obter GREEN. **Nenhuma autorização nova para alterar testes existentes está concedida neste prompt.** Se houver fixture que depende do intervalo antigo, informar arquivo/delta exatos; não mudar teste silenciosamente nem manter comportamento errado para passá-lo.

## Diagnóstico estrutural separado

Medir leituras por documento em cenários de 1/15/30/60 alunos e rodadas, distinguindo autenticação/autorização e listas de participantes/respostas. Entregar proposta técnica do Lote B para acabar com releituras integrais, sem implementá-la ainda. Não remover checagem de matrícula nem compartilhar projeção docente via cache; não cortar respostas históricas que rankings de equipe usam.

## Validar e devolver

Executar novos testes + regressões de Aula Gamificada e hook; ESLint --max-warnings=0 dos alterados; no frontend `NODE_USE_SYSTEM_CA=1 npm run build` e `npx --no-install vitest run --dir ../tests --maxWorkers=2 --passWithNoTests`; conferir hashes protegidos e git diff --check. Não rodar build e testes em paralelo se isso causar timeout por carga.

Salvar RED/GREEN/finais e medições em `docs/evidencias/2026-11-30-incidente-cota-jogos/`; conclusão em `docs/analises/2026-11-30-incidente-cota-jogos-conclusao.md`; atualizar specs/TASKS/TESTS_SPEC com estado real, pendências e limites. Sem instalação, dados reais, chamada IA, commit/push/deploy, ativação de cobrança ou migração. Entregar para revisão independente; não afirmar que quota já consumida foi recuperada por mudança de código.
