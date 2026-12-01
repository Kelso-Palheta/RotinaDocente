# Fases, riscos e pendências — 26/11/2026

Estado deste documento: proposta para aprovação; não há feature nova implementada.

## Gates e ordem recomendada

| ID | Prioridade | Evidência/risco | Tratamento e condição de saída |
|---|---|---|---|
| IA-01 | P0 | BYOK serializado em cache global e documento docente; troca de conta pode herdar configuração | Definir custódia e migração explícita; escopo por UID, logout/expiração, não copiar chave legada automaticamente; testar isolamento e redação de logs |
| IA-02 | P0 | Gateway legado descobre/tenta modelos, repete por truncamento, usa chave na URL e propaga erros | Adapter estrito com modelo explícito permitido, uma tentativa, timeout e limites; migração por consumidor, preservando contratos |
| IA-03 | P0 | Termos do provedor e público escolar; dados individuais em módulos sensíveis | Resolver gate contratual descrito no README com orientação apropriada; documentar dados permitidos antes de expandir chamadas |
| IA-04 | P0 | Autenticação heterogênea em rotas antigas: `/api/maritaca`, `/api/agentes`, `/api/adaptacoes/gerar`, `/api/calendario/importar` não demonstram verificação Firebase no arquivo de rota | Verificar middleware/consumidores e fechamento efetivo por rota; exigir identidade docente e propriedade na API nova. Chave BYOK não equivale a autorização |
| IA-05 | P1 | Categorias do inventário são heurísticas; campos dinâmicos não têm cobertura funcional comprovada | Classificar todos os campos da primeira fatia manualmente; os demais módulos permanecem desabilitados até cadastro explícito |
| IA-06 | P1 | Ausência de catálogo BNCC validado; prompt de agente pede códigos sem prova de fonte | Catálogo oficial versionado e validação de correspondência; até lá, sem alegar alinhamento certificado ou inventar código |
| IA-07 | P1 | Telemetria global local é estimativa, não controle de quota nem livro de créditos | Escopo por conta, pedido idempotente e orçamento de ação; uso desconhecido permanece indeterminado; não prometer gratuidade verificável pela chave |
| IA-08 | P1 | Prompt injection e saída que tenta alterar campo/contexto não permitido | Projeção mínima, schemas fechados, patch allowlist e conteúdo externo tratado como dado; sem execução de código gerado |
| IA-09 | P1 | Resposta tardia pode sobrescrever edição, vínculo anual ou conta atual | Revisões por campo/contexto/conta; ignorar resposta obsoleta; prévia e aplicação seletiva |
| IA-10 | P2 | “Todas as ferramentas” pode gerar UI confusa, custo excessivo e funcionalidades fictícias | Expandir por capacidade real; comandos agrupados, acessibilidade e avaliação com docente |

Prioridade não significa vulnerabilidade explorada ou análise jurídica concluída. O achado IA-04 é uma lacuna de comprovação de autorização local; o fechamento por infraestrutura intermediária ainda precisa de teste específico.

## Roadmap rastreável

| Fase | Entrega delimitada | Dependências | Porte relativo | Saída verificável |
|---|---|---|---|---|
| 0 — esta avaliação | Inventário, arquitetura e proposta de contrato | Nenhuma instalação | Concluída documentalmente | Integridade dos artefatos; código e testes preservados |
| 1 — segurança comum | BYOK por conta, transporte estrito e autorização | IA-01 a IA-04 e decisão de custódia | Alto, exige revisão independente | Duas contas isoladas; sem segredo em logs/URL; rotas negam acesso indevido; uma tentativa |
| 2 — piloto | Objetivo, orientação de uma etapa e avaliação em plano regular de conteúdo | Fase 1, classificação manual, contrato aprovado | Médio | Gerar/sugerir/revisar com diff, travas, descarte de resposta antiga e salvar separado |
| 3 — formulário parcial | Completar somente campos pedagógicos vazios selecionados | Piloto aprovado, IA-07 | Médio | Uma solicitação limitada por clique; preenchidos/travados intactos; cancelamento e erros preservam rascunho |
| 4 — currículo e biblioteca | Sugestões sobre recorte anual e fontes curriculares | IA-06, revisão da fonte/versionamento | Médio/alto | Fonte rastreável; sem modificar anual; rejeita código inexistente |
| 5 — outros módulos | Atividades, jogos e Studio, um adapter por vez | Capacidade real, teste de domínio e política de dados | Médio por módulo | Assistência não altera regras do jogo nem promete recursos ausentes |
| 6 — autonomia controlada | Rascunhos maiores, histórico de propostas e consumo | Evidência das fases anteriores; orçamento | Alto | Plano de execução revisável e limites; sem publicação ou escrita oficial automática |

Não há estimativa em horas sem decompor os gates. Nenhuma dependência, microserviço ou infraestrutura paga é necessária para preparar e validar o piloto com respostas sintéticas. Uso real de Gemini depende dos gates; “gratuito primeiro” não elimina essas condições.

## Piloto e critérios de aceite

Descritores validados manualmente contra `PlanejarAula.jsx` e `dominio/aula-gamificada/planos.js`:

| ID proposto | Caminho | Regra atual preservada | Ações / contexto permitido |
|---|---|---|---|
| planejamento.objetivo | `objetivo` | Obrigatório; máximo 1500 ou 3000 conforme origem/escala/vínculo | Sugerir, gerar e revisar; conteúdo selecionado, disciplina, série, duração e objetivo atual autorizado |
| planejamento.etapa.orientacao | `etapas[ID].orientacao` | Opcional, máximo 1000; resolver etapa por ID existente | Orientação de uma etapa selecionada; tipo/título/tempo e objetivo, sem criar IDs |
| planejamento.avaliacao | `contexto.avaliacao` | Opcional, máximo 1500 | Sugerir evidências e avaliação; objetivo e orientação escolhida |

No primeiro piloto, escopo é plano **regular de conteúdo**, não planejamento anual inteiro. Para novos planos derivados, vínculo anual já exigido continua exigido; IA não o cria nem remove. Os limites são calculados pelas mesmas condições do domínio, não fixados universalmente em 1500. ID estável da etapa evita sobrescrita após reordenação.

### Testes a criar antes de implementação

| Teste proposto | Nível | Evidência esperada |
|---|---|---|
| AU-01 descritores e patch | Unitário | Rejeitar caminhos desconhecidos, campo protegido, tipos/limites inválidos e duplicatas |
| AU-02 preservação | Unitário | Campos preenchidos/travados intactos no completar vazios; nenhuma alteração antes do aceite |
| AU-03 contexto mínimo | Integração | Só campos allowlist; não inclui alunos, notas, credenciais, diagnósticos ou documento bruto |
| AU-04 autorização | Contrato | Sem token, token revogado, UID de outra conta e plano alheio negados; origem inválida negada |
| AU-05 concorrência | Integração | Mudança de conta, plano, etapa, revisão/contexto ou edição manual descarta retorno antigo |
| AU-06 orçamento e gateway | Contrato | Uma chamada por gesto; 400/429/503/timeout/JSON inválido sem fallback ou retry; nenhuma cobrança/consumo real no teste |
| AU-07 BYOK | Integração | Troca/logout não reaproveita chave; migração não atribui legado global a usuário sem confirmação; logs e histórico sem segredo |
| AU-08 currículo | Unitário/contrato | Modelo não certifica BNCC sem catálogo; código inexistente recusado quando catálogo habilitado |
| AU-09 UI | E2E | Selecionar proposta, comparar, aplicar só campo escolhido, desfazer rascunho, salvar explicitamente e reabrir |
| AU-10 acessibilidade | E2E/manual | Teclado, rótulos, foco, anúncio de progresso/erro, movimento reduzido e viewport móvel |
| AU-11 regressão | Suíte existente | Vínculo anual, revisão/idempotência, planejamento regular/gamificado, jogos avulsos, notas e histórico preservados |
| AU-12 abuso | Contrato | Anexo malicioso, saída extra e pedido para extrair segredo não ampliam escopo; payload/resposta limitados |

Os testes acima são propostas, não testes executados. Alterar testes existentes exige autorização específica quando necessário; não usar testes mais fracos para acomodar implementação. Antes da entrega de código: ciclo Red/Green, suíte completa exigida pelo projeto, lint/build e revisão independente das partes críticas.

## Pendências anteriores preservadas

- Segurança V3: alterações e validações locais anteriores; sem commit/push/deploy nesta etapa. A suíte 2354 aprovados/11 ignorados é evidência anterior, não nova execução desta auditoria.
- Autenticação forte do aluno e RBAC institucional seguem separados; não resolvidos por esta proposta.
- Firebase Storage do Estúdio e armazenamento de imagens adaptadas continuam pendentes. Manter funcionamento local; lembrete após próximas implementações, sem data fixa.
- Validação real de geração/narração com projeto Gemini permitido e disponibilidade atual de modelos continua pendente. Modelos fixos e normalizações antigas exigem revisão; não inventar catálogo futuro nesta avaliação.
- Catálogo curricular/BNCC depende dos gates e permanece próxima expansão após segurança.
- Auditoria V3 e roadmap do Presentation Studio permanecem válidos onde não conflitarem; esta camada é transversal, não substitui esses documentos nem marca funções futuras como entregues.

## Registro desta mudança

26/11/2026: preservado material original, inventário estático gerado, inspeção manual do piloto e fluxos de IA, termos oficiais consultados, diagnóstico/arquitetura/risco/roadmap registrados e `specs/TASKS.md` atualizado. Sem implementação, instalação, migração, chamada de geração paga ou alteração de testes.
