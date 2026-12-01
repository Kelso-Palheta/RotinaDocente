# Primeiras ideias — ramificação de plano de aula gamificado e novos jogos

Data: 24/11/2026 · Base: 15 materiais catalogados em `../README.md`

## 1. O padrão que se repete nos materiais

Quase todos seguem a mesma espinha:

**contexto → narrativa → missões/etapas → pontuação → níveis/recompensas → avaliação**

- O plano (`mat-06`) e os quatro exemplos (`mat-07`) trazem exatamente esses campos.
- As três matrizes (`mat-04`) transformam a espinha em **estruturas narrativas** com etapas obrigatórias.
- A matriz de avaliação (`mat-05`) fecha o ciclo com rubricas e níveis.
- Os comandos (`mat-01`) mostram como pedir isso à IA com contexto de turma.
- A abertura (`mat-02`, `mat-08`) entra antes da espinha: quebra-gelo e diagnóstico.
- O guia `mat-14` **cristaliza a espinha em 5 campos** (nome do desafio, problema central, fases, como ganhar pontos, níveis) e é o único que dá **tempo por fase**. É a formulação mais enxuta e a que deve servir de base.

Isso sugere uma ramificação natural em **três camadas**:

1. **Planejar** — gerar/organizar o plano (narrativa, etapas, pontuação, rubrica).
2. **Aquecer** — dinâmica curta de abertura/diagnóstico.
3. **Jogar** — partida ao vivo (o que o Aula Game já faz).

## 2. Inventário de mecânicas candidatas

### Aberturas e quebra-gelos (7–15 min)

| Mecânica | Origem | Formato | Potencial no produto |
|---|---|---|---|
| Roda do conhecimento com polling | mat-02 | Ao vivo, celular | Rodada de diagnóstico antes do conteúdo; já temos votação em quiz |
| Escape room | mat-02 | Grupos, enigmas encadeados | Novo jogo de progressão com códigos |
| Caça ao tesouro com QR | mat-02 | Presencial + celular | Modo híbrido; pistas fora da tela |
| Debate express | mat-02 | Dois grupos | Rodada argumentativa com rubrica |
| Vídeo interação | mat-02 | Vídeo + perguntas | Roteiro de vídeo gerado por IA (`mat-01`) |
| Histórias colaborativas | mat-02 | Escrita em grupo | Criação coletiva com avaliação |
| Simulação virtual | mat-02 | Simulador/VR | Longo prazo; alto custo |
| Mapa mental coletivo | mat-02 | Colaborativo | Fechamento de conteúdo |
| Bingo, quiz maluco, quem sou eu, pique-prompt, missão secreta, verdade ou mito, avatares, caça à curiosidade | mat-08 | Curtos, 7–15 min | Modo "aquecimento" com banco de dinâmicas |

### Estruturas narrativas (plano completo)

| Modelo | Foco | Estrutura | Quando usar |
|---|---|---|---|
| Operação de Resgate | Revisão, análise crítica | Decodificar → filtrar evidências → consolidar | Antes de prova, fechamento de unidade |
| Desafio dos Guardiões | Cooperação/competição | Equipes com identidade, desafios, métricas e ajudas | Trabalho em times, interdisciplinar |
| Jornada do Especialista | Progressão linear | Kick-off → marcos → debate → projeto → portfólio | Projetos de médio prazo, trilha sequencial |

### Avaliação formativa (mat-05)

- Indicadores: **participação ativa**, **colaboração**, **rigor/entrega**.
- Níveis: Bronze (<20), Prata (20–34), Ouro (≥35).
- Regra de privacidade: ranking **sem nomes**, usando IDs — já alinhado ao cuidado atual do módulo.
- Pontuação automática por planilha — candidato a painel docente.

### IA com intencionalidade (mat-03 + mat-01)

- Método **CLASSE**: Contexto, Logro, Audiência, Saída, Situação/suporte, Especificações.
- Revisão obrigatória: exatidão, adequação, tempo, recursos, inclusão, privacidade.
- Comandos prontos por formato: tabuleiro impresso, quiz em PPT, roteiro de vídeo, RPG com professor-mestre.

## 3. Como isso conversa com o Aula Game atual

| Já existe | O material acrescenta |
|---|---|
| Banco de questões + geração IA + revisão docente | Prompt estruturado por CLASSE e revisão pedagógica explícita |
| Sala ao vivo com modalidades (quiz, equipes, memória, associação, ordenação, heróis, tabuleiro) | Regras narrativas (Guardiões/Resgate/Jornada) e identidade de equipe |
| Ranking e pontuação por rodada | Rubricas formativas e níveis Bronze/Prata/Ouro, sem expor nomes |
| Revisão autônoma | Aberturas/diagnóstico e fechamento (mapa mental, debate) |
| Projeção/telão | Roteiro de imersão em vídeo antes do jogo |

## 4. Dois sistemas de pontuação — não misturar

Os materiais novos (`mat-09`, `mat-10`) deixam claro que existem **duas coisas diferentes** com o mesmo nome "pontuação":

| | Pontuação de jogo | Rubrica formativa |
|---|---|---|
| Quem gera | Automática, pela sala ao vivo | Professor, manualmente |
| Base | Acerto, tempo, sequência, rodada | Participação, colaboração, rigor científico |
| Escala | Pontos por rodada/partida | 0–10 por métrica + bônus 0–5 |
| Uso | Ranking da partida, feedback imediato | Nível de desenvolvimento, feedback formativo |
| Persistência | Estado da sala (efêmero por rodada) | Registro por estudante ao longo do tempo |

Consequências de projeto:

- **Não** converter pontos de jogo em nota automaticamente. A rubrica é entrada humana.
- O "Nível" (Bronze/Prata/Ouro) pertence à rubrica, não ao placar da rodada.
- O ranking público continua **sem nomes** (código/ID), como já ocorre no módulo.
- A rubrica precisa de **histórico por estudante**, algo que o estado da sala não guarda hoje.

## 5. Régua de níveis — o `mat-14` resolve

| Fonte | Bronze | Prata | Ouro | Máximo da escala | Coerente? |
|---|---|---|---|---|---|
| `mat-09` (exemplo) | 15 pts | — | 29 pts | 30 por atividade | Não |
| `mat-05` / `mat-10` | < 20 | 20–34 | ≥ 35 | 35 (3×10 + bônus 5) | Só no 100% |
| **`mat-14`** | **0–25** | **26–35** | **36–40** | **40 (4×10)** | **Sim** |

Problemas das duas primeiras:

1. **A régua não cabe na escala.** Em `mat-09` o máximo é 30, então "Ouro ≥ 35" é inalcançável. Em `mat-10` o máximo é exatamente 35, então Ouro exige 10+10+10 e bônus cheio — nota perfeita.
2. **Prata vira o teto real.** Com "≥ 35" só no 100%, quase todo desempenho forte cai em Prata (20–34), o que esvazia o nível superior.
3. **O exemplo de `mat-09` contradiz a régua.** 29 pontos aparece como Ouro, mas pela régua de `mat-10` seria Prata.

**Por que o `mat-14` funciona:** quatro critérios de 10 pontos dão máximo 40. Os cortes ocupam a faixa inteira — Ouro a partir de 36 exige 90%, alcançável sem perfeição; Prata (26–35) cobre desempenho bom; Bronze (0–25) cobre o resto. É a única régua proporcional entre os materiais.

Ressalva de conteúdo: no `mat-14`, três dos quatro critérios são socioemocionais (equipe, criatividade, apresentação) e só **acertos** mede domínio do conteúdo. Como rubrica formativa, tudo bem; como nota, pesaria 75% em soft skills.

Recomendação: **adotar a régua do `mat-14`** (ou o equivalente percentual 0–25 / 26–35 / 36–40 → < 65% / 65–89% / ≥ 90%) e tratar os cortes como configuráveis por escola.

## 6. Biblioteca de prompts: atalho, não especificação

`mat-11` traz comandos de uma linha ("Crie um quiz com 5 perguntas sobre X"). São úteis como **botões de preset**, mas produzem resultados genéricos porque não carregam contexto. O caminho é:

1. O preset define o **tipo** de saída (quiz, missão, narrativa, plano).
2. O sistema preenche o restante no formato **CLASSE** de `mat-03`: contexto da turma, objetivo/BNCC, série, tempo, recursos, restrições e formato de saída.
3. A revisão docente continua obrigatória antes de salvar.

Isso evita que o professor copie prompts soltos e receba material fora da realidade da turma.

### O catálogo real existe (`mat-15`)

A biblioteca do `mat-03` foi encontrada online: 100 prompts nomeados, em 10 categorias. O índice já funciona como **lista de funcionalidades** do gerador:

| Categoria | O que revela |
|---|---|
| Planejamento (01–10) | "Aula de 30 min", "Aula de 50 min", "Plano semanal", "Diferenciação por níveis" — o produto precisa aceitar **duração** como entrada |
| Gamificação (11–20) | Pontos, níveis, insígnias, economia, regras — é o `mat-10`/`mat-14` virando prompts |
| Missões (21–30) | Inclui "Escape room **sem tecnologia**" e "Missão contra o tempo" |
| Narrativas (31–40) | 10 universos prontos (detetives, espaço, reino, museu…) |
| Personagens (41–50) | Mentor, vilão conceitual, avatar evolutivo |
| Quizzes (51–60) | Quiz diagnóstico, por níveis, bingo, duelo de argumentos |
| Avaliação (61–70) | Rubrica, lista de verificação, portfólio, análise de resultados |
| Inclusão (71–80) | "Adaptação para **baixa conectividade**", "sem impressão", apoio visual — cobre a lacuna de acessibilidade dos outros materiais |
| Recursos (81–90) | Cartões, tabuleiro, fichas, estações, organizador gráfico |
| Criatividade (91–100) | Início surpreendente, objeto misterioso, aula com escolhas |

Duas leituras úteis: (1) o produto não precisa inventar categorias — elas já estão validadas por uso; (2) "Inclusão e adaptação" é a única fonte, entre os 15 materiais, que trata acessibilidade com seriedade, e deveria ser consultada antes de fechar o esquema da ficha.

Ainda falta o **texto de cada prompt** (está em subpágina individual); o índice é o que temos hoje.

## 7. O eixo do tempo — o que o calendário acrescenta

`mat-12` é o primeiro material que não descreve **o que** fazer, e sim **quando**. Ele propõe duas visões:

**Visão A — mês letivo em 5 semanas**

| Semana | Objetivo | Proposta |
|---|---|---|
| 1ª | Diagnóstico | Quiz diagnóstico com pontuação |
| 2ª | Novo conteúdo | Desafio narrativo com missão e etapas |
| 3ª | Desenvolvimento | RPG temático com cartas de ação |
| 4ª | Revisão | Gincana por estações |
| 5ª | Fechamento | Apresentação com jurados e rubrica |

**Visão B — por momento do ciclo**

| Momento | Intenção | Mecânicas |
|---|---|---|
| Início | Engajar | Missão Inaugural, quiz de nivelamento, formação de clãs |
| Meio | Aprofundar | Mini-torneios, RPG com dilemas, coleta de itens |
| Fim | Consolidar | Boss Final multifase, estações, Mapa do Tesouro |
| Turma desmotivada | Reacender | Cartas de Poder, pontuação colaborativa, jornada por avatar |

Isso muda o modelo de dados: o plano deixa de ser **um documento de uma aula** e passa a ser uma **sequência com slots**. Cada slot precisa de: semana/etapa, objetivo, modalidade de jogo, narrativa, rubrica e recursos.

### Encaixe com o que já existe

| Slot do calendário | Recurso atual mais próximo | Distância |
|---|---|---|
| Quiz diagnóstico | Rodada de quiz / Modo Aquecimento | Baixa — já existe votação e pontuação |
| Semana de revisão por estações | Revisão autônoma | Média — falta o formato "estação" com cronômetro |
| Boss Final multifase | Modalidade de heróis | Média — falta encadear fases |
| Desafio narrativo / RPG | Modelos de Aula (`mat-04`) | Média — precisa de motor de narrativa |
| Mapa do Tesouro, coleta de itens | — | Alta — mecânica nova |
| Cartas de Poder (comportamento) | — | Alta e sensível (ver abaixo) |

### Alerta sobre "Cartas de Poder"

Pontuar **comportamento** é diferente de pontuar aprendizagem. Três cuidados:

1. Pode estigmatizar alunos específicos, sobretudo se o placar for público.
2. Contrasta com a regra de privacidade dos outros materiais (ranking sem nomes).
3. Se entrar, deve ser indicador **formativo e privado**, nunca nota nem ranking visível à turma.

## 8. Banco de atividades — o esquema já existe

`mat-13` não traz mecânicas novas; traz **fichas preenchidas**. E isso é útil por dois motivos: revela um esquema repetível e mostra o que falta nele.

### Esquema observado (8 campos)

| Campo | Exemplo |
|---|---|
| Disciplina | Ciências |
| Ano/série | 6º ano |
| Título da missão | Guardiões da Água |
| Tipo de jogo | RPG por turnos |
| Objetivo | Compreender a importância da água… |
| Descrição | Papéis, fases, o que os alunos fazem |
| Pontuação e recompensa | Pontos por missão + selo simbólico |
| Prompt de IA | Comando que gera o material |

### As 8 atividades e a distância até o produto

| # | Disciplina / Ano | Tipo | Recurso atual mais próximo | Esforço |
|---|---|---|---|---|
| 1 | Ciências 6º | RPG por turnos | Nenhum (narrativa + quiz) | Alto |
| 2 | Ciências 8º | Quiz por estações | Quiz em rodadas | Médio |
| 3 | História 9º | Tabuleiro + quiz de avanço | Modalidade tabuleiro | Médio |
| 4 | Português 7º | Caça ao tesouro com QR | Associação/classificação | Médio |
| 5 | Português EM | Oficina de narrativas | Nenhum (produção textual) | Alto |
| 6 | Matemática 5º | Caça ao tesouro | Quiz com pistas | Médio |
| 7 | Matemática 6º | Duelo cronometrado | Quiz por equipes | Baixo |
| 8 | Geografia 7º | Missão exploratória | Quiz com mídia | Médio |

**Leitura:** metade das atividades cabe em modalidades existentes com ajuste de formato. Só duas (RPG por turnos e oficina de escrita) exigem motor novo — e ambas são, na verdade, **condução do professor com apoio de texto**, não jogo digital.

### Lacunas do esquema

Comparado ao `mat-01` (que tem código BNCC) e ao `mat-10` (que tem rubrica), o banco não registra:

1. **Habilidade BNCC** — só "tema/objetivo".
2. **Duração** — nenhuma atividade diz quanto tempo leva. O `mat-14` resolve isso com o padrão **3 fases de 15 + 25 + 20 min = 60 min**.
3. **Tamanho da turma e agrupamento** — "grupos" e "duplas" sem número.
4. **Acessibilidade** — nada sobre leitor de tela, contraste, alternativa ao QR, uso de áudio.
5. **Avaliação** — só pontuação de jogo, sem rubrica nem critério de sucesso.
6. **Materiais e infraestrutura** — "tablets", "QR", "áudio" sem plano B.
7. **Adaptação por nível** — sem versão mais fácil/difícil.
8. **Cobertura** — 8 atividades em 5 disciplinas; faltam Arte, Educação Física, Inglês, Filosofia, Sociologia, e a distribuição por ano é irregular.

Se o banco virar produto, esses campos precisam entrar **antes** do primeiro preenchimento — senão cada atividade nova inventa seu próprio formato.

## 9. Estrutura base consolidada (proposta)

Somando os 14 materiais, o campo canônico de uma aula gamificada fica assim — 12 campos, cada um com origem identificada:

| # | Campo | Obrigatório | Origem | Observação |
|---|---|---|---|---|
| 1 | Disciplina | Sim | mat-13 | — |
| 2 | Ano/série | Sim | mat-13 | — |
| 3 | Habilidade BNCC | Sim | mat-01 | Nenhum outro material trazia o código |
| 4 | Nome do desafio | Sim | mat-14 | Título curto e chamativo |
| 5 | Narrativa (problema central) | Sim | mat-14 | 3–5 linhas; define o papel do aluno |
| 6 | Fases | Sim | mat-14 | Lista ordenada, **com duração por fase** |
| 7 | Duração total | Sim | mat-14 | Padrão de 60 min (15 + 25 + 20) |
| 8 | Agrupamento | Sim | mat-13 | Individual, duplas, grupos (nº de alunos) |
| 9 | Como ganhar pontos | Sim | mat-14 | Critérios explícitos, 4×10 |
| 10 | Níveis | Sim | mat-14 | Bronze 0–25 / Prata 26–35 / Ouro 36–40 |
| 11 | Recursos e infraestrutura | Sim | mat-13 | Inclui **plano B** sem internet/tablet |
| 12 | Acessibilidade | Sim | — | Nenhum material cobre; campo novo |

Opcionais:

| Campo | Origem | Uso |
|---|---|---|
| Prompt de IA | mat-13 | Regerar o material com contexto de turma |
| Rubrica formativa | mat-05 / mat-10 | Separada do placar de jogo |
| Adaptação por nível | — | Versão simplificada e versão avançada |
| Slot no calendário | mat-12 | Semana/etapa da sequência |

Observações:

- **Fases com tempo** é o diferencial do `mat-14` e deve ser obrigatório: sem tempo, o plano não é executável em uma aula de 50–60 min.
- **Acessibilidade** é lacuna em todos os materiais e não pode ficar de fora — afeta leitor de tela, contraste, alternativa ao QR, ao áudio e ao tablet.
- **Níveis** devem usar a régua do `mat-14`, não as de `mat-09`/`mat-10`.
- O campo **"Como ganhar pontos"** do `mat-14` mistura conteúdo e comportamento. Na prática, convém separar em dois blocos: acertos (conteúdo) e participação/colaboração (rubrica).

## 10. Hipóteses de ramificação (para discutir)

1. **Modo Aquecimento** — rodada curta de 7–15 min com quebra-gelos e diagnóstico, escolhida por objetivo (conhecer a turma, revisar, introduzir).
2. **Modelos de Aula** — presets (Guardiões, Resgate, Jornada) que preenchem narrativa, etapas, pontuação e rubrica; o professor adapta e salva.
3. **Trilha de Tabuleiro** — progressão em casas (como o exemplo de 13 casas) com cartas de desafio; digital ou impressa.
4. **Escape Room / Caça ao Tesouro** — desafios encadeados com códigos e pistas; versão híbrida com QR.
5. **Gerador de Roteiro Narrativo** — a partir de disciplina/ano/habilidade, produzir narrativa, personagens, ações e condução (RPG ou vídeo).
6. **Painel de Avaliação Formativa** — rubricas + níveis + exportação, separado de notas.
7. **Calendário de Ativação** — sequência de semanas/etapas que distribui modalidades, narrativas e rubricas ao longo da unidade; é a camada que amarra as outras.
8. **Biblioteca de Atividades** — fichas prontas filtráveis por disciplina/ano/modalidade, com prompt de IA e materiais; entrega de conteúdo, sem motor novo.

## 11. Decisões pendentes

1. A ramificação é **ferramenta de planejamento** (gera plano/roteiro) ou **novos jogos jogáveis**? Ou as duas, em fases?
2. Público prioritário: fundamental, médio ou ambos?
3. Suportar **híbrido/presencial** (impresso, QR, tabuleiro físico) ou só telas?
4. A avaliação formativa entra no produto ou fica como exportação/planilha?
5. Quais mecânicas entram na primeira fase (menor esforço, maior valor)?
6. Como a IA participa: gera o plano inteiro, sugere variações ou apenas o texto-base?
7. Qual régua de níveis vale: a de `mat-05`/`mat-10` (`<20 / 20–34 / ≥35`), a do exemplo de `mat-09` (29 = Ouro) ou a do `mat-14` (0–25 / 26–35 / 36–40), que é a única proporcional?
8. O nível é **por atividade** ou **acumulado entre marcos**?
9. As três métricas da rubrica são fixas ou configuráveis por professor/escola?
10. "Tarefa entregue ✅" vale +5 fixo (inferência de `mat-09`) ou a terceira coluna deve ser "rigor científico 0–10" (rubrica de `mat-10`)?
11. O plano é de **uma aula** ou de uma **sequência de semanas** (calendário)? Isso define o modelo de dados.
12. "Cartas de Poder" (pontuar comportamento) entra no produto? Se sim, como indicador privado e nunca ranking público?
13. O banco de atividades é **tela dentro do produto** ou **material exportável** (PDF/planilha) para o professor usar offline?
14. A ficha padrão já nasce com BNCC, duração, acessibilidade e rubrica — ou começa enxuta como no `mat-13` e evolui?
15. O padrão de **3 fases (15 + 25 + 20)** vira formato fixo ou é só um preset entre outros?
16. "Como ganhar pontos" separa **conteúdo** (acertos) de **comportamento** (equipe/criatividade/apresentação) ou mantém os quatro critérios juntos, como no `mat-14`?

## 12. Próximo passo sugerido

A recomendação agora tem base concreta: **Modelos de Aula** deixou de ser uma ideia vaga e virou um esquema de 12 campos (seção 9), com régua de níveis que funciona (`mat-14`) e duração definida (3 fases de 60 min). É a frente com maior valor por menor risco: é conteúdo e formulário, não motor de jogo.

Alternativas, em ordem de esforço:

| Frente | Esforço | Depende de motor novo? | Precisa de decisão pendente? |
|---|---|---|---|
| Biblioteca de Atividades | Baixo | Não | Sim (13, 14) |
| Calendário de Ativação | Baixo/médio | Não | Sim (11) |
| Modelos de Aula | Médio | Não | Sim (7, 15, 16) |
| Modo Aquecimento | Baixo | Não | Não |
| Novos jogos (Trilha, Escape) | Alto | Sim | Sim |

Se a escolha for *Modelos de Aula*, a spec começa por: esquema da ficha (seção 9), régua do `mat-14`, formato de 3 fases e exportação. Se for *Calendário*, começa por `sequência → etapas → modalidade + narrativa + rubrica`.
