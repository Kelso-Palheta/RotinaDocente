# Jogos avaliativos integrados e ciclo de salas

Status: implementado e validado localmente em 30/11/2026; publicação/homologação em produção pendentes.

## Contrato aprovado
- Atividades do portal incluem jogos avaliativos das turmas e matrículas atualmente ativas. O acesso usa sessão do aluno, nunca apenas código/link. Pendentes incluem jogos ao vivo e remotos abertos; realizadas incluem participação concluída; encerradas incluem prazo vencido, fechamento e arquivamento com participação.
- Aplicação `ao_vivo` é padrão compatível com salas antigas. Aplicação `remota` exige finalidade avaliativa, formato individual e prazo futuro. Cada aluno tem rodada, presença, recibos e conclusão próprios, duráveis; nenhum comando docente é necessário para responder/avançar. Prazo é absoluto e validado no servidor. Uma tentativa por aplicação; retomada preserva respostas; avanço exige resposta concluída e é idempotente. Não há revelação de gabarito/nota antes da publicação docente.
- Remoto reutiliza Quiz (incluindo plataforma/Resgate), Memória, Associação, Ordenação, Heróis, Natação e Acerte ou Perde objetivo. Equipes/Tabuleiro e respostas abertas continuam ao vivo: dependem de turnos coletivos ou correção manual por rodada. Interface e servidor validam a compatibilidade.
- Reiniciar cria outra sala/código com questões congeladas e participantes zerados. Origem é encerrada e arquivada na mesma transação; resultados, recibos, versões e notas anteriores permanecem. Nova avaliação não herda coluna do Diário da origem. Retentativa HTTP retorna o mesmo novo código. Não reutilizar requisições antigas nem aceitar respostas na origem encerrada.
- Excluir da lista arquiva a sala e encerra novas respostas. Preserva histórico e notas; confirmação explícita informa o efeito. Não apagar fisicamente dados avaliativos.
- Relatório, revisão, publicação e sincronização usam os fluxos existentes. Conclusão individual não publica nota automaticamente. Ao encerrar aplicação remota, todas as questões contam no relatório, inclusive para quem não concluiu.
- Sem migração, dependência nova, IA externa ou alteração de regras de notas. Preservar contenção de cota e isolamento de contas. Testes existentes intocados.

## Aceite
Novos testes: acesso cruzado/revogação, vínculo vigente, pendentes sem data, conclusão/prazo, progresso independente, duplicação de comandos, retorno de recibo, ausência de segredos, compatibilidade, congelamento/reinício, arquivamento e preservação de notas; HTTP e interface. Rodar regressões de jogos/portal e suíte completa, lint/build.

## Correções da revisão independente
- Arquivar/reiniciar Acerte ou Perde exige corrigir todas as respostas abertas pendentes antes da operação; a rejeição não altera sala nem impede correção/retry.
- Natação remota apresenta um percurso pessoal de etapas concluídas, explicitamente identificado como participação. Pontuação privada não determina a raia pública antes da publicação. Cálculo acadêmico/pontuação por acertos continuam intactos no relatório.

## Validação final
47 testes novos em seis arquivos; suíte completa: 597 arquivos aprovados, 5 ignorados; 2790 testes aprovados, 11 ignorados, zero falhas (145,17 s). Build 50/50 aprovado. Lint sem erros, com um aviso preexistente em PrepararSala. Revisão independente: dois P2 corrigidos e reavaliados, sem novo P1/P2 nos ajustes. Evidências em `docs/evidencias/2026-11-30-jogos-atividades/`.

Publicação consolidada de 30/11/2026 concluída: código 3703a55 em produção, Vercel READY e regras Firestore publicadas; smoke público 10/10. Homologação autenticada real/capacidade de turma continuam pendentes. Registro em `docs/analises/2026-11-30-publicacao-consolidada.md`.

## Histórico de aplicações arquivadas — 04/12/2026
- Portal separa jogos com `arquivada: true` em aba Histórico, independentemente da categoria anterior. Pendentes, realizadas e encerradas mantêm apenas aplicações não arquivadas.
- Cada card histórico identifica “Aplicação arquivada” e data/hora de criação em America/Belem (não confundir com prazo); legado sem data informa “Data de criação indisponível”.
- Preservar acesso à participação e ao resultado publicado. Histórico parcial usa “Ver participação”, nunca convite para jogar.
- DTO acrescenta apenas indicador de arquivamento quando verdadeiro; nenhuma gravação, exclusão, migração, alteração de respostas, notas ou publicação.
