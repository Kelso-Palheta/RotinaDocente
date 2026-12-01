# Antigravity — corrigir bloqueio da revisão B2.1

Leia `docs/analises/2026-11-28-ia03-b2-1-revisao.md` e a spec B2 antes de alterar código.

Corrigir exclusivamente o controle de operação em `frontend/src/app/adaptacoes/page.js`: trocar Adaptar/Criar durante envio invalida a operação, mas o `finally` não limpa `gerando` e a mensagem. O botão permanece bloqueado. Manter descarte de respostas antigas, isolamento de contas, snapshot revisado e prevenção de duplo envio. Operação antiga não pode liberar uma nova nem aplicar resultado a outro contexto.

Teste independente já existe: `tests/unit/components/RevisaoConteudoB2Independente.test.jsx` (1 falha reproduzida, 1 aprovado). Não alterar o teste para esconder o problema. Conferir também os outros eventos que invalidam operação: aluno, arquivo, atividade e conta. Adicionar cenários novos quando necessário, sem editar testes existentes.

Reexecutar reprodução, os 11 testes B2.1 e regressões relevantes; lint e build do delta. Os seis arquivos de testes legados com 15 falhas de contrato continuam sem autorização para edição: manter intactos e relatar separadamente. Não afrouxar exigência de revisão da rota de adaptações para fazê-los passar.

Não mudar pontuação, persistência, contrato clínico B1, autenticação, gate, APIs/provedores ou implementar B2.2/B3/C. Sem chamadas reais de IA, dependências novas, commit/push/deploy. Atualizar conclusão/TASKS com evidências; retornar para revisão independente antes de solicitar adaptação dos testes antigos.
