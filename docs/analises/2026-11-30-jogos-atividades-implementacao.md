# Jogos avaliativos integrados — implementação

Status: implementação e validação local concluídas; publicação e homologação de produção pendentes. Execução local autorizada diretamente; sem delegação, dependências novas, migração ou deploy.

## Entrega
Portal com acesso direto ao jogo nas três abas existentes; aplicação remota individual com prazo, retomada e avanço pelo aluno; gestão de salas no catálogo/painel com confirmação de reinício e exclusão da lista. Reinício gera outro código e preserva aplicação anterior; arquivamento mantém registros e notas. Nova avaliação não herda a coluna de nota antiga.

Sete modalidades remotas: Quiz (incluindo experiências Plataforma/Resgate), Memória, Associação, Ordenação, Heróis, Natação, Acerte ou Perde objetivo. Equipes, Tabuleiro e respostas abertas continuam ao vivo. Uma tentativa por aplicação; nova aplicação permite refazer. Conclusão não publica nota automaticamente.

## Evidências
`docs/evidencias/2026-11-30-jogos-atividades/`: Red/Green de serviço, HTTP, interface, portal, proteção de histórico, modalidades e retry. 47 testes novos em seis arquivos. Nenhum teste preexistente alterado por esta tarefa. Validação final: 597 arquivos aprovados/5 ignorados, 2790 testes aprovados/11 ignorados/zero falhas, exit 0, 145,17 s. Build final aprovado, 50/50 páginas.

## Limites e pendências preservadas
- Publicação e homologação com uma turma real pendentes; não houve acesso a alunos reais ou Firebase de produção nesta implementação.
- Lote B estrutural de leituras continua separado e pendente; execução remota sem polling periódico não recupera cota já consumida nem certifica capacidade Spark para aulas ao vivo.
- Firebase Storage/imagens adaptadas e demais lotes IA continuam pendentes, conforme backlog existente.
- Checkout contém alterações anteriores extensas. Preservadas; sem incorporar/publicar outros lotes por esta entrega.

## Revisão independente
A revisão estática identificou dois P2: arquivamento que impediria corrigir respostas abertas pendentes e exposição indireta de acertos na Natação. Ambos corrigidos com reproduções novas Red/Green; revisor confirmou resolução e nenhum novo P1/P2 nos fixes. A revisão não executou testes nem validou concorrência real no Firestore. Build e suíte foram repetidos após os ajustes e aprovados.

Lint: zero erros; um aviso preexistente em PrepararSala (dependências de useMemo), já presente no HEAD anterior. Checkout preservado, sem dependências novas, migrações ou uso de dados reais.

## Execuções de validação
A rodada com build simultâneo apresentou sete timeouts em testes de interface (limite original de 5000 ms). Sem modificar testes ou ampliar limites, a suíte foi repetida integralmente com quatro workers e sem build concorrente. As duas execuções isoladas passaram; a última contém todos os 47 testes novos e os dois fixes da revisão. Build final também aprovado.

## Uso
[Abrir guia](2026-11-30-jogos-atividades-uso.md). Aula Game → Preparar Sala → Como aplicar → Remota. Arquivamento/reinício disponíveis na lista de salas e no painel docente.

## Publicação posterior
Em 30/11/2026, usuário autorizou e foi concluída a publicação consolidada: commit funcional 3703a55, Vercel READY em https://rotinadocente.vercel.app, regras Firestore atualizadas e smoke público 10/10. O status local descrito acima é histórico; homologação autenticada real e capacidade de cota continuam pendentes. Registro: `2026-11-30-publicacao-consolidada.md`.
