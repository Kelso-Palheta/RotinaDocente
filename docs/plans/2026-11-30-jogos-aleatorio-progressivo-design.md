# Jogos — Aleatório progressivo: desenho

Pedido registrado em `specs/JOGOS_SELECAO_PROGRESSIVA_SPEC.md`. Ainda não implementado; preparar integração separada da proteção de correções IA.

Experiência proposta: escolher jogo → disciplina → tema/origem → Fácil/Médio/Difícil/**Aleatório progressivo** → quantidade ou **Usar todas** → conferir composição → iniciar. No progressivo, sortear dentro dos níveis e avançar globalmente de fácil a difícil, preservando snapshot/retomada.

Para seis questões e banco suficiente: 3 fáceis, 2 médias e 1 difícil. Para “Usar todas”, composição real do banco sem cotas, sem repetição ou corte oculto. Ampliar fases/rodadas conforme quantidade, com última fase parcial válida e carregamento por trechos; manter partidas curtas e formatos próprios de cada jogo.

Escopo técnico deve contemplar catálogo agregado por origem autorizada, algoritmo puro compartilhado, contratos do serviço/API, sessões/fases, criação em sala e UI individual, projeções seguras e testes de limites/retomada. Não resolver apenas adicionando uma opção ao select. Preservar sessões históricas e escolhas manuais; não usar IA ou alterar pontuação/notas.

Antes de execução pelo Antigravity, produzir plano de arquivos/TDD e listar testes antigos que exigiriam adaptação com autorização específica. Lote de segurança atual continua independente.
