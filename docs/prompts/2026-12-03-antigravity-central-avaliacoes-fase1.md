# Antigravity — Central nativa de Avaliações/Formulários, Fase1

Projeto `/Users/kelsopalheta/Developer/RotinaDocente`. O proprietário aprovou a Fase1 após auditoria e corrigiu: **“não precisa lançar nota no diário, não é uma atividade avaliativa com nota”**. Depois esclareceu: **“não precisa de nota para o diário, isso não tira o valor da avaliação”**. Preservar critérios, escalas, reflexão e autoavaliação numérica opcional0–10. É avaliação pedagógica, **sem conversão em nota oficial, ranking acadêmico ou sincronização de notas**, inclusive sem criar sala fictícia para usar serviços dos jogos. Cadastro de turmas/alunos existente é apenas fonte autorizada de leitura.

Leia integralmente AGENTS.md e:
- `specs/CENTRAL_AVALIACOES_FASE1_SPEC.md`;
- `specs/CENTRAL_AVALIACOES_MODELOS_JOGOS_ESCOLARES.md`;
- `specs/CENTRAL_AVALIACOES_FASE1_TESTS_SPEC.md`;
- `docs/plans/2026-12-03-central-avaliacoes-fase1.md`;
- RULES/PRD/TESTS_SPEC, auth/Portal/Firestore reais indicados no plano.

**Implementar localmente:** construtor manual nativo com seções e perguntas tipadas; modelos Comissão Organizadora/Estudantes para1ºEM editáveis em cópias; escalas de percepção1–5 com NA, autoavaliação numérica opcional0–10 e reflexão final textual; publicação versionada com prazo e destinatários reais de uma turma; rascunho/envio identificado pelo Portal; acompanhamento de recebidos/pendentes e leitura autorizada das respostas pelo professor. Funciona remotamente sem professor ao vivo. Link é rota autenticada, não autorização pública. Os cards devem aparecer nas mesmas abas Pendentes/Realizadas/Encerradas das atividades do aluno.

**Ficam para depois:** IA transversal/geração automática, gráficos/médias, QRCode, PDF/Excel, pares, anonimato e instituições compartilhadas. Nenhuma nota oficial ou lançamento no Diário é parte deste módulo por decisão posterior do usuário. Não instalar Google Forms/SurveyJS/outro backend ou dependências novas, não criar botões de recursos ainda não funcionais. Não é o lote de adaptação multijogo nem o ajuste de slides.

Versão publicada imutável, revisões otimistas e isolamento por professor/turma/aluno. Auth no backend e vínculo/matrícula atuais; IDs/nome no body não comprovam identidade. Nova coleção é server-only, dados da UI por lista positiva. Mutações validam origem real e corpo limitado. Sem logs de dados pessoais/chaves. Recibos/envio atômicos e idempotentes:30 respostas concorrentes, retry pós-falha, duplicação do mesmo aluno e encerramento concorrente precisam preservar exatamente confirmações canônicas. Não gravar contador compartilhado por resposta.

Medir custos1/30/60 alunos e listagens paginadas. Sem polling no aluno/dashboard ou varredura de todas as respostas para contar recebimento; atualização docente é manual. Registrar limites/bytes/retries e consumo por ator/responsável no módulo Atividades existente. Não prometer gratuidade.

**TDD:** criar os testes novos CF-01..CF-15 da spec; RED→GREEN antes de código. Não modificar testes existentes sem autorização específica. Se fixtures antigas precisarem adaptação, apontar arquivos/assertions exatos; não usar bypass produtivo para passar testes. Rodar novos/dirigidos/suíte/build/lint/diffcheck e emulador real local com projeto demo/JDK portátil existente. Capturas reais390/768/desktop e percurso UI→HTTP→serviço→store; ignorados não contam como aprovados.

**Preservar a árvore atual:** existem alterações não publicadas de apresentações e suas revisões. Não editar, resetar, limpar, stashear ou publicar esse trabalho; registrar hashes e limitar o diff à Central e integrações explicitamente descritas. Não criar outra autenticação/duplicar cadastro. Índices só declarados se necessários; nada aplicado na produção.

**Entrega local, sem commit/push/deploy, dependências novas, IA real, chave privada, migração ou banco de produção.** Atualizar specs/TASKS, conclusão e evidências com comandos/contagens/custos/capturas e pendências. A implementação volta para revisão neste chat antes de publicação. O repasse autoriza construir o código local; não autoriza registrar notas ou mexer em permissões globais.
