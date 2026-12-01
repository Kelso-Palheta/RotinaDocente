# Consumo — acesso do proprietário e extensão por usuário

Data: 01/12/2026.

## Diagnóstico e correção operacional
A API recusava a conta do proprietário porque seu registro Firebase Auth contém e-mail não verificado e a allowlist de UIDs administrativos estava ausente na configuração de produção. Consulta administrativa ao Firebase Auth confirmou identidade, conta ativa e provedores Google/password. Não se usou perfil mutável do aplicativo como prova de administração.

Configurado `CONSUMO_ADMIN_UIDS` exclusivamente em produção para o UID dessa conta confirmada. O identificador completo permanece na configuração administrativa, sem credenciais ou allowlist no navegador. Nenhum e-mail foi artificialmente verificado; professores/alunos não receberam acesso. IAM, faturamento, banco e Storage não foram alterados.

Republicado via `vercel redeploy` o deployment estável anterior `dpl_BRZ5XaPcMjaZnu1ohXvMkz8NoBQ9`, sem enviar a árvore local. Novo deployment `dpl_CyHwuhtsDG4vL48SoNML24ixgQDX`, estado **READY**, alias `https://rotinadocente.vercel.app`. Metadados Vercel confirmam o mesmo commit estável `8bd8685a7ca04cc48bbb5d05d6ef90d45a3d7e51` em ambos. Correções locais dos jogos continuam fora desta publicação.

## Evidência
- `npm test -- consumo_admin ConsumoAdmin`: 8 arquivos, 32 testes aprovados. Inclui autorização por UID explícito, recusa de e-mail não verificado sem allowlist, sessão inválida e perfil forjado. Nenhum teste antigo alterado nesta tarefa.
- Rebuild remoto concluído READY. Não houve alteração de código-fonte nesta correção de configuração; não se declara aprovação da árvore local dos jogos nem uma nova execução de toda a suíte.
- Smoke em produção: página `/admin/consumo` HTTP 200, somente shell; API sem token e com token inválido HTTP 401, `Cache-Control: private, no-store`. Nenhuma métrica exposta sem autenticação.
- `git diff --check` sem erros. Primeira consulta autenticada com a sessão real do proprietário **ainda depende de confirmação**; nenhum login foi impersonado para este teste.

## Extensão solicitada: por usuário
Ainda não implementada. Contrato em `specs/CONSUMO_POR_USUARIO_SPEC.md`; plano em `docs/plans/2026-12-01-consumo-por-usuario.md`; prompt pronto em `docs/prompts/2026-12-01-antigravity-consumo-por-usuario.md`.

O pedido permite identidade técnica mínima na nova telemetria, mantendo conteúdo e segredos excluídos. Usar ator validado e responsável separados, contexto concorrente isolado, agregação em Logging e acesso exclusivamente administrativo. Preservar totais Google e estimativas locais separados. Sem reconstrução de gastos antigos por UID ou custo exato em reais.

## Pendências
1. Proprietário atualizar a página e confirmar carregamento autenticado das métricas. Caso permaneça 403, conferir qual UID está efetivamente autenticado, sem relaxar autorização.
2. Alinhar botão Dashboard ao acesso por UID: atualmente depende de e-mail verificado; URL direta é o caminho disponível nesta correção operacional.
3. Antigravity/DeepSeek implementar extensão conforme prompt, sem envio externo automático; revisão independente antes de publicar.
4. Preservar pendências dos jogos descritas em `2026-12-01-jogos-avaliativos-urgente-revisao.md`, Lote B, filtros, Storage do Estúdio e imagens adaptadas. Este ajuste não resolve nem publica esses lotes.
