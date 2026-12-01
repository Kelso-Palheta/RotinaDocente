# Publicação consolidada — 30/11/2026

Status: publicação autorizada pelo usuário; preparação concluída, execução em andamento.

## Escopo
Publicar todas as mudanças locais acumuladas: segurança/autenticação/notas privadas, camada universal de IA e confirmações de revisão, importações locais, planejamento/estúdios e recursos visuais, jogos/portal/avaliação remota/gestão de salas, testes, specs e documentação. Preservar gates desabilitados e funcionalidades ainda apenas especificadas. Não ativar cobrança, Storage, serviços pagos nem executar migrações.

Repositório: Kelso-Palheta/RotinaDocente, branch de trabalho codex/estudio-pedagogico, destino principal master. Site Vercel rotinadocente (raiz frontend); alias principal https://rotinadocente.vercel.app. Projeto Firebase dashboard-gestao-notas.

## Validação prévia
- Suíte completa final do checkout: 2790 aprovados, 11 ignorados, zero falhas; build 50/50 aprovado.
- Manifesto de fontes do lote final conferido: 16/16 hashes inalterados.
- Varredura das alterações textuais por formatos conhecidos de chaves privadas/tokens: nenhuma ocorrência; arquivos de ambiente/credenciais ignorados pelo Git.
- Emulador local: 7 testes de isolamento de identidade/índice/notas e 5 regressões de atividades aprovados com as regras atuais, sem dados reais.
- Revisões independentes e evidências dos lotes preservadas. Lint do último lote: zero erros, um aviso preexistente de dependências de useMemo em PrepararSala.

## Sequência
Commit/push do conjunto validado, publicação Vercel, verificação dos aliases e rotas públicas/negação de acesso anônimo; depois publicar somente regras Firestore compatíveis com o novo BFF. Sem alteração de índices ou dados. Registrar IDs/commit/status e resultado das verificações.

## Pendências mantidas
Cota Firestore/Lote B estrutural e capacidade de turma real; Firebase Storage/imagens adaptadas; gates IA e funcionalidades explicitamente pendentes no TASKS. Publicar código não ativa gates nem resolve quotas. Autenticação real dos usuários pode exigir novo login após as correções de sessão.

Rollback da aplicação: deployment anterior https://rotinadocente-jj490q63q-kelso-palhetas-projects.vercel.app (dpl_72PpiNaqwThmPQjiKrDxeZ3z6yVN). Regras versionadas pelo Firebase; coordenar qualquer rollback com o BFF correspondente.
