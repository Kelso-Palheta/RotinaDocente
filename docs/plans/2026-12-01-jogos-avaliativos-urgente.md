# Jogos avaliativos urgentes — Implementation Plan

**Goal:** restabelecer percurso confiável de avaliação e notas antes do encerramento do ano.
**Architecture:** reaproveitar Quiz/Heróis/relatório/sincronização existentes; preservar Lote B e separar correção operacional P0 de edição avançada P1. Contrato: `specs/JOGOS_AVALIATIVOS_URGENTE_SPEC.md`.
**Tech Stack:** React/Next/Firebase/Vitest existentes; sem dependências novas.

1. Registrar baseline/hashes do checkout atual, incluindo alterações locais do Lote B. Reproduzir quatro incidentes relatados com duas turmas sintéticas. Guardar estados/rede sem tokens ou nomes reais; confirmar build publicado versus local.
2. Criar testes Red para experiência do quiz, reset da plataforma e Heróis. Corrigir seleção de experiência/ciclo de vida/estado assíncrono conforme causa demonstrada. Medir clique→envio→recibo→avanço; não esconder latência com resposta falsa ou gabarito local.
3. Criar integração Red para atividade e nota no Diário (duas turmas/bimestres, fechamento, prévia/commit, reload e conflito local). Corrigir orquestração e status da UI mantendo confirmação/revisão e acesso.
4. Disponibilizar relatório parcial/final reutilizando DTO/exportação existentes e medir custo. Não carregar histórico em polling. Testar permissões e diferenciação de pontos/nota/pendências.
5. Validar cota do fluxo completo com Lote B e múltiplos clientes, filas/retries e abas ocultas. Ajustar estratégia sem afrouxar autorização ou ressuscitar custo quadrático; apresentar orçamento compartilhado e limites reais.
6. Entregar P0 isolado e revisável com evidências antes de ampliar editor. Em P1, implementar edição validada por estado/revisão e nova aplicação para mudanças incompatíveis; testar preservação de todas as respostas/notas.
7. Atualizar specs/API/banco/TASKS/testes/relatório, executar focados, emulador, suíte completa, lint e build sequencialmente. Devolver para revisão independente. Nenhum commit/push/deploy/billing pelo executor externo sem repasse de publicação específico.
