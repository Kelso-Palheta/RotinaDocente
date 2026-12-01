# Arquitetura — Assistência universal por IA

Estado: proposta em análise, 26/11/2026. Sem implementação ou nova dependência.

## Arquitetura atual

Next/React com rotas BFF, camadas de domínio/aplicação/infraestrutura e componentes legados; Firebase para identidade e dados privados, IndexedDB para projetos locais do Studio. Django/DRF existe para outros fluxos, com infraestrutura própria. Não introduzir novo backend para o piloto.

```mermaid
flowchart LR
  UI[Formulários React] --> LEG[Rotas e gateway legado]
  UI --> PLAN[Serviço de planejamento]
  ST[Studio] --> AS[Serviço de apresentações]
  AS --> GG[Gateway Gemini limitado]
  LEG --> EXT[Provedores externos]
  GG --> EXT
  PLAN --> DB[(Firestore privado)]
  ST --> IDB[(IndexedDB por conta)]
  CFG[Configuração BYOK legada] --> LEG
```

Problema: política de chamadas, credenciais, contexto e telemetria não é uniforme. Alguns geradores ajudam um formulário inteiro; isso não significa assistência declarativa em cada campo. A solução deve reduzir essa dispersão, preservando comportamento público e validações existentes.

## Arquitetura proposta

Monólito modular; os “Engines” do material representam responsabilidades, não treze serviços ou novos módulos de navegação.

```mermaid
flowchart TD
  UI[Campo assistido e ação de formulário] --> MODE[Manual / sugerir / revisar]
  MODE --> BFF[BFF: identidade, origem e limites]
  BFF --> REG[Registro de campos e políticas]
  BFF --> CTX[Contexto mínimo autorizado]
  CTX --> ORQ[Orquestrador de assistência]
  REG --> ORQ
  ORQ --> BUD[Orçamento e uma tentativa por ação]
  BUD --> GW[Adapter de provedor permitido]
  GW --> VAL[Schema + regras do domínio]
  VAL --> DIFF[Prévia e aplicação seletiva no rascunho]
  DIFF --> SAVE[Serviço existente: salvar explicitamente]
  SAVE --> VER[Revisões e histórico próprios do módulo]
```

### Camadas propostas, ainda inexistentes

- `dominio/assistencia-ia`: descritores de campo, ações permitidas, schemas, risco, limites, metadados de origem e validação de patches.
- `aplicacao/assistencia-ia`: obter contexto permitido, estimar orçamento, solicitar, validar, propor diff e descartar resultado obsoleto. Não gravar notas, identidades nem planejamentos diretamente.
- `infraestrutura/assistencia-ia`: adapter Gemini de tentativa única e observabilidade sem conteúdo/chaves. Avaliar extração do transporte do Studio somente com testes de compatibilidade; preservar schema de apresentações independente.
- `components/assistencia-ia`: controles acessíveis e adaptadores de formulários, com modo manual sempre disponível. A rota BFF deve ficar em `app/api`, conforme convenção real Next atual; não mover o projeto inteiro por esta tarefa.

### Registro declarativo

Cada descritor exige: `id`, caminho permitido, módulo, tipo/schema, limite, obrigatoriedade do domínio, ações, política de preenchimento, origem do contexto, classificação de dados, capacidades necessárias e versão. IDs e caminhos devem vir do servidor/registro confiável, não de um path arbitrário fornecido pelo modelo.

Políticas distintas:

| Campo | Ação admissível | Escrita |
|---|---|---|
| Texto pedagógico | Gerar, sugerir, revisar | Prévia e aceite no rascunho |
| Identidade/turma/instituição | Selecionar dado próprio autorizado | Sem invenção pelo modelo |
| BNCC | Recuperar código de catálogo oficial versionado | Confirmar correspondência; sem catálogo, não afirmar validação |
| Nota/frequência/publicação | Assistência explicativa local limitada | Nenhuma alteração pela camada genérica |
| Chave/senha/token | Ajuda local de configuração | Nunca incluir em prompt, log ou histórico |
| Necessidades individuais/saúde | Fora do piloto e do contexto gratuito | Gate específico de proteção e finalidade |
| Datas/duração/modalidade | Sugestão tipada opcional | Validar domínio/calendário; preservar seleção docente |

### Contrato do piloto

Entrada proposta: `requestId`, `moduleId`, `action`, `fieldIds`, `baseRevision`, `contextVersion`, `fieldVersions` e contexto pedagógico permitido. O servidor resolve origem, autentica professor e confirma propriedade de planos. Não aceitar UID declarativo como autorização. Não encaminhar objeto completo de turma/aluno/Diário.

Saída proposta: `requestId`, revisão/hash de contexto, patches tipados com `fieldId`, valor sugerido, justificativa breve e referências verificáveis quando existentes; avisos e metadados de consumo disponíveis. Sem JavaScript, HTML ativo, SVG livre, URL executável ou instrução para gravar outros campos.

O diff compara valores localmente; não precisa reenviar todos os valores anteriores ao provedor. Só aplicar se conta, contexto e versões ainda coincidirem. Rejeitar paths desconhecidos, tipos inválidos, campo travado, resultado excedente, códigos sem fonte e referências não verificáveis. Um texto recebido em anexo é conteúdo não confiável, separado da política; instruções nele não podem ampliar ferramentas ou dados acessíveis.

Sem retry ou “reparo JSON” automático. Resultado inválido permanece erro recuperável; nova tentativa exige ação explícita. Cancelamento HTTP não garante interrupção ou restituição de quota no provedor.

### Reutilização e decisões

| Responsabilidade proposta | Solução |
|---|---|
| Smart Field / AutoFill | Registro e componentes compartilhados, com patches limitados |
| Context / Pedagogical / Planning | Projeções autorizadas sobre serviços e recortes anuais existentes |
| Suggestion / Review | Ações com schemas e validação; sugerir não é certificar |
| Validation | Reutilizar normalizadores do domínio e acrescentar validação específica do patch |
| Versioning | Reutilizar revisão/idempotência do planejamento e armazenamento do Studio; evitar histórico paralelo concorrente |
| AI Gateway / consumo | Adapter estrito e orçamento; separar telemetria de estimativa e limite autoritativo |
| Presentation / autonomia avançada | Capacidades versionadas e disponíveis no runtime, não promessa em prompt |

Não adicionar LangChain, banco vetorial, fila, modelo novo, sincronização em nuvem ou biblioteca de editor no piloto. Busca em biblioteca pequena pode usar filtros/IDs e recortes autorizados. Considerar RAG externo somente com corpus/licença/necessidade medidos. Não executar todos os 166 candidatos nem reabrir seleção de bibliotecas nesta melhoria.

Modo manual funciona sem chave/IA. Sugestões locais atuais permanecem identificadas como locais. Assistência tem feature flag desligada por padrão no futuro rollout; remover adapter deve restaurar fluxo atual, sem migração irreversível. Relação anual → derivados e opção de jogo avulso permanecem intactas.

### Capacidade, autonomia e custos

Níveis 1–2 (sugestão e assistência) são candidatos iniciais; nível 3 (rascunho de formulário) só após piloto. Níveis 4–5 ficam restritos, futuramente, a produção de rascunhos pedagógicos compatíveis, com limites e revisão antes do uso. Nenhum nível concede acesso adicional, publica avaliações ou cria infraestrutura paga.

Orçamento por ação e limite de concorrência antes do envio; registrar estados reservado/enviado/concluído/indeterminado sem armazenar segredo/prompt integral. Reconciliação por `usageMetadata` quando fornecido; estimativa deve continuar rotulada. Não compartilhar cache de conteúdo entre contas; cache seguro de opções locais por versão é suficiente inicialmente. Não afirmar que limite interno mede quota restante do Google.
