# Publicação — revisão progressiva e concorrência dos jogos

02/12/2026. **Publicado em produção**, expressamente autorizado pelo usuário após aprovação técnica de R1/R2/R3 e R-C1. A autorização permite publicar mantendo a homologação autenticada390px/rede lenta como acompanhamento pendente.

Escopo: Todos os níveis · progressivo, quantidade/usarTodas e fases parciais na revisão autônoma; recebimento privado das respostas ao vivo e consolidação incremental da rodada atual, sem releitura crescente do histórico. Pontos/recibos/autorização preservados. Adaptação automática multijogo não implementada neste lote.

Evidências da revisão:3095 testes aprovados/18 ignorados,14 testes em9 arquivos de emulador aprovados separadamente, build/lint/diffcheck aprovados. Antes desta publicação,33 testes dirigidos em5 arquivos reexecutados e aprovados; código aprovado preservado, sem repetir suíte integral sem mudança de implementação. Scan de71 arquivos por padrões de chave privada/token sem achado. Manifesto e evidências em `docs/evidencias/2026-12-02-publicacao-progressivo-concorrencia/`.

Não há alteração de billing, IAM, regras de produção, dependências, migração manual ou dados reais. Nenhuma sala/nota real deve ser alterada para validar o deploy. Após produção READY, verificar páginas públicas, APIs privadas sem sessão e correspondência do commit, sem simular homologação autenticada que não ocorreu.

## Liberação confirmada

- Commit de implementação `eba4f07a78e402cd97517a74176126e5e2ed2e45`, enviado atomicamente a `origin/master` e `origin/codex/estudio-pedagogico`, sem reescrever histórico.
- Vercel `dpl_EHuEN6FdFYp6aKiC4dyhnauoH2fP`, alvo production, **READY**. URL da revisão: `https://rotinadocente-4dh52bwjz-kelso-palhetas-projects.vercel.app`. Metadados Git da listagem correspondem ao commit de implementação e branch master; inspeção do domínio confirmou o mesmo deployment.
- Alias: **https://rotinadocente.vercel.app**.
- Smoke público em02/12/2026: **10/10 aprovado**. Cinco páginas200; APIs privadas e token inválido401 com `private, no-store`. Nenhuma sessão autenticada, jogo, sala ou nota real alterada. Resultados em `smoke.json`; dados sanitizados do deployment em `deployment.json` no diretório de evidências desta publicação.

Atualização posterior deste registro é documental e não altera o código de produto aprovado. Smoke público não substitui homologação autenticada nem comprova fatura/consumo real.

Pendências mantidas: celular autenticado390px/rede lenta, observação de consumo real, adaptação automática multijogo e ativação futura do Firebase Storage do Estúdio (mantido local).
