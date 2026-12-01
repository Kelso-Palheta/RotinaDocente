# Evidências do Lote B

Resultado local, 01/12/2026. Relatório completo: `docs/analises/2026-12-01-aula-gamificada-lote-b-conclusao.md`.

- TDD: domínio, adaptador readOnly, bootstrap/concorrência, entrada, corrupção/memória e reparo tiveram Red/Green registrados nos logs locais ignorados pelo Git.
- 154 equivalências multimodais por fase/grupo, comparando DTO de ambos papéis ao legado. Nenhuma regra de nota alterada.
- 3 testes com SDK Admin/emulador: readOnly real, respostas concorrentes/replay e regras negando acesso direto. Carga de 30 simultâneos: 30 confirmados, 119 tentativas, 18.488 ms totais, p95 18.294 ms. Emulador não representa capacidade/latência de produção.
- Suíte: 3.005 aprovados, 14 ignorados, zero falhas; 611 arquivos aprovados, 6 ignorados. Três testes ignorados no processo sem host correspondem ao emulador executado separadamente.
- Lint alterados com zero avisos; diff whitespace limpo. Build final após reparo: Next 51/51, exit 0 (`build-entrega.log`).
- `protegidos-ast.json`: 625 testes antigos e 6 fontes protegidas intactos. Exceção de medição autorizada: preparação/custos/contador; fixture funcional, 16 chamadas de serviço e 3 assertivas de autenticação/autorização com AST idêntico.
- `matriz-mutacoes.md`: ramos de escrita atendidos. Matriz e orçamento em logs `medicao-v2.log`, `custo-v2.log`, `orcamento-completo.log`.
- Sem dependências novas, alteração de regras/billing, dados reais, migração em massa ou publicação. Pendentes: aprovação de publicação específica e homologação com usuários reais, contenção e frequência/transporte para aulas longas.
