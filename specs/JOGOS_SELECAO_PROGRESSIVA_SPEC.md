# Aula Gamificada — Seleção aleatória progressiva

30/11/2026. **Requisito registrado; desenho proposto, ainda não implementado.** Solicitação do usuário: acrescentar modo que reúna dificuldades do mesmo tema e permita partidas maiores, com progressão. Manter separado do lote IA-03 B3.3b4a de proteção de notas; não misturar implementações ou evidências.

## Comportamento proposto

1. Preservar Fácil, Médio e Difícil; acrescentar **Aleatório progressivo** na configuração. Esse modo é uma estratégia de seleção, não uma quarta dificuldade pedagógica das questões. O banco continua usando `facil|medio|dificil`.
2. No modo novo, reunir todas as questões elegíveis do conteúdo/tema escolhido, dentro da mesma origem autorizada (professor/turma), disciplina e modalidade compatível. Não misturar automaticamente bancos de professores, turmas, conteúdos ou versões de origem. Autorizações continuam verificadas no servidor.
3. Oferecer **Usar todas as questões disponíveis** e escolha de quantidade menor. Mostrar total e composição reais antes de iniciar: por exemplo, “18 questões: 8 fáceis, 6 médias e 4 difíceis”. Se pedir mais que o banco, explicar a quantidade disponível; não duplicar, inventar ou importar itens de outro tema.
4. Em quantidade limitada, favorecer distribuição aproximada de 50% fáceis, 33% médias e 17% difíceis, com arredondamento determinístico de cotas e redistribuição quando faltar algum nível. Exemplo de seis questões com disponibilidade suficiente: **3 fáceis, 2 médias, 1 difícil**. Não impor essa proporção quando “Usar todas” estiver ativo: a composição será a real do banco. O exemplo de “3 fáceis e 3 médias” também é válido quando não houver difíceis ou quando todas as seis disponíveis tiverem essa composição.
5. Sortear itens sem reposição **dentro de cada nível**, selecionar cotas e ordenar a jornada do fácil para o médio e o difícil. O sorteio varia as questões/ordem internas; dificuldade não cresce aleatoriamente nem reinicia a cada fase. Para a mesma sessão, ordem e snapshot permanecem estáveis ao retomar/recarregar.
6. Ausência de um nível não bloqueia a partida: usar níveis existentes e informar a composição. Nunca repetir questão para preencher uma cota. Cada questão conserva dificuldade original no histórico; a sessão é identificada pelo modo misto, sem rotulá-la falsamente como “fácil”.
7. Na plataforma, distribuir o conjunto selecionado pelas fases e estrelas/desafios existentes, mantendo uma pergunta por evento e progressão global. O desenho de “Usar todas” precisa permitir quantidade de fases suficiente para o banco escolhido, sem cortar silenciosamente em 24 questões/6 fases. Preservar as opções curtas atuais. Percursos extensos devem ser carregados/renderizados por trechos; questões excedentes não podem sumir por arredondamento da última fase. Não criar estrelas sem pergunta ou repetir pergunta para completar o mapa.
8. Nos demais jogos, adaptar rodadas/desafios à quantidade selecionada, preservando regras da modalidade, pontuação e compatibilidade dos formatos. Não misturar múltipla escolha com pares/ordenação onde não forem suportados. Remover apenas tetos artificiais que impeçam esse modo; limites reais de segurança/armazenamento precisam ser medidos, documentados e comunicados antes de iniciar, nunca contornados.
9. Salas do professor também recebem a estratégia de preenchimento/sugestão progressiva do tema, preservando seleção manual e revisão antes de criar. Snapshot da sala mantém ordem escolhida e questões congeladas. Revisão autônoma usa o mesmo algoritmo puro de seleção, aplicado sobre o conjunto autorizado pelo respectivo servidor.
10. Sem consumo de IA para sortear/progredir. Não alterar notas do boletim, fórmulas de desempenho ou pontuação por introduzir o modo. Histórico e sessões antigas continuam legíveis/reproduzíveis; nova configuração entra na assinatura de idempotência e na retomada para não confundir sessão fixa com progressiva.

## Evidência atual e integração a planejar

- `frontend/src/components/revisao-autonoma/RevisaoAutonoma.jsx`: candidatos e origem são filtrados/chaveados por dificuldade única; contador de desafios também aplica teto 10. Agregar somente origens equivalentes, sem dificuldade na identidade agregada, preservando identificação de origem real.
- `frontend/src/aplicacao/revisao-autonoma/RevisaoAutonomaService.js`: `criarSessao` exige dificuldade, filtra igualdade, sorteia e corta por quantidade; assinatura de requisição contém dificuldade. Alteração precisa ser contratada na API/serviço, não somente no select.
- `sessaoV2.js`/`sessaoJogos.js` e domínio de plataforma: avaliar capacidade/fases, projeções públicas e retomada antes de ampliar percurso. Gabaritos continuam exclusivamente no lado autorizado do servidor.
- `frontend/src/components/aula-gamificada/PrepararSala.jsx`: salas já permitem escolher manualmente questões com dificuldades diferentes; adicionar conveniência de seleção progressiva, sem substituir a liberdade existente.

## Decisões de desenho

Alternativas consideradas: mistura totalmente embaralhada (variedade sem crescimento garantido); sorteio de uma única dificuldade por partida (mantém a limitação relatada); **sorteio por nível com progressão global**, recomendado por atender ao pedido e preservar previsibilidade pedagógica. Proporções são sugestão para partidas limitadas; “Usar todas” aproveita o banco inteiro elegível.

Separar configuração de estratégia (`fixa|progressiva`) da dificuldade da questão. Nome exato do novo campo/versão de sessão será definido na especificação técnica após mapear consumidores e testes; não gravar `aleatorio` como valor da dificuldade de uma questão nem fazer migração destrutiva.

## Aceite a detalhar em TDD antes de implementação

- Sorteio puro e testável com fonte aleatória injetável: sem repetição, sem mutar banco, cotas/arredondamento corretos para quantidades pequenas, redistribuição, níveis ausentes e total exato.
- “Usar todas” cobre exatamente o conjunto elegível e não corta em 10/24; fases/eventos consomem cada questão uma vez, inclusive última fase parcial; progressão entre fases nunca retorna involuntariamente a nível anterior.
- Mesmo tema em professores/turmas distintos não mistura origem; servidor rejeita tentativa de acessar banco alheio. Somente revisadas/liberadas e formatos compatíveis entram.
- Fácil/Médio/Difícil existentes continuam iguais; manual em sala preservado; partidas antigas e idempotência/retomada não quebram.
- Metadados de composição reais na UI, retomada estável, responsividade, acessibilidade e ausência de gabarito em projeção pública antes de responder.
- Quantidade selecionada, acertos/erros, estrelas, avanço e histórico coerentes com as regras atuais; sem regressão de notas.

Próximo passo: desenho técnico e plano de implementação com contratos/testes específicos para servidor, catálogo e capacidade das modalidades. Identificar antes quaisquer testes existentes com limites fixos; solicitar autorização delimitada para adaptação, preservando suas demais verificações. Nenhuma autorização de testes de segurança se estende a este novo recurso. Sem código, dependências, migração ou publicação nesta rodada.


## Atualização02/12/2026 — pedido reiterado no Revisar sozinho
O usuário confirmou por print a ausência da opção e reiterou o requisito. O rótulo proposto ao aluno passa a **Todos os níveis · progressivo**, correspondente à estratégia aleatória progressiva descrita acima. Continua não implementado; liberação das54 questões em produção não altera o filtro de dificuldade única. Priorizar este fluxo no loteA do plano `docs/plans/2026-12-02-questoes-multijogo-progressivo.md`, separado da adaptação automática de formatos (loteB). Salas mantêm seleção manual mista e sua conveniência progressiva permanece no roadmap original, sem ser declarada concluída pelo loteA.
Repasse integrado: `docs/prompts/2026-12-02-antigravity-questoes-multijogo-progressivo.md`.
