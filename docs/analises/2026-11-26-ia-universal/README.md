# Auditoria — Camada universal de assistência por IA

Data: 26/11/2026. Estado da auditoria original: **diagnóstico e proposta**. Após aprovação, a base e o piloto começaram; estado atual em [entrega local](../2026-11-27-ia-universal-implementacao.md).

## Decisão recomendada

A proposta é tecnicamente viável, com adaptação: uma camada compartilhada de assistência, integrada aos serviços existentes, em vez de um segundo sistema de planejamento ou de vários motores independentes. Começar pelo planejamento regular de conteúdo. Expandir por capacidade comprovada, sem prometer geração automática em qualquer campo.

O pedido atual autoriza avaliar e atualizar documentação. A seção 23 do material é parte da proposta recebida; não substitui aprovação do diagnóstico. Nenhum código de aplicação, teste, dependência, banco ou implantação foi alterado nesta avaliação.

## Entregáveis

- [Arquitetura atual e proposta](architecture.md): reaproveitamento, contratos, decisões e limites.
- [Riscos, fases, pendências e aceitação](ROADMAP_E_PENDENCIAS.md).
- [Rastreabilidade das 24 seções](RASTREABILIDADE.md).
- [Inventário resumido](INVENTARIO_RESUMO.json).
- [Ocorrências de campos JSX](CAMPOS_JSX.csv), [formulários JSX](FORMULARIOS_JSX.csv), [cobertura por arquivo](COBERTURA_POR_ARQUIVO.csv).
- [Controles HTML legados](CAMPOS_HTML_LEGADO.csv), [metadados de campos Django](CAMPOS_BACKEND.csv), [chamadas e telemetria](CHAMADAS_E_TELEMETRIA.csv).
- [Material original preservado](PROPOSTA_ORIGINAL.txt), [extrator estático JSX](inventariar-campos.cjs).
- Proposta de contrato: `specs/IA_ASSISTENCIA_UNIVERSAL_PROPOSTA.md`, ainda não aprovada.

## Alcance e evidências

Leitura integral do material novo; confrontação com código de configuração de IA, gateways, Studio, serviços de planejamento e contratos existentes. Plano Diretor e auditoria V3 anteriores consultados para compatibilidade; este trabalho não repete a auditoria individual dos 166 candidatos. O briefing original do Studio e sua especificação atual orientam a separação entre capacidade entregue e futura. Prints anteriores são referências de interface, não evidências de execução atual.

Varredura AST: 461 fontes JS/TS, sem falhas; 484 ocorrências de controles em 88 arquivos, incluindo 479 elementos nativos e cinco wrappers; 25 declarações de formulário. Complemento: 28 controles HTML estáticos e 153 declarações de campos em modelos/serializers Django. As 64 ocorrências de chamadas incluem `fetch` geral e telemetria: **não são 64 integrações de IA**.

Os números não representam campos únicos, telas renderizadas nem cobertura de assistência. Um `.map()` pode produzir vários campos; componentes e DOM dinâmicos podem produzir outros. `required` ausente no JSX não prova campo opcional. Categorias do CSV são hipóteses para triagem; precisam de validação funcional e de domínio antes de habilitar assistência. O piloto recebeu definição manual de campos; a classificação funcional integral das demais telas permanece pendente. Nenhum relatório reivindica “100% dos campos com IA”.

### Achados de implementação

| Evidência local | Situação observada | Consequência |
|---|---|---|
| `frontend/src/infraestrutura/ai/AIConfigRepository.js`, `dominio/ai/AIConfig.js` | Configuração inclui chave bruta em serialização; cache local usa chave global sem UID | Resolver BYOK e troca de conta antes de expandir |
| `frontend/src/lib/ai-provider-central.js` | Retry, descoberta e cascata de modelos; chave Gemini em URL; repetição por truncamento | Incompatível com orçamento previsível de uma ação; migrar gradualmente |
| `frontend/src/infraestrutura/apresentacoes/GeminiGratisGateway.js` | Chamada limitada, catálogo fechado, cabeçalho de chave, erros tratados, sem fallback | Reutilizar política de transporte, separando schemas por domínio |
| `frontend/src/aplicacao/apresentacoes/ApresentacoesService.js` | Verifica docente, busca plano próprio, projeta campos permitidos e valida resultado | Base concreta para contexto mínimo e saída estruturada |
| `frontend/src/aplicacao/aula-gamificada/PlanejamentoService.js` | Serviço existente com revisão, origem anual, idempotência e salvamento explícito | Preservar serviço; IA só propõe alterações no rascunho |
| `frontend/src/components/aula-gamificada/PlanejarAula.jsx` | Editor compartilhado entre regular e gamificado, com campos dinâmicos e validação de domínio | Adaptador único; manter distinção disciplina/ano e plano de conteúdo |
| `frontend/src/dominio/ai/telemetriaConsumo.js` | Estimativa local global de consumo | Não é limite financeiro nem quota autoritativa por conta |
| `frontend/src/app/api/{agentes,adaptacoes/gerar,calendario/importar}/route.js` e `/api/maritaca` | Não há verificação explícita de identidade Firebase nos handlers examinados; chave do provedor é exigida | Auditar também middleware/exposição; não usar esses contratos como padrão da nova rota |

### Capacidades por módulo

| Área | Reaproveitar agora no desenho | Próxima capacidade | Limite |
|---|---|---|---|
| Planejamento | Biblioteca, anual e recortes versionados, editor e serviço | Sugerir objetivos, orientações e avaliação | Preservar vínculo anual e plano normal sem jogo |
| Aula Gamificada | Banco, geração, modalidades e preparação de sala | Transformar recorte aprovado em roteiro/desafios compatíveis | Não inventar modalidade executável; jogo avulso continua independente |
| Apresentações | Geração estruturada, anexos locais, templates e animação por etapas | Assistência em título, texto, explicação e narração | Três sólidos procedurais não equivalem a editor 3D livre; timeline cinematográfica é futura |
| Lousa/mapas | Editor docente e arquivos locais | Propor estruturas editáveis com prévia | Storage ainda pendente; não presumir sincronização |
| Atividades/adaptações | Formulários e geradores existentes | Assistência em instruções, alternativas e feedback | Dados individualizados e informações de saúde fora do contexto gratuito |
| Diário/redação | Registros, acesso, histórico e publicação já existentes | Sugestão pedagógica genérica, sem dados identificáveis | Não escrever notas/frequência ou substituir avaliação humana automaticamente |
| Calendário/horários | Cadastros, importação e grades | Recuperar dados próprios e sugerir organização validada | Datas, carga horária e conflitos devem ser verificados por regras determinísticas |
| Analytics/agentes | Indicadores e interfaces existentes | Explicações de dados autorizados e minimizados | Não enviar base bruta; estimativa não prova causa nem nota |
| Laboratórios/AEE completo/marketplace | Propostas do Plano Diretor | Adaptadores posteriores, conforme módulo real | Não anunciar capacidades apenas por incluir instrução no prompt |

## Gemini gratuito: viabilidade condicionada

Os termos consultados restringem uso dos clientes da API em serviços direcionados ou provavelmente acessados por menores de 18 anos. Nos serviços gratuitos, conteúdo pode passar por revisão humana e ser usado no desenvolvimento de produtos; não se deve enviar informação pessoal, sensível ou confidencial. Isso exige esclarecer a aplicação dos termos ao SaaS escolar antes da expansão. Separar interface docente e player discente não comprova, por si só, adequação contratual; mudar para plano pago também não resolve automaticamente a restrição etária. [Termos oficiais](https://ai.google.dev/gemini-api/terms).

Proposta técnica pode avançar em desenho, testes sintéticos e modo manual; habilitação real fica condicionada ao gate contratual. Remoção de nomes e checkbox não bastam para garantir anonimização. É necessário impedir que dados protegidos entrem no contexto, inclusive em anexos e campos livres.

Cotas variam por projeto/modelo, não por chave. O aplicativo não consegue inferir faturamento ou certificar custo zero pela aparência da chave. Conferir projeto e elegibilidade no provedor; sem ativação automática de cobrança, serviços pagos ou troca de modelo. [Limites oficiais](https://ai.google.dev/gemini-api/docs/rate-limits), [preços oficiais](https://ai.google.dev/gemini-api/docs/pricing).

JSON estruturado facilita validação de formato, mas não prova correção factual, pertinência didática ou correspondência BNCC. Catálogo oficial versionado e conferência continuam necessários. [Saída estruturada](https://ai.google.dev/gemini-api/docs/structured-output).

## Atualização do trabalho anterior

Segurança de notas/registro de acessos tem evidências locais anteriores: suíte 2354 aprovados/11 ignorados e build aprovado. **Não reexecutada nesta auditoria documental.** Não equivale à aprovação da camada universal nem a implantação das correções. BYOK, autenticação forte de aluno, RBAC institucional, catálogo curricular validado e Storage continuam pendentes; ver roadmap. A evolução de imagens adaptadas segue adiada conforme solicitação anterior.
