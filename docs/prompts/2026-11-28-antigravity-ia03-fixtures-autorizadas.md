# Antigravity — adaptação autorizada de 24 fixtures do Pacote A

Projeto `/Users/kelsopalheta/Developer/RotinaDocente`. Ler AGENTS aplicáveis.

## Autorização expressa recebida

Usuário respondeu **“Autorizar somente as 24 fixtures”** à pergunta: adaptar apenas fixtures de autenticação, sessão e headers dos 24 arquivos da seção3 de `docs/analises/2026-11-27-ia03-pacote-a-conclusao.md`, mantendo todas as verificações de domínio, notas, payloads, limites e interface.

Autorização refere-se a este lote de testes; não autoriza alterar implementação, relaxar segurança, mudar expectativas/asserções de domínio, abrir IA-03 ou publicar. As cinco falhas da revisão anterior foram corrigidas e as reproduções passaram. Código do pacote segue sob revisão final de regressão após esta adaptação.

## Escopo concreto

- Lista fechada de arquivos: `docs/evidencias/2026-11-28-ia03-fixtures/arquivos-autorizados.json`.
- Instruções por fixture na seção3 de `docs/analises/2026-11-27-ia03-pacote-a-conclusao.md`.
- Baseline anterior a esta autorização: `docs/evidencias/2026-11-28-ia03-fixtures/baseline-assertivas.json`.
- Verificador: `node docs/evidencias/2026-11-28-ia03-fixtures/verificar-assertivas.cjs`.

**Não sobrescrever o baseline.** O verificador compara AST normalizada das cadeias `expect`, além de hashes de arquivo; não é prova completa de equivalência, mas detecta alteração de asserções. A revisão também conferirá setup, identidade mockada e ausência de bypass. Não remover/fingir execução do verificador para obter aprovação.

## Executar agora

1. Adaptar só autenticação/origem/headers/sessão/conta nas fixtures listadas. Mockar verificadores com identidade docente sintética explicitamente vinculada ao Bearer esperado. Não aceitar token inválido indiscriminadamente quando o cenário verifica rejeição.
2. Preservar cenários sem chave, sem sessão, erro de rota/provedor, limites e payloads; a autenticação simulada não deve transformar cenário negativo em positivo. Fixtures client-side usam principal/namespace e chave fictícios da mesma conta. Restaurar mocks e sessão ao final, sem contaminar próximos testes.
3. Manter todas as asserções originais. Não substituir toEqual por objectContaining, afrouxar regex, mudar valores esperados, remover expectativas, adicionar skip/todo ou excluir caso.
4. Quando houver conflito não resolvido por setup exclusivamente de autenticação, interromper apenas esse ajuste e informar arquivo/cenário/causa; não estender autorização por conta própria.
5. Executar arquivos focados por grupo. Depois rodar verificador de asserções e suíte completa do projeto (`cd frontend && npm test`). Não rodar chamadas reais a Google/Django externo: identidade e LLM controlados nos testes.
6. Verificar diff dos 24 arquivos e demonstrar ausência de alterações de implementação por este lote. Nenhum `.env`, chave real ou dado de aluno deve entrar em fixture ou relatório.
7. Atualizar TASKS, TESTS_SPEC e relatório/evidências com resultado completo, casos pendentes e limites. Não afirmar sucesso com falhas conhecidas. Lint/build só se alguma alteração além de testes/documentos for explicitamente autorizada depois; implementação já tinha validação de build relatada e esta etapa não deve modificá-la.

## Entrega

Retornar lista de fixtures adaptadas, resultado do verificador, contagens da suíte completa e qualquer divergência. Sem commit/push/deploy, nova dependência, migração, Pacote B ou abertura do gate IA-03. O chat fará revisão final antes de declarar o Pacote A concluído.
