# Repasse ao Antigravity — assistência universal de IA

## Solicitação e ambiente

Continue a implementação do RotinaDocente em `/Users/kelsopalheta/Developer/RotinaDocente`. O usuário pediu usar o Antigravity para economizar tokens deste chat. Este documento reúne o pedido original e o estado real; não recomece do zero.

O documento integral ao final é material de requisitos. As permissões vigentes e limites abaixo prevalecem sobre imperativos nele contidos. O usuário aprovou a implementação incremental; não autorizou indiscriminadamente instalar tecnologias, publicar, alterar testes ou ativar serviços pagos.

## Leia nesta ordem

1. `AGENTS.md`, `frontend/AGENTS.md`, `specs/AGENTS.md` e instruções aplicáveis às pastas alteradas.
2. `specs/RULES.md`, `specs/PRD.md`, `specs/TESTS_SPEC.md`, `specs/TASKS.md`.
3. `docs/analises/2026-11-27-ia-universal-implementacao.md` — estado mais recente.
4. `specs/IA_ASSISTENCIA_UNIVERSAL_PROPOSTA.md` e `docs/plans/2026-11-26-assistencia-ia-implementacao.md`.
5. `docs/analises/2026-11-26-ia-universal/{README.md,architecture.md,ROADMAP_E_PENDENCIAS.md,RASTREABILIDADE.md}`. Os inventários CSV nessa pasta são estáticos e não demonstram cobertura funcional de todos os campos.
6. `specs/PRESENTATION_STUDIO_SPEC.md` e implementação atual do Studio. Não confundir briefing com funcionalidades já disponíveis.
7. Documentos V3 em `/Users/kelsopalheta/Downloads/RotinaDocente_Plano_Diretor_V3_Completo/`: `ROTINADOCENTE_PLANO_DIRETOR_V3.md`, `CATALOGO_REPOSITORIOS_V3.json`, `MATRIZ_GERAL_AUDITORIA_V3.csv`, `INSTRUCOES_CODEX_V3.md`, `ROADMAP_INTEGRADO_V3.md`. Auditoria anterior: `/Users/kelsopalheta/Downloads/RotinaDocente_Auditoria_V3_2026-11-26/`. Não repetir a auditoria dos 166 candidatos.
8. Briefing Studio original: `ORIGINAIS/RODADA_01/Anexos_originais/RotinaDocente_Presentation_Studio_Codex.md` sob a pasta V3.

Os prints antigos desta conversa podem não estar acessíveis no Antigravity. Não os considere anexados nem invente detalhes; use componentes, estilos e evidências visuais existentes no repositório.

## Já implementado e validado localmente

- BYOK ativo em sessionStorage por identidade/namespace Firebase/Django. Principal explicitamente confirmado pelo AuthProvider; chave global/remota antiga não é reutilizada automaticamente. Reconexão explícita; não gravar nova chave em nuvem ou localStorage.
- Modal limpa draft na troca de conta e invalida resposta/timer após fechar/reabrir. Revisão independente encontrou problemas nesse fluxo e eles foram corrigidos; não regredir.
- Domínio e serviço do piloto: objetivo, orientação de etapa por ID e avaliação; projeção mínima, saída validada, aceite seletivo e sem persistência automática.
- Painel em plano regular de conteúdo de uma aula; salvamento existente e vínculo anual preservados.
- Transporte Gemini da nova assistência com tentativa única, modelo explícito e chave no header; sem cascata ou retry oculto.
- `POST /api/assistencia-ia` autentica docente e valida origem. **Produção permanece bloqueada por IA-03**; testes injetam serviço/gateway simulado.
- Última suíte completa: **2378 aprovados, 11 ignorados, zero falhas**. Build aprovado e lint zero erros/29 avisos anteriores. Não declare esses números como execução nova sua.
- Teste legado de transcrição foi adaptado com autorização específica para sessão/conta; cinco verificações originais e demais cenários preservados. Essa autorização já foi consumida; não autoriza novas mudanças em testes existentes.
- Evidências: `docs/evidencias/2026-11-27-ia-universal/`.

## Arquivos principais existentes

- `frontend/src/dominio/assistencia-ia/piloto.js`
- `frontend/src/aplicacao/assistencia-ia/AssistenciaPlanoService.js`
- `frontend/src/infraestrutura/assistencia-ia/{http.js,GeminiAssistenciaGateway.js}`
- `frontend/src/app/api/assistencia-ia/route.js`
- `frontend/src/components/assistencia-ia/AssistenciaPlano.jsx`
- `frontend/src/components/aula-gamificada/PlanejarAula.jsx`
- `frontend/src/infraestrutura/ai/{AIConfigContaRepository.js,sessaoClienteIA.js}`
- `frontend/src/hooks/useAIConfig.js`, `frontend/src/utils/aiHeaders.js`

## Próximo lote delegado

Primeiro confira estado e diffs reais. Há muitas alterações locais anteriores: não descartar, formatar em massa, sobrescrever ou atribuir tudo à sua tarefa.

Priorize uma evolução delimitada do piloto: organização visual e acessível do painel, seleção clara dos três destinos existentes, travas de campo e prévia/aplicação seletiva de sugestões em rascunho. Acrescente confirmação de substituição quando o destino já estiver preenchido. Preenchimento de vazios, caso implementado neste lote, deve operar somente nos destinos registrados, com seleção docente e orçamento explícito; não habilitar chamada real nem criar sugestões fictícias para simular sucesso.

Antes de código, documente o recorte em specs/TESTS_SPEC e crie testes novos que falhem. Reutilize domínio/serviço existentes; não criar outro motor de planejamento. Se a evolução exigir mudança crítica em credenciais, autenticação, persistência, migração ou notas, descreva a necessidade e separe-a para revisão neste chat; não amplie o escopo silenciosamente.

Critérios mínimos:

1. Campo travado permanece intacto; preencher vazios não sobrescreve texto manual.
2. Propostas não alteram rascunho antes do aceite; salvar continua separado.
3. Resposta antiga não afeta outra conta, plano, etapa, versão ou nova abertura.
4. Recorte não inclui alunos, notas, credenciais, diagnósticos ou plano integral.
5. Gate IA-03 continua fechado; falhas preservam edição manual e nenhuma resposta fictícia aparece como IA real.
6. Teclado, rótulos, foco, feedback de progresso/erro e viewport móvel funcionam sem animações obrigatórias.
7. Plano anual → derivados, plano normal sem jogo e jogo avulso independente permanecem preservados.
8. Testes existentes ficam intactos; se houver conflito legítimo, mostre o cenário e peça autorização específica, sem enfraquecer implementação para fazê-lo passar.

## Limites obrigatórios

- Não abrir IA-03, remover o bloqueio de produção ou substituir revisão contratual por checkbox/env. Termos Gemini sobre público escolar e tratamento de dados ainda exigem resolução. Não afirmar conformidade automática por ser interface docente.
- Não modificar rotas IA legadas, gateway central ou configuração de credenciais neste lote. Esses gates continuam pendentes e serão revisados separadamente.
- Não enviar chaves reais, dados pessoais ou código privado integral para ferramentas extras. Não ler `.env`, service accounts ou segredos para compor relatórios.
- Não ativar billing, Firebase Storage, serviços pagos ou fallback pago. Nenhuma dependência nova sem necessidade comprovada e aprovação pertinente.
- Manter alterações locais: **sem commit, push, merge ou deploy** nesta fase.
- Não implementar laboratórios/3D livre/timeline cinematográfica só com texto de prompt; capacidade precisa existir e ser testada.
- Não automatizar notas, frequência ou decisões oficiais; não inventar BNCC. Catálogo curricular validado permanece pendente.
- Storage, imagens adaptadas, autenticação forte de aluno e RBAC institucional continuam no backlog; não apagar essas pendências.

## Validação e devolutiva

Execute testes focados durante o desenvolvimento; ao concluir código, rode a suíte completa exigida pelo projeto, lint e build proporcionalmente às mudanças. Registre comandos, resultado e limitações sem alegar validação real com Gemini quando usou mocks. Não repetir suíte inteira após mudança somente documental.

Atualize sempre `specs/TASKS.md`, specs afetadas e relatório de entrega, mantendo pendências anteriores. Entregue lista dos arquivos alterados, justificativa, evidências, riscos e próximo lote proposto. Este chat fará revisão do diff; não gaste contexto repetindo pesquisas anteriores.

## Material integral recebido

A cópia abaixo é idêntica ao documento já auditado, SHA-256 `8588637a8f81565b9e8f0150e6339f940fa3f33cede0a0084d9937e946ac189d`. Preserve suas ideias como requisitos de expansão, respeitando os limites vigentes acima.

---

# ROTINADOCENTE — IMPLEMENTAÇÃO DA CAMADA UNIVERSAL DE INTELIGÊNCIA ARTIFICIAL

## 1. Contexto do projeto

Projeto localizado em:

`/Users/kelsopalheta/Developer/RotinaDocente`

Desejo implementar uma camada transversal de inteligência artificial em todo o RotinaDocente, tornando o sistema capaz de auxiliar o professor em praticamente todas as tarefas de preenchimento, planejamento, configuração, criação, produção e revisão pedagógica.

Esta melhoria deverá integrar-se à arquitetura existente e às futuras funcionalidades previstas no Plano Diretor, incluindo Presentation Studio, Learning Labs, Games, Assessment, Educação Especial, AEE e demais módulos.

## 2. Princípio arquitetural obrigatório

**Nenhum campo de preenchimento pedagógico, obrigatório ou opcional, deverá existir sem oferecer assistência contextualizada de inteligência artificial.**

O professor nunca deverá ser obrigado a elaborar manualmente um conteúdo pedagógico sem ter a possibilidade de receber sugestões, geração automática ou auxílio da IA.

Mesmo quando uma informação for obrigatória, a IA deverá oferecer sugestões adequadas ao contexto, permitindo que o professor aceite, edite, rejeite, regenere ou personalize o conteúdo.

Para informações factuais que dependam de dados reais, a IA deverá auxiliar na recuperação, seleção, validação e preenchimento, sem inventar informações.

## 3. Auditoria inicial

Antes da implementação:

- Analise toda a arquitetura atual do RotinaDocente.
- Identifique os serviços de inteligência artificial existentes.
- Mapeie todos os módulos, formulários e campos.
- Identifique campos obrigatórios e opcionais.
- Identifique funcionalidades de IA já implementadas.
- Identifique componentes que possam ser reutilizados.
- Identifique duplicações, limitações e inconsistências.
- Analise os modelos de dados e suas dependências.
- Verifique os mecanismos de autenticação, autorização e isolamento de dados.
- Identifique riscos de regressão.
- Apresente um plano incremental de implementação.

Não reconstrua funcionalidades que já estejam adequadamente implementadas.

## 4. AI Smart Fields Engine

Desenvolva ou adapte um motor centralizado de assistência inteligente denominado provisoriamente AI Smart Fields Engine.

O objetivo é disponibilizar componentes reutilizáveis, evitando a implementação isolada de funcionalidades de IA em cada formulário.

Cada campo deverá poder declarar:

- Identificador único.
- Tipo de informação.
- Obrigatoriedade.
- Regras de validação.
- Dependências contextuais.
- Capacidades de inteligência artificial.
- Quantidade de sugestões.
- Permissões de edição.
- Possibilidade de preenchimento automático.
- Necessidade de confirmação humana.
- Origem e procedência dos dados.
- Histórico de alterações.
- Restrições de segurança e privacidade.

## 5. Funcionalidades individuais dos campos inteligentes

Disponibilize, conforme a natureza de cada campo:

1. Gerar com IA.
2. Sugerir opções.
3. Apresentar múltiplas alternativas.
4. Gerar novas sugestões.
5. Aprimorar conteúdo existente.
6. Aprofundar conteúdo.
7. Simplificar conteúdo.
8. Resumir conteúdo.
9. Expandir conteúdo.
10. Corrigir ortografia e gramática.
11. Adaptar à faixa etária.
12. Adaptar à etapa de ensino.
13. Adaptar à disciplina.
14. Alinhar à BNCC.
15. Validar conteúdo.
16. Recuperar informações existentes.
17. Aproveitar planejamentos anteriores.
18. Personalizar por instruções em linguagem natural.
19. Comparar versões.
20. Restaurar versões anteriores.
21. Aceitar ou rejeitar sugestões.
22. Editar manualmente qualquer conteúdo pedagógico gerado.

As ações deverão ser disponibilizadas de maneira consistente e contextualizada, sem sobrecarregar visualmente a interface.

## 6. Preenchimento automático integral

Implemente um mecanismo denominado provisoriamente AI AutoFill Engine.

Cada formulário pedagógico deverá oferecer, quando aplicável:

- Preencher todos os campos com IA.
- Preencher somente campos vazios.
- Preencher somente campos selecionados.
- Sugerir informações obrigatórias.
- Sugerir informações opcionais.
- Revisar todos os campos.
- Validar a coerência do formulário.
- Regenerar campos selecionados.
- Atualizar campos relacionados.
- Preservar campos editados manualmente.
- Bloquear campos que não deverão ser alterados.
- Visualizar alterações antes da aplicação.
- Desfazer preenchimentos automáticos.

A geração de um campo não deverá apagar ou substituir silenciosamente conteúdos existentes.

## 7. Inteligência contextual compartilhada

Desenvolva ou adapte um AI Context Engine responsável por fornecer contexto autorizado aos serviços de inteligência artificial.

Considere, conforme disponibilidade e permissões:

- Perfil do professor.
- Preferências do professor.
- Instituição de ensino.
- Turma.
- Etapa de ensino.
- Ano escolar.
- Componente curricular.
- Tema.
- Conteúdo.
- Competências.
- Habilidades da BNCC.
- Currículo institucional.
- Objetivos pedagógicos.
- Metodologia.
- Planejamento anual.
- Planejamento bimestral.
- Planos de aula.
- Sequências didáticas.
- Recursos disponíveis.
- Calendário escolar.
- Duração das aulas.
- Materiais pedagógicos existentes.
- Necessidades de acessibilidade.
- Registros reais de aprendizagem.
- Histórico autorizado de produções pedagógicas.

As sugestões deverão considerar o contexto completo pertinente, e não apenas o campo que está sendo preenchido.

## 8. Dependências inteligentes entre campos

Implemente mecanismos para identificar relações entre os campos.

Exemplo:

- Tema: Sistema Solar.
- Etapa: Ensino Médio.
- Disciplina: Física.
- Duração: 50 minutos.

A partir dessas informações, a IA deverá sugerir objetivos, habilidades curriculares, metodologia, atividades, recursos, avaliações e materiais.

Caso o professor altere a etapa de ensino para o 5º ano, o sistema deverá:

1. Identificar os campos afetados.
2. Sinalizar possíveis inconsistências.
3. Sugerir conteúdos atualizados.
4. Apresentar as diferenças.
5. Permitir atualização individual ou coletiva.
6. Preservar alterações manuais.
7. Solicitar confirmação quando necessário.

Não sobrescrever silenciosamente informações confirmadas pelo professor.

## 9. Tipos de campos

O motor deverá atender diferentes categorias:

- Campos de texto.
- Campos de texto longo.
- Editores de documentos.
- Seleção única.
- Seleção múltipla.
- Campos numéricos.
- Datas e horários.
- Campos curriculares.
- Campos metodológicos.
- Campos de avaliação.
- Campos de configuração visual.
- Recursos multimídia.
- Configuração de animações.
- Configuração de objetos 3D.
- Configuração de simulações.
- Campos institucionais.
- Campos relacionados a registros escolares.

Para cada categoria, utilizar o mecanismo de assistência adequado.

A IA não deverá inventar nomes de alunos, notas, frequência, diagnósticos, registros institucionais ou quaisquer informações factuais ausentes.

Campos de credenciais, senhas e informações sensíveis não deverão ser enviados indiscriminadamente aos modelos de IA.

## 10. Níveis de autonomia

Implemente cinco níveis progressivos de autonomia.

### Nível 1 — Manual assistido

O professor preenche os campos e solicita auxílio individual da IA.

### Nível 2 — Sugestões inteligentes

A IA apresenta sugestões contextualizadas para campos obrigatórios e opcionais.

### Nível 3 — Preenchimento automático

A IA preenche os campos pertinentes e disponibiliza o resultado para revisão.

### Nível 4 — Criação autônoma

O professor fornece apenas uma intenção inicial. A IA define as configurações pedagógicas delegadas, gera o conteúdo e valida o resultado.

### Nível 5 — Produção pedagógica integrada

A IA produz materiais relacionados de maneira coordenada, incluindo planejamento, apresentações, avaliações, atividades, jogos, laboratórios e recursos complementares.

O usuário deverá poder escolher o nível de autonomia desejado, mantendo controle sobre as decisões pedagógicas.

## 11. Aplicação transversal aos módulos

Aplicar essa arquitetura progressivamente aos módulos existentes e futuros:

- Planejamento anual.
- Planejamento bimestral.
- Plano de aula.
- Sequências didáticas.
- Projetos pedagógicos.
- Diário de classe.
- Avaliações.
- Banco de questões.
- Correção de atividades.
- Relatórios pedagógicos.
- Pareceres descritivos.
- Recuperação de aprendizagem.
- Gestão docente.
- Gestão escolar.
- Educação Especial.
- Atendimento Educacional Especializado.
- Biblioteca pedagógica.
- Estúdio Pedagógico.
- Presentation Studio.
- Learning Labs.
- Games.
- Live Classroom.
- Produção audiovisual.
- Materiais didáticos.
- Marketplace pedagógico.

Todo novo módulo deverá utilizar os componentes compartilhados de assistência inteligente desde sua concepção.

## 12. Aplicação especial ao Presentation Studio

O gerador autônomo de apresentações deverá disponibilizar assistência inteligente em todas as suas configurações, incluindo:

- Tema.
- Disciplina.
- Etapa de ensino.
- Ano escolar.
- Objetivos.
- Competências.
- Habilidades da BNCC.
- Metodologia.
- Quantidade de slides.
- Duração.
- Direção artística.
- Estilo visual.
- Paleta de cores.
- Tipografia.
- Layouts.
- Storyboard.
- Estrutura narrativa.
- Objetos 3D.
- Animações.
- Keyframes.
- Transições.
- Movimentos de câmera.
- Efeitos visuais.
- Vídeos.
- Narração.
- Legendas.
- Recursos sonoros.
- Gráficos.
- Mapas mentais.
- Simulações científicas.
- Quizzes.
- Jogos.
- Interatividade.
- Acessibilidade.
- Avaliações.
- Referências.
- Notas do professor.
- Atividades complementares.

O professor não deverá ser obrigado a conhecer as tecnologias de animação, design, programação ou renderização.

No modo autônomo, a IA deverá selecionar e configurar automaticamente os recursos adequados, respeitando os objetivos pedagógicos, os componentes efetivamente disponíveis, os custos e as limitações técnicas.

## 13. Interface e experiência do usuário

Crie um padrão visual reutilizável para assistência inteligente.

Cada campo pertinente deverá possuir um acesso discreto e facilmente identificável às ações de IA.

Considere:

- Ícone de inteligência artificial.
- Botão Sugerir com IA.
- Botão Gerar com IA.
- Menu de ações inteligentes.
- Sugestões inline.
- Alternativas selecionáveis.
- Pré-visualização.
- Indicadores de carregamento.
- Cancelamento de geração.
- Regeneração.
- Histórico.
- Estados de erro.
- Identificação da origem das informações.
- Acessibilidade por teclado.
- Compatibilidade com leitores de tela.
- Responsividade.
- Temas claro e escuro.

Cada formulário deverá possuir também um mecanismo global de preenchimento inteligente.

Evite excesso de botões, interfaces poluídas e interrupções desnecessárias no fluxo de trabalho.

## 14. Componentes arquiteturais compartilhados

Avalie a criação ou reutilização dos seguintes componentes:

- **AI Smart Fields Engine:** assistência individual.
- **AI AutoFill Engine:** preenchimento automático.
- **AI Context Engine:** inteligência contextual.
- **AI Suggestion Engine:** geração de alternativas.
- **AI Curriculum Engine:** inteligência curricular e BNCC.
- **AI Validation Engine:** validação e consistência.
- **AI Preference Engine:** preferências autorizadas.
- **AI Creative Director:** coordenação da produção pedagógica.
- **AI Revision Engine:** revisão e aprimoramento.
- **AI Version Manager:** histórico e recuperação.
- **AI Orchestrator:** coordenação dos fluxos de geração.
- **AI Cost Controller:** controle de consumo e orçamento.
- **AI Provider Gateway:** integração padronizada com provedores de IA.

Esses nomes representam responsabilidades arquiteturais propostas. Não é obrigatório criar um serviço independente para cada responsabilidade.

Priorize simplicidade, reutilização e compatibilidade com a arquitetura atual.

## 15. Modelo de configuração dos campos

Considere um esquema declarativo semelhante ao seguinte:

```json
{
  "fieldId": "pedagogical_objective",
  "label": "Objetivo pedagógico",
  "required": true,
  "type": "textarea",
  "aiEnabled": true,
  "aiCapabilities": {
    "suggest": true,
    "generate": true,
    "improve": true,
    "regenerate": true,
    "validate": true,
    "adapt": true
  },
  "contextDependencies": [
    "subject",
    "grade",
    "topic",
    "curriculum",
    "lessonDuration"
  ],
  "suggestionCount": 3,
  "allowManualEditing": true,
  "allowAutomaticFill": true,
  "preserveManualChanges": true,
  "requireConfirmation": true,
  "versionHistory": true
}
```

Adapte esse exemplo às tecnologias, convenções e modelos de dados existentes.

## 16. Qualidade e confiabilidade das sugestões

As respostas geradas pela IA deverão ser:

- Contextualizadas.
- Coerentes.
- Pedagogicamente adequadas.
- Compatíveis com a etapa escolar.
- Compatíveis com a disciplina.
- Estruturalmente válidas.
- Fundamentadas em fontes quando necessário.
- Editáveis.
- Rastreáveis.
- Validadas antes da persistência definitiva.

Os códigos de habilidades da BNCC deverão ser conferidos em uma base curricular validada.

Utilize respostas estruturadas e validação de esquemas quando aplicável.

Implemente mecanismos para identificar alucinações, contradições, informações ausentes e respostas fora do formato esperado.

Quando a IA não conseguir validar determinada informação, sinalize a pendência em vez de apresentar uma certeza indevida.

## 17. Segurança, LGPD e privacidade

Considere obrigatoriamente:

- Isolamento de dados entre usuários e instituições.
- Controle de acesso por perfil.
- Minimização de dados enviados à IA.
- Proteção de informações de crianças e adolescentes.
- Anonimização quando aplicável.
- Validação das permissões no backend.
- Proteção contra prompt injection.
- Proteção contra execução de código arbitrário.
- Validação das respostas dos modelos.
- Registro seguro das operações.
- Política de retenção de dados.
- Controle de acesso aos históricos.
- Proteção de chaves de API.
- Confirmação humana para registros escolares relevantes.

Não permitir que a IA altere automaticamente notas, frequência, matrículas ou outros registros oficiais sem regras de autorização e confirmação apropriadas.

## 18. Custos, desempenho e comercialização

Considerando que o RotinaDocente será comercializado como SaaS proprietário, implemente mecanismos para:

- Controlar o consumo de tokens.
- Registrar custos por operação.
- Estabelecer limites por usuário e plano.
- Aplicar cache contextual quando seguro.
- Evitar gerações duplicadas.
- Aproveitar conteúdos existentes.
- Agrupar solicitações quando adequado.
- Escolher modelos conforme a complexidade.
- Controlar tentativas de regeneração.
- Limitar ciclos de autocorreção.
- Permitir cancelamento.
- Controlar concorrência.
- Aplicar filas para operações pesadas.
- Monitorar desempenho.
- Tratar falhas e indisponibilidade de provedores.
- Permitir evolução para múltiplos provedores de IA.

Não criar dependências desnecessárias nem assumir que todas as operações exigem modelos de alto custo.

## 19. Histórico, versionamento e procedência

Cada informação relevante deverá poder ser identificada como:

- Preenchida manualmente.
- Recuperada de dados existentes.
- Sugerida pela IA.
- Gerada automaticamente.
- Editada após geração.
- Validada pelo sistema.
- Confirmada pelo professor.

Implemente mecanismos adequados de histórico, comparação, restauração e proteção de alterações manuais.

## 20. Critérios obrigatórios de aceitação

A implementação deverá demonstrar que:

1. Campos pedagógicos obrigatórios possuem assistência de IA.
2. Campos pedagógicos opcionais possuem assistência de IA.
3. Sugestões consideram os demais campos do formulário.
4. O professor pode gerar sugestões sem preencher todos os campos previamente.
5. Formulários podem ser preenchidos automaticamente.
6. Campos individuais podem ser regenerados.
7. Campos editados manualmente são preservados.
8. Campos podem ser bloqueados contra alterações automáticas.
9. Alterações de contexto geram sugestões de atualização.
10. Conteúdos gerados podem ser editados.
11. Alterações podem ser desfeitas.
12. Dados factuais não são inventados.
13. Habilidades curriculares são validadas.
14. Respostas inválidas são tratadas adequadamente.
15. Falhas de IA não impedem o preenchimento manual.
16. Dados de diferentes usuários permanecem isolados.
17. Os custos de geração são monitorados.
18. A interface é acessível e responsiva.
19. Os componentes são reutilizáveis.
20. As funcionalidades existentes continuam funcionando.
21. Existem testes unitários, de integração e de regressão.
22. Novos módulos podem utilizar o mesmo motor compartilhado.

## 21. Estratégia de implementação

Organize a implementação nas seguintes fases:

### Fase 0 — Auditoria

Mapeamento da arquitetura, módulos, formulários e serviços de IA existentes.

### Fase 1 — Fundamentos compartilhados

Implementação ou adaptação dos serviços de contexto, sugestões, validação e comunicação com os provedores de IA.

### Fase 2 — Componentes inteligentes

Criação dos componentes reutilizáveis de assistência individual nos campos.

### Fase 3 — Projeto-piloto

Aplicação em um formulário pedagógico existente, preferencialmente Plano de Aula, caso a auditoria confirme sua adequação.

### Fase 4 — Preenchimento integral

Implementação da geração em lote, preenchimento automático e dependências contextuais.

### Fase 5 — Histórico e autonomia

Implementação de versionamento, proteção de campos, edição conversacional e níveis de autonomia.

### Fase 6 — Expansão

Aplicação progressiva aos demais módulos existentes.

### Fase 7 — Presentation Studio e módulos avançados

Integração do motor compartilhado às futuras experiências de criação autônoma.

### Fase 8 — Otimização

Acessibilidade, desempenho, segurança, custos, observabilidade e testes de regressão.

## 22. Entregáveis

- Diagnóstico da arquitetura atual.
- Inventário de formulários e campos.
- Matriz de capacidades de IA por campo.
- Identificação de componentes existentes reutilizáveis.
- Proposta de arquitetura.
- Plano de implementação.
- Componentes compartilhados implementados.
- Projeto-piloto funcional.
- Documentação técnica.
- Testes automatizados.
- Relatório de segurança e privacidade.
- Relatório de desempenho e custos.
- Registro dos arquivos modificados.
- Instruções de manutenção.
- Guia para utilização em novos módulos.
- Roadmap das etapas restantes.

## 23. Autorização e limites de implementação

Realize inicialmente a auditoria e apresente o plano técnico.

Em seguida, prossiga com a implementação incremental dos fundamentos compartilhados e do projeto-piloto, desde que as alterações sejam reversíveis e não comprometam funcionalidades existentes.

Antes de realizar alterações estruturais de grande impacto, migrações destrutivas, substituição de tecnologias centrais ou mudanças significativas na infraestrutura, apresente a proposta para minha aprovação.

Não remova funcionalidades existentes.

Não sobrescreva alterações locais não relacionadas à tarefa.

Não exponha credenciais ou informações pessoais.

Execute os testes disponíveis e documente os resultados reais de cada etapa.

## 24. Diretriz final

A inteligência artificial não deverá ser tratada como uma ferramenta isolada ou um botão adicional do RotinaDocente.

Ela deverá constituir uma camada transversal de inteligência, presente em todas as experiências pedagógicas pertinentes, oferecendo máxima autonomia de criação, mínimo esforço de preenchimento e máximo controle humano.

Todo novo desenvolvimento deverá considerar essa diretriz como um requisito arquitetural permanente do projeto.