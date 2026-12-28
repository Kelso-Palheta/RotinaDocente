# Planejamentos como núcleo pedagógico — proposta

Data: 28/12/2026. Decisão autorizada: adiar a expansão do quadro e propor prioridades para a base pedagógica. Este documento propõe uma direção; não autoriza implementar todos os itens. Ferramenta complementar disponível: Antigravity com Gemini.

## Direção

O planejamento reúne a intenção pedagógica; as ferramentas transformam essa intenção em materiais e experiências. O professor define o que ensinar, para quem, com qual objetivo e em qual sequência. Desse trabalho, escolhe criar atividade, adaptação, jogo, formulário, apresentação ou quadro, sem redigitar o contexto.

Organizar o percurso do professor antes de reorganizar pastas e serviços. Evoluir a base existente gradualmente, preservando planos, materiais e formas avulsas de criação.

```mermaid
flowchart TD
    A[Planejamento anual da disciplina] --> R[Selecionar conteúdos e período]
    R --> P[Plano de aula ou sequência didática]
    P --> C[Criar a partir deste plano]
    C --> AT[Atividade regular ou adaptada]
    C --> J[Jogo avaliativo]
    C --> F[Formulário]
    C --> AP[Apresentação]
    C --> Q[Quadro visual: expansão adiada]
    P --> E[Registrar realização por turma]
    AT --> PR[Revisar e aplicar explicitamente]
    J --> PR
    F --> PR
    PR --> D[Conferir resultados e decidir envio ao Diário]
```

Semestre/bimestre organiza períodos do anual; não deve virar uma cadeia obrigatória de formulários antes de planejar uma aula. Projeto e sequência podem conter várias aulas. Materiais avulsos continuam possíveis; eventual associação posterior depende de escolha do professor.

## Base existente comprovada

Leitura estática em `31c06cf`, complementando a auditoria do quadro. Caminhos abreviados de domínio abaixo ficam em `frontend/src/dominio/aula-gamificada/`.

| Base | Evidência | O que preservar |
|---|---|---|
| Planejamento da disciplina e plano de conteúdo são abrangências distintas; duração é outro eixo | `specs/MODULO_PLANEJAMENTO_SPEC.md`; `planos.js` | Distinção conceitual, com rótulos claros |
| Anual como raiz e recorte herdando disciplina/série/ano, conteúdo, objetivos e contexto | `specs/PLANEJAMENTO_ANUAL_INTEGRADO_SPEC.md`; `planejamentoAnual.js` | Aproveitamento sem redigitação |
| Derivação regular/gamificada com origem e revisão, sem alterar a fonte | `derivarPlano.js`; `aplicacao/aula-gamificada/PlanejamentoService.js` | Rastreabilidade e cópias independentes |
| Salvamento privado, revisão otimista, idempotência e validação de origem no servidor | Mesmo serviço | Não criar banco paralelo de planos |
| Jogos recebem plano e snapshot | `specs/PLANEJAMENTO_AULA_GAME_SPEC.md`; módulo Aula Gamificada | Integração existente |
| Apresentações selecionam etapas e registram origem/revisão | `aplicacao/apresentacoes/ApresentacoesService.js` | Integração parcial já disponível |
| Quadro permite vínculo opcional ao plano | `components/recursos-visuais/EstudioConteudo.jsx` | Vínculo simples; ainda não é geração pelo conteúdo |
| Formulário aceita `planejamentoRef` com ID/título | `dominio/formularios/modelo.js` | Não comprova fluxo completo nem origem/revisão conferida pelo servidor |
| Geradores regular/adaptado examinados não oferecem entrada uniforme por plano | `app/atividades/page.js`; `app/adaptacoes/page.js` | Candidatos à primeira integração orientada pelo plano |

O namespace histórico `aula-gamificada` ainda contém regras e armazenamento do Planejamento. Isso sugere acoplamento de nomenclatura/responsabilidades, não necessidade imediata de migrar dados. Não renomear coleções ou reescrever módulos para começar.

## Organização proposta

### Planejamento da disciplina

Base anual por disciplina, série e ano letivo, reutilizável em turmas compatíveis. Conteúdos por período, objetivos, habilidades informadas/conferidas, referências, recursos e avaliação prevista. Importação produz rascunho revisável.

Hoje o vínculo anual identifica conteúdos por período, índice e texto congelados por revisão. IDs estáveis são desejáveis para evolução futura; não substituir o formato existente sem compatibilidade e testes.

### Plano de aula ou sequência

O professor seleciona o recorte anual e ajusta a aula à turma. A ficha deve responder:

- O que os alunos devem aprender? Conteúdo, objetivo e evidência esperada.
- Para quem e quando? Série, turmas, duração e data quando definida.
- Como a aula acontece? Etapas, tempo, orientação docente e recursos.
- Quais apoios serão necessários? Estratégias de acessibilidade, sem compartilhar perfis sensíveis com todas as ferramentas.
- Como verificar a aprendizagem? Atividade, discussão, produção ou outro critério.
- Quais referências sustentam o conteúdo? Fonte real, localização disponível e situação de revisão.

Regular/gamificado pode continuar no contrato atual. Na interface, destacar objetivo e desenvolvimento antes da ferramenta. Uma aula pode usar mais de um recurso; querer aproveitar um jogo não deveria exigir refazer todo o planejamento. Esse comportamento exige desenho de integração, preservando as regras atuais até sua implementação autorizada.

### Materiais da aula

Na ficha, apresentar “Criar a partir deste plano” e materiais vinculados. Ao abrir uma ferramenta, preencher o contexto permitido: tema, objetivos, série, etapas selecionadas, recursos e referências. O professor completa as opções específicas do material.

Cada material mantém edição e revisão próprias e registra a versão do plano utilizada. Editar a origem não reescreve o material; uma atualização pode ser sugerida com comparação e aceite. Gerar não significa revisar, aplicar, publicar ou lançar nota.

Não confundir armazenamento: planos são privados na nuvem; apresentações atuais oferecem salvamento no navegador; quadros usam Storage privado. A lista precisa indicar a disponibilidade real. Um vínculo não torna um arquivo local acessível em outro dispositivo.

### Realização e acompanhamento

Separar plano reutilizável de aplicação por turma/data: a mesma aula pode estar realizada na 101 e planejada na 102. Propor estados simples de realização: planejada, em andamento, realizada e precisa de retomada. Revisão editorial do plano é outro estado.

Material criado não prova conteúdo ensinado. Cobertura deve considerar conteúdos únicos e registros confirmados de realização, sem duplicar aulas ou inventar conclusão. Não altera notas nem frequência.

## Prioridades

| Ordem | Entrega | Critério verificável |
|---|---|---|
| **P0 — Confiança na base** | Conferir anual → recorte → plano → edição → salvar/reabrir/imprimir; corrigir problemas reproduzidos de rascunho, retorno e versão | Concluir sem redigitar contexto, perder edição ou alterar origem; testar falha de rede, conflito e troca de conta |
| **P1 — Clareza e qualidade** | Ficha organizada em contexto/objetivos, desenvolvimento, avaliação/apoios e referências; lista pesquisável por ano/disciplina/série/período | Origem visível, duração coerente e lacunas indicadas; preenchimento não equivale a qualidade pedagógica comprovada |
| **P2 — Primeira integração completa** | “Criar atividade” em plano salvo, com preenchimento revisável no gerador regular | Ida e volta sem perda; atividade independente com origem/revisão confirmadas; nenhuma publicação/nota automática |
| **P3 — Aplicação por turma** | Realização/retomada e materiais efetivamente disponíveis | Turmas independentes; cobertura sem duplicação; notas/frequência intactas |
| **P4 — Expandir gradualmente** | Mesmo contrato de contexto em adaptados, formulários e integrações existentes de jogos/apresentações | Cada destino valida conta/recorte/revisão e privacidade; repetição não duplica materiais |
| **P5 — Retomar quadro avançado** | Composição visual/IA e catálogo especializado | Núcleo e primeira integração homologados; critérios da auditoria do quadro preservados |

P0 é um roteiro prioritário de verificação, não uma declaração de falhas já reproduzidas. P1/P2 podem ser divididas em entregas pequenas; evitar reforma simultânea de todas as telas e motores.

**Primeira entrega recomendada:** percurso de uma aula regular com ficha organizada, salvamento confiável e impressão. Em seguida, uma atividade regular criada dessa aula. Não começar por mudança de pastas ou geração autônoma de todos os materiais.

## Evolução técnica

1. Reutilizar domínio/serviço existentes. Extrair interfaces neutras de Planejamento gradualmente, com adaptadores para os consumidores atuais; não copiar regras entre motores.
2. Definir contexto pedagógico por recorte. Resolver UID, plano, revisão e etapas no servidor; enviar só os campos necessários. ID fornecido pelo cliente não prova propriedade.
3. Material derivado guarda origem/revisão e snapshot mínimo permitido. Atualizar contexto de material existente exige aceite; fonte permanece íntegra.
4. Separar planejamento, aplicação por turma, conteúdo do material, resposta do aluno e nota. Somente o fluxo autorizado do Diário lança/publica resultados.
5. Fontes/revisão entram na base do conteúdo. Consulta automatizada a obras é etapa própria; não declarar conferido por preencher uma URL ou gerar texto. Reaproveitar referências conforme direitos de acesso, licença e validade.
6. Antes da implementação: especificação e testes novos de aceite. Mudanças de persistência/isolamento exigem revisão independente e compatibilidade com dados antigos; testes existentes preservados.

## Divisão com Antigravity/Gemini

Após aprovação do recorte, Antigravity pode preparar interface com dados sintéticos. Origem/revisões, rascunhos e persistência continuam sob revisão neste chat. Nenhum trabalho externo iniciado.

### Prompt para copiar

No RotinaDocente, leia AGENTS.md, specs/RULES.md, specs/PRD.md, specs/MODULO_PLANEJAMENTO_SPEC.md, specs/PLANEJAMENTO_ANUAL_INTEGRADO_SPEC.md e docs/plans/2026-12-28-planejamento-como-nucleo.md. Prepare somente proposta visual local para anual → recorte → plano de aula regular. Ferramenta disponível: Antigravity com Gemini, sem DeepSeek.

Use dados sintéticos e identidade visual atual. Mostre contexto/objetivos, etapas/tempos, avaliação/apoios, referências, origem/revisão e estado de salvamento; ações salvar/imprimir e futuro “Criar atividade”. Ação futura não pode parecer funcional. Lista com ano letivo/disciplina/série/período, sem preenchimentos desnecessários.

Consulte frontend/src/components/planejamento/ModuloPlanejamento.jsx e frontend/src/components/aula-gamificada/PlanejarAula.jsx. Não altere esses arquivos ou implementação produtiva. Entregue protótipo isolado em docs/prototipos/planejamento-nucleo/, instrução de visualização e capturas desktop/celular. Preserve arquivos existentes; use subpasta própria se necessário.

Sem instalar dependências, rede/IA real, dados de alunos, testes existentes, autenticação/cofre, banco, migrações, APIs, notas, jogos ou quadro. Explique limitações e o que é demonstrativo. Devolva arquivos/capturas/decisões para revisão; sem commit, push ou deploy desse pacote externo.

## Registro

Quadro marcado como pendente em `specs/TASKS.md` e na auditoria anterior. Somente documentação alterada; nenhum motor, dado ou regra implementado/reclassificado. Proposta fundamentada em leitura de código; sem homologação do Planejamento em conta real, teste de usuário, nova suíte ou build nesta tarefa documental.
