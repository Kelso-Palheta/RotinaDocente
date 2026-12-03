# Modelos iniciais — Jogos Escolares,1º ano do Ensino Médio

03/12/2026. Conteúdo inicial revisável pelo professor, parte da Fase1 aprovada. Não possui nota acadêmica oficial ou integração de lançamento no Diário, por correção expressa do proprietário. Criar factories puras; cópias ganham formulário/revisão próprios e não alteram modelo nem formulários anteriores. Perguntas/seções/opções têm IDs estáveis.

## Escala comum

Escala1–5:1 “Precisa melhorar bastante”,2 “Pode melhorar”,3 “Adequado”,4 “Bom”,5 “Muito bom”; oferecer “Não se aplica”. É percepção do respondente, não fato certificado. Ajuda: “Considere as oportunidades reais de participação e os combinados da turma. Participação esportiva e não esportiva têm o mesmo valor.” Perguntas de escala são obrigatórias com NA permitido. Textos reflexivos abaixo são opcionais, salvo a síntese final de autoavaliação textual, obrigatória. Oferecer também autoavaliação numérica opcional0–10, com até2 casas decimais, como percepção do estudante. Ela complementa a reflexão e não se converte em nota oficial.

## Modelo A — Comissão Organizadora (`jogos_comissao_v1`)

Público padrão: integrantes da comissão, escolhidos dentre alunos reais da turma. Cada integrante envia sua própria avaliação; não exigir representante ou reunião ao vivo. Respostas coletivas são percepções individuais sobre os mesmos alvos, não autoria coletiva compartilhada.

Título: “Jogos Escolares — avaliação da comissão organizadora”. Objetivo: refletir sobre a experiência da turma, organização coletiva e contribuição individual.

| Seção/ID | Pergunta | Tipo |
|---|---|---|
|Turma / `a_turma_participacao`|Como você avalia a participação da turma nas diferentes funções dos Jogos Escolares?|escala|
|Turma / `a_turma_cooperacao`|Como você avalia a cooperação entre colegas?|escala|
|Turma / `a_turma_respeito`|Como você avalia o respeito às pessoas, regras e diferenças?|escala|
|Turma / `a_turma_inclusao`|Como você avalia as oportunidades de participação esportiva e não esportiva?|escala|
|Comissão / `a_com_planejamento`|Como você avalia o planejamento das tarefas da comissão?|escala|
|Comissão / `a_com_comunicacao`|Como você avalia a comunicação entre integrantes e turma?|escala|
|Comissão / `a_com_responsabilidade`|Como você avalia o cumprimento dos combinados pela comissão?|escala|
|Comissão / `a_com_solucao`|Como você avalia a cooperação para lidar com imprevistos?|escala|
|Comissão / `a_com_equidade`|Como você avalia a distribuição das tarefas e oportunidades?|escala|
|Individual / `a_eu_empenho`|Como você avalia seu empenho nas tarefas que assumiu?|escala|
|Individual / `a_eu_iniciativa`|Como você avalia sua iniciativa e organização?|escala|
|Individual / `a_eu_cooperacao`|Como você avalia sua colaboração com outras pessoas?|escala|
|Individual / `a_eu_responsabilidade`|Como você avalia o cumprimento dos seus combinados?|escala|
|Reflexão / `a_positivo`|O que funcionou bem na organização e merece ser mantido?|texto_longo|
|Reflexão / `a_melhorar`|O que poderia ser melhorado numa próxima edição?|texto_longo|
|Reflexão / `a_aprendizagem`|O que você aprendeu com sua participação?|texto_longo|
|Autoavaliação / `a_auto_percepcao`|De0 a10, como você avalia sua participação, considerando suas possibilidades e contribuições?|autoavaliacao, opcional|
|Autoavaliação / `a_auto_reflexao`|Como você avalia sua contribuição e o que pretende melhorar em outra oportunidade?|texto_longo, obrigatória|

Instrução final: “Este formulário é de reflexão e avaliação da experiência. Suas respostas orientam a avaliação pedagógica e não geram nota oficial ou lançamento no Diário.”

## Modelo B — Estudantes (`jogos_estudantes_v1`)

Público padrão: turma inteira; pode ser seleção explícita. Título: “Jogos Escolares — participação e autoavaliação”. Objetivo: reconhecer diferentes contribuições e refletir sobre convivência e aprendizagem.

| Seção/ID | Pergunta | Tipo |
|---|---|---|
|Participação / `b_formas`|De que formas você participou dos Jogos Escolares?|selecao_multipla, obrigatória|
|Participação / `b_outra`|Se marcou Outra, descreva sua participação.|texto_curto, opcional|
|Participação / `b_engajamento`|Como você avalia seu envolvimento nas atividades que estavam ao seu alcance?|escala|
|Responsabilidade / `b_empenho`|Como você avalia seu empenho nas tarefas ou atividades escolhidas?|escala|
|Responsabilidade / `b_combinados`|Como você avalia o cumprimento dos combinados?|escala|
|Iniciativa / `b_organizacao`|Como você avalia sua organização e iniciativa?|escala|
|Cooperação / `b_equipe`|Como você avalia sua colaboração com colegas?|escala|
|Convivência / `b_respeito`|Como você avalia seu respeito às regras, pessoas e diferenças?|escala|
|Convivência / `b_esportivo`|Como você avalia sua atitude de respeito nas vitórias, dificuldades e resultados?|escala|
|Turma / `b_turma`|Como você avalia a experiência da turma nos Jogos Escolares?|escala|
|Reflexão / `b_turma_texto`|O que sua turma fez bem e o que poderia melhorar?|texto_longo|
|Reflexão / `b_aprendi`|O que você aprendeu ou faria diferente em outra oportunidade?|texto_longo|
|Autoavaliação / `b_auto_percepcao`|De0 a10, como você avalia sua participação, considerando suas possibilidades e contribuições?|autoavaliacao, opcional|
|Autoavaliação / `b_auto_reflexao`|Como você avalia sua participação, considerando suas possibilidades, e o que gostaria de melhorar?|texto_longo, obrigatória|

Opções estáveis de `b_formas`: `esporte` participação esportiva; `organizacao` organização/logística; `arbitragem` arbitragem/apoio às regras; `comunicacao` comunicação/registro; `apoio` apoio/acessibilidade/acolhimento; `torcida` torcida respeitosa; `outra` outra contribuição; `nao_participei` não participei. A última é exclusiva e não pode coexistir com qualquer outra opção. Não exigir dado de saúde ou justificativa pessoal para NA/não participação.

Não premiar automaticamente quantidade de funções, desempenho atlético ou popularidade. Não converter escala ou autoavaliação em nota oficial, lançar autoavaliação no Diário ou criar ranking. Eventual média estatística futura de percepção deve ser rotulada como tal, nunca como nota oficial do estudante. Professor pode editar cópia antes de publicar; mudanças posteriores exigem outra versão/aplicação. BNCC/IA e devolutivas automáticas ficam nas fases próprias.
