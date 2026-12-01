# Antigravity — B3.2a: corrigir seleção e nascimento manual

Leia `docs/analises/2026-11-28-ia03-b3-2a-revisao.md`, spec B3.2 e AGENTS.

Reprodução independente já existe e falha nos dois casos: `tests/unit/importacao_alunos_b32_revisao.test.js`. Não alterar esse arquivo nem outros testes existentes.

1. Preservar deseleção/seleção explícita dos candidatos quando editar, adicionar ou remover outro candidato. Hoje alternar seleção não persiste a escolha usada no recálculo e um candidato desmarcado reaparece no payload. Não resolver selecionando todos novamente ou relaxando deduplicação/já cadastrados. Confirmação geral continua invalidada por edição.
2. Validar dia/mês no caminho ddMM das novas entradas manuais e impedir nascimento impossível no payload. Hoje `3213` passa pela regex. Informar erro/correção/remoção de data sem inventar valor. Preservar dias/meses válidos, inclusive 29/02 no contrato ddMM. Não reescrever `importXlsx.js`, datas antigas ou regras de login.

Principal arquivo: `frontend/src/dominio/diario/importacaoAlunosLocal.js`; ajustar apresentação apenas se necessário para feedback de validação. Adicionar testes novos para deseleção após editar/remover/adicionar, rechecagem explícita, datas ddMM inválidas/válidas e edição manual; preservar as reproduções e os 16 testes entregues. Registrar RED/GREEN, regressões de importação/Diário/acessos/notas e suíte completa, lint/build.

Sem notas B3.2b, ativação global B3.3/C, mudanças de persistência, autenticação, helpers legados, gate, novas dependências, dados reais, IA real ou commit/push/deploy. Atualizar conclusão/TASKS e retornar para revisão independente.
