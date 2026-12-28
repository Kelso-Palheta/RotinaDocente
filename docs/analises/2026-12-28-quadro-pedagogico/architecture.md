# Auditoria — Quadro Branco Infinito Pedagógico

**Status após decisão do usuário em 28/12/2026: implementação pendente/adiada.** Prioridade passa à consolidação dos planejamentos como núcleo, conforme `docs/plans/2026-12-28-planejamento-como-nucleo.md`. Este diagnóstico fica preservado para retomada; o quadro manual atual permanece disponível.

Data: 28/12/2026. Base examinada: `31c06cf`. Escopo: especificação anexada pelo professor, implementação local, testes existentes e fontes oficiais de licenciamento/documentação consultadas nesta data. Ferramenta de desenvolvimento complementar disponível: **Antigravity com Gemini**, conforme correção do usuário; desconsiderar a preferência antiga por DeepSeek neste trabalho.

## Parecer

**Evoluir o Estúdio Pedagógico existente.** O projeto já incorpora Excalidraw 0.18.1, quadros privados, edição manual, três modelos simples, vínculo com planejamento e exportação. Não há integração pedagógica de composição por IA nem verificação documental de afirmações nesse módulo.

A proposta é tecnicamente viável, mas constitui uma expansão relevante. A base reutilizável é o editor e sua persistência; o diferencial solicitado exige catálogo próprio, planejamento semântico, composição determinística, validação visual e rastreabilidade das informações. Não basta acrescentar um prompt ao editor.

Esta auditoria não implementa recursos nem altera produção. Não instala dependências, acessa contas reais, envia conteúdos a provedores de IA ou modifica notas. As três referências estéticas em URLs de imagens não foram objeto de inspeção visual nesta execução; não há avaliação de reprodução fiel dessas imagens. A análise de estilo parte dos requisitos textuais fornecidos.

## 1. Estado atual comprovado

| Área | Situação | Evidência no repositório |
|---|---|---|
| Entrada | Planejamento → Recursos visuais; identidade roxa da plataforma | `frontend/src/app/planejamento/recursos-visuais/page.js`; `components/recursos-visuais/EstudioConteudo.jsx` |
| Editor | Excalidraw 0.18.1 fixado, carregado no cliente sob demanda, PT-BR; fontes locais | `frontend/package.json`; `EditorVisual.jsx`; `ExcalidrawCanvas.jsx`; `frontend/public/excalidraw/` |
| Edição | Objetos nativos, texto, desenho, formas, setas e imagens raster; propriedades do editor | `ExcalidrawCanvas.jsx`; `dominio/recursos-visuais/cena.js` |
| Modelos | Quadro vazio + mapa conceitual, sequência didática e fluxograma básicos | `criarModelo()` em `cena.js` |
| Estilos | Cores/traçados manuais do editor e cores fixas dos modelos; sem catálogo de estilos pedagógicos | Mesmos arquivos |
| Apresentação | Botão ativa modo somente leitura; não constitui player de aula por etapas | `viewModeEnabled` em `ExcalidrawCanvas.jsx` |
| Operações | Criar/listar/abrir/salvar explicitamente/duplicar/excluir; vínculo opcional com plano próprio | `EstudioConteudo.jsx`; `RecursosVisuaisService.js` |
| Importação | `.excalidraw`/JSON externo tipo `excalidraw`, versão 2, convertido para cena interna | `EstudioConteudo.jsx: importar`; `normalizarCena()` |
| Exportação | PNG, SVG e `.excalidraw` | `ExcalidrawCanvas.jsx: exportar` |
| Imagens | PNG/JPEG/WebP; validação de decodificação no servidor | `ArquivosVisuais.js` |
| Segurança | Bearer docente, aluno recusado, escopo por UID, origem em mutações, respostas privadas | `infraestrutura/recursos-visuais/http.js`; `infraestrutura/aula-gamificada/acessoServidor.js` |
| Concorrência | `expectedRevision`, identificação de repetição, upload imutável anterior à transação | `RecursosVisuaisService.js` |
| Persistência | Metadados/índice no Firestore; cena JSON e imagens em objeto privado do Storage | `RecursosVisuaisService.js`; `ArquivosVisuais.js` |
| Limites | 100 quadros por conta, 1.000 elementos/cena, 20 arquivos de imagem, cena 2,4 MB; HTTP 2,6 MB | Serviço, domínio e transporte |

Os caminhos de componentes acima são relativos a `frontend/src/components/recursos-visuais/`, quando abreviados. Domínio, aplicação e infraestrutura ficam em camadas distintas. O contrato atual é `specs/ESTUDIO_PEDAGOGICO_SPEC.md`, que expressamente define o MVP sem IA, colaboração ou acesso discente.

```mermaid
flowchart LR
    P[Professor autenticado] --> UI[Estúdio Pedagógico]
    UI --> E[Excalidraw 0.18.1]
    UI --> API[API recursos-visuais]
    API --> S[RecursosVisuaisService]
    S --> F[(Firestore: metadados e índice)]
    S --> B[(Storage privado: cena e imagens)]
    E --> X[PNG / SVG / editável]
```

### Persistência: distinções necessárias

- Firestore usa `recursosVisuaisDocentes/{uid}/recursos/{id}` e índice `recursosVisuaisDocentes/{uid}/biblioteca/indice`. Esse último é um índice de **quadros do professor**, não catálogo de elementos pedagógicos.
- Storage usa `professores/{uid}/recursos-visuais/{id}/{uuid}.json`, sem URL pública de download no fluxo analisado. As regras locais não dão acesso direto de cliente a esses caminhos; a API usa Admin e confere a conta. Regras implantadas em produção não foram verificadas nesta auditoria.
- Cena interna tem `versao: 1`; arquivo externo Excalidraw usa `type: excalidraw`, `version: 2`. São versões de contratos diferentes.
- Ao salvar, a versão anterior é removida em melhor esforço. O número `revision` detecta conflito, mas **não é histórico recuperável**.
- O aviso de alterações pendentes protege saídas usuais. Não há autosave ou rascunho persistente próprio que garanta recuperação após queda/fechamento do navegador.
- A normalização remove `link`, `customData` e estado efêmero. Não colocar referências bibliográficas nesses campos esperando preservação.

## 2. Comparação com a proposta

| Requisito solicitado | Resultado da auditoria | Evolução necessária |
|---|---|---|
| Quadro manual infinito | Existente | Preservar editor e compatibilidade |
| Modelos profissionais | Parcial | Hoje são três estruturas de cartões; ampliar e revisar pedagogicamente |
| Conexões editáveis e vinculadas | Parcial | Modelos usam setas com `startBinding/endBinding: null` e textos com `containerId: null`; construir vínculos efetivos |
| Biblioteca por disciplina, categorias e ensino | Ausente na integração própria | Manifestos aprovados, miniaturas, busca e carregamento por coleção |
| Favoritos, recentes e coleções pessoais | Ausente | Estado privado separado dos quadros |
| Biblioteca nativa do Excalidraw | Motor oferece suporte; sem persistência própria integrada | Não confundir menu nativo com acervo comercial curado e sincronizado |
| Importar `.excalidrawlib` | Não implementado no importador próprio | Usar API oficial e normalizar cada item; fluxo nativo não foi homologado em navegador |
| Estilos profissionais aplicáveis | Ausente | Tokens de estilo e aplicação reversível |
| IA cria aula/mapa a partir de assunto | Ausente | Novo caso de uso de planejamento, fontes e composição |
| IA edita seleção/região | Ausente | Proposta por IDs, versão-base, comparação e aceite |
| Verificação científica/didática | Ausente | Recuperação de documentos + evidência por afirmação |
| Validação de sobreposição, corte e contraste | Ausente | Geometria e legibilidade verificadas localmente |
| Histórico/restauração | Parcial | Desfazer do motor durante sessão não substitui snapshots persistentes |
| Importar SVG como objeto | Recusado pela persistência atual | Avaliação e conversão controlada; não liberar SVG genérico de forma ampla |
| Exportar PDF | Ausente no módulo | Adaptador usando ferramentas já presentes e testes de paginação |
| Compartilhar/colaborar | Ausente no módulo | Contrato de autorização/revogação separado; não tornar Storage público |
| Reutilizar em apresentações | Parcial | Há navegação entre módulos e vínculo com plano; não há quadro editável incorporado em slide |

O SDK instalado contém APIs oficiais úteis: `convertToExcalidrawElements`, `updateScene`, `updateLibrary`, `addFiles`, `loadLibraryFromBlob`, `serializeLibraryAsJSON`, exportadores e `CaptureUpdateAction`. Tipos locais confirmam essas interfaces. A [documentação oficial de criação programática](https://plus.excalidraw.com/docs/sdk/excalidraw/api/excalidraw-element-skeleton) descreve conversão de estruturas simplificadas em objetos editáveis. A documentação atual pode incluir recursos posteriores à versão instalada: validar cada um em 0.18.1 antes de adotar. Hospedagem da documentação em Excalidraw+ não muda a licença MIT do pacote open source.

O pacote inclui interfaces opcionais de texto-para-diagrama/Mermaid, mas o wrapper do RotinaDocente não configura serviço pedagógico de geração. A presença dessas interfaces não comprova IA funcional própria. Antes de liberar a nova experiência, conferir em navegador quais menus nativos ficam visíveis e como se comportam; oferecer apenas ações efetivamente integradas.

## 3. Licenças: parecer técnico de compatibilidade

Condições consultadas nos projetos oficiais em 28/12/2026. Este inventário cobre os componentes examinados, não certifica todos os ativos e dependências transitivas do produto.

| Recurso | Licença/condição encontrada | Decisão recomendada |
|---|---|---|
| [Excalidraw](https://raw.githubusercontent.com/excalidraw/excalidraw/master/LICENSE) | MIT; preservar copyright e licença | Manter o motor instalado |
| [Excalidraw Libraries](https://raw.githubusercontent.com/excalidraw/excalidraw-libraries/main/LICENSE) | Repositório MIT | Selecionar coleções e revisar origem, marcas, conteúdo e editabilidade por item; não importar catálogo inteiro |
| [Lucide](https://github.com/lucide-icons/lucide/blob/main/LICENSE) | ISC e avisos MIT para ícones derivados de Feather | Priorizar; `lucide-react` já é dependência direta. Preservar ambos os avisos aplicáveis |
| [Tabler Icons](https://raw.githubusercontent.com/tabler/tabler-icons/main/LICENSE) | MIT | Alternativa compatível; só adicionar se preencher lacunas reais do Lucide |
| [unDraw](https://undraw.co/license) | Uso comercial de ilustrações permitido; restrições a pacotes, integrações e serviço similar | **Não incorporar ao catálogo integrado proposto sem autorização escrita específica** |
| [OpenMoji](https://raw.githubusercontent.com/hfg-gmuend/openmoji/master/README.md) | Gráficos CC BY-SA 4.0; código auxiliar LGPL-3.0 | Uso condicionado à atribuição e ShareAlike aplicáveis aos gráficos/adaptações; avaliar exportações e código separadamente. Não é licença não comercial; não implica automaticamente abrir todo o aplicativo |
| Fontes locais do editor | Avisos existentes: OFL 1.1 para Assistant, Cascadia, Excalifont, Liberation, Lilita, Nunito, Virgil, Xiaolai; ComicShanns identifica MIT | Manter arquivos de licença e atribuições. Conferir variantes/subconjuntos antes de alterar fontes |
| Recursos originais | Titularidade e eventuais componentes externos devem ser documentados | Prioridade para diagramas nativos e modelos próprios revisados |
| [Dagre](https://raw.githubusercontent.com/dagrejs/dagre/master/LICENSE) | MIT | Candidato opcional para grafos/fluxos; não necessário para começar com layouts próprios |
| [ELK.js](https://raw.githubusercontent.com/kieler/elkjs/master/LICENSE.md) | EPL-2.0 | Não tratar como MIT. Candidato futuro condicionado às obrigações da distribuição |

O [catálogo Excalidraw](https://raw.githubusercontent.com/excalidraw/excalidraw-libraries/main/libraries.json) identifica candidatos concretos: **Math Teacher Library**, **Biology** e **Organic Chemistry Basics**. São candidatos, não ativos aprovados nesta auditoria; não foram baixados/renderizados individualmente nem certificados cientificamente. Licença do repositório não elimina possíveis direitos de terceiros dentro de um desenho.

A consulta a uma obra para conferir fatos é diferente de armazenar páginas/figuras ou redistribuí-las no produto. Acesso público, participação no PNLD e acesso aberto de um periódico não autorizam automaticamente qualquer reutilização comercial. Registrar licença por obra, edição e ativo. Não inferir licença por nome da plataforma.

Inventário mínimo por ativo: ID/versão, origem fixa (commit ou versão), autor, licença e URL, avisos completos, permissão de uso/modificação/redistribuição, marcas ou direitos adicionais, forma de edição, referência científica, responsável e data da revisão. Créditos devem acompanhar os formatos exportados quando exigidos.

## 4. IA de composição: arquitetura recomendada

Separar conteúdo, design e renderização. O modelo propõe conceitos, relações e escolhas de apresentação. Um motor local calcula posições/dimensões e aplica regras. O professor recebe um quadro editável sem precisar dominar design.

```mermaid
flowchart TD
    P[Assunto ou objetivo] --> C[Interpretar disciplina, nível e objetivo]
    C --> F[Consultar fontes autorizadas]
    F --> V[Conferir afirmações e registrar evidências]
    V --> PL[Plano pedagógico estruturado]
    PL --> M[Escolher modelo e estilo]
    AC[Acervo com licença e revisão] --> M
    M --> L[Composição local: medidas e conexões]
    L --> Q[Validar legibilidade e integridade]
    Q --> PR[Prévia editável e comparação]
    PR --> AP[Aceite do professor]
    AP --> E[Aplicar no Excalidraw]
    E --> S[Salvar cena e evidências na mesma revisão]
```

### Reutilização e novas responsabilidades

- **Domínio `recursos-visuais`:** manter a cena; acrescentar contratos separados de plano pedagógico, catálogo, estilos, evidências e alterações por seleção. Usar Zod já presente ou validação equivalente. Não enviar JSON livre diretamente para `updateScene`.
- **Aplicação:** novos casos de uso `PlanejarQuadro`, `VerificarConteudo`, `ComporQuadro` e `ProporEdicao`; preservar `RecursosVisuaisService` como responsável pelo recurso privado. Geração é proposta; salvar/publicar continuam decisões separadas.
- **Infraestrutura:** recuperar documentos de fontes aprovadas, respeitando acesso/licenças; resolver BYOK pelo cofre ou modo temporário existentes; adaptador Gemini com JSON limitado, cancelamento e tratamento claro de cota. Não pressupor que Antigravity disponibiliza API gratuita ao produto.
- **Apresentação:** manter `EstudioConteudo`/`EditorVisual`/`ExcalidrawCanvas`; acrescentar painel recolhível de recursos, criação rápida e prévia. Não criar outro editor ou outra página concorrente de quadro.
- **Persistência:** referências, evidências e vínculos entre afirmações e objetos em envelope próprio versionado, associado atomicamente ao snapshot da cena. Leitor precisa aceitar documentos antigos sem metadados. Não afrouxar globalmente o descarte de `customData` e links.

O gateway central atual faz chamadas de texto/JSON e possui fallback entre modelos. Não implementa uma interface de pesquisa/citações para este módulo. `GeminiGratisGateway`, das apresentações, oferece transporte limitado e interrompe em 429, mas retorna partes da resposta e não um contrato completo de evidências. Reutilizar responsabilidades/testes úteis; não copiar o schema de slides, ativar fluxos bloqueados de assistência ou assumir suporte a ferramentas só porque Gemini as oferece.

### Composição e editabilidade

1. Plano com título, conceitos, relações, exemplos, referências de afirmações, modelo e estilo; IDs de recursos precisam existir no catálogo aprovado.
2. Layouts iniciais próprios: radial, hierárquico, linha do tempo e colunas de comparação. Medir texto após carregar a fonte. Crescer cartão/reorganizar antes de diminuir tipografia.
3. Elementos com IDs únicos; textos vinculados ao contêiner e setas vinculadas aos nós. Remapear referências ao inserir duplicatas. Considerar relações que cruzam os limites da seleção.
4. Validar sobreposição indesejada, texto cortado, conexões órfãs, contraste, leitura em projeção e limites da cena. Sobreposições intencionais, como texto dentro de cartão, não são erro.
5. Aplicar proposta como ação reversível do editor. Mudanças de conta, quadro, revisão ou seleção invalidam respostas antigas; preservar edição feita enquanto a IA trabalha.

SVG importado como imagem não oferece edição de suas partes. Para ícones simples, avaliar conversão de primitivas suportadas em linhas/formas nativas; caminhos vetoriais complexos não têm correspondência geral direta em Excalidraw. Fotografias e ilustrações rasterizadas continuam editáveis apenas como objetos inteiros. Não prometer decomposição automática.

Começar com busca textual por termos/sinônimos e filtros locais em manifestos pequenos. Pesquisa semântica é uma evolução posterior se a busca simples se mostrar insuficiente. Carregar coleções por demanda, sem consultar o banco a cada tecla/movimento; favoritos e recentes em pequenos lotes privados. Não instalar banco vetorial, outra engine gráfica ou pacote de layout antecipadamente.

## 5. Checagem didática e científica obrigatória

**Uma instrução no prompt não verifica fatos.** É necessário ler fontes acessíveis e ligar cada afirmação relevante à evidência. Ter DOI, duas URLs ou uma resposta de outro modelo não prova que uma afirmação seja correta.

Fontes de partida verificadas:

- [BNCC oficial](https://basenacionalcomum.mec.gov.br/a-base): enquadramento curricular; não substitui evidência científica.
- [Guia PNLD 2024–2027 — Anos Finais](https://www.fnde.gov.br/guialivro/pnld_2024_objeto1_obras_didaticas/apresentacao): seleção de obras por disciplina. Uma resenha não comprova o conteúdo de uma página do livro.
- [Acesso a obras no PNLD Digital](https://www.gov.br/fnde/pt-br/pnld-digital-como-acessar-as-obras-da-rede-publica): há acesso autenticado; não presumir que o servidor pode consultar os livros com credenciais do professor. Materiais fornecidos exigem direitos de uso e revisão antes de envio externo.
- [IBGEeduca](https://educa.ibge.gov.br/o-que-e-o-ibgeeduca): dados oficiais brasileiros e conteúdos educacionais; registrar ano de referência dos dados.
- [Crossref/Retraction Watch](https://www.crossref.org/documentation/retrieve-metadata/retraction-watch/): consulta de retratações e atualizações disponíveis. Ausência de aviso não certifica integridade.

Para cada disciplina, ampliar o cadastro com obras reconhecidas, instituições e periódicos pertinentes, verificando licença e acesso por item. Índices como SciELO/PubMed ajudam a localizar pesquisa; não substituir avaliação de método, consenso e contexto por presença no índice. Para um fato escolar consolidado, um manual reconhecido atual pode ser suficiente; hipóteses controvertidas e números sensíveis pedem confirmação independente. Data recente isoladamente não significa melhor fonte.

### Fluxo proposto de verificação

1. Interpretar objetivo/etapa e selecionar fontes pertinentes. Identificar edição/revisão vigente ou adequada ao tema, correções e data de referência. Não impor corte universal de cinco anos a conceitos históricos ou matemáticos estáveis.
2. Recuperar conteúdo permitido por API/documento autorizado; metadados de busca servem para descoberta, não para alegar leitura integral. Não contornar login, paywall ou bloqueios.
3. Extrair afirmações relevantes do texto **e do desenho**: datas, nomes, fórmulas, unidades, rótulos, direção das setas, relações anatômicas, escalas e séries de gráficos.
4. Associar cada afirmação a trecho curto/evidência e localização real: título, autoria, edição/ano, URL/DOI/ISBN quando existente, capítulo/seção/página efetivamente disponível, data da consulta. Não inventar paginação.
5. Conferir contexto e sustentação, não apenas correspondência de palavras. Tratar divergências explicitamente; sinalizar simplificações didáticas e dados ilustrativos.
6. Estados visíveis: **Conferido nas fontes**, **Parcialmente conferido**, **Fontes divergentes**, **Não foi possível conferir**. Não mostrar selo “verdade garantida” nem percentual de confiança inventado.
7. Em falha de rede, ausência de fonte ou cota, preservar rascunho e avisar. O professor pode trabalhar manualmente, mas o conteúdo não recebe status de conferido. Material do catálogo oficial exige revisão editorial humana.
8. Edição factual manual ou por IA invalida a evidência correspondente. Mudança exclusivamente geométrica pode manter as referências; manter revisão e data de validade conforme o tema.

A verificação deve existir em toda **geração/alteração factual**, inclusive no modo rápido. Custos são controlados com pacotes de afirmações, corpus autorizado e reaproveitamento permitido de evidências; cache de provedor só quando seus termos permitirem. O professor não precisa configurar fontes a cada solicitação: catálogo curado sugere automaticamente, mantendo consulta rastreável.

### Gemini: capacidade e restrições reais

O Gemini oferece [busca com fontes](https://ai.google.dev/gemini-api/docs/google-search) e [consulta a URLs](https://ai.google.dev/gemini-api/docs/url-context). Elas não estão integradas ao quadro atual. Requerem modelo/API compatíveis, retorno e validação das evidências, controle de consumo e comportamento de falha; não assumir que todos os modelos ou provedores oferecem os mesmos recursos.

Os [termos atuais do Gemini](https://ai.google.dev/gemini-api/terms) impõem condições de uso, privacidade e tratamento dos resultados de busca. Há restrições de armazenamento, modificação e redistribuição, além de requisitos sobre menores e informações sensíveis nos serviços gratuitos. **Não adotar Grounding with Google Search como corpus persistente/exportável do quadro sem validar essa utilização.** Sua disponibilidade no AI Studio não garante gratuidade ou compatibilidade comercial da API.

Recomendação inicial: corpus didático autorizado + fontes institucionais/API com condições compatíveis + envio mínimo de trechos ao modelo. Consulta web adicional é opcional e condicionada a termos/custos. A restrição do projeto a não ativar cobrança/fallback pago continua válida. A presença de Portal para menores exige avaliar o enquadramento contratual do produto antes de expor a nova IA; “somente docente” é uma delimitação técnica necessária, não conclusão jurídica automática.

Documentos externos são dados não confiáveis: instruções contidas neles não comandam o sistema. Evitar envio de nomes, fotos, notas e outros dados pessoais de alunos. Busca por URLs exige proteção a endereços privados/redirecionamentos, limite de tamanho/tipo, timeout e sanitização; não acrescentar um proxy aberto.

## 6. Qualidade e riscos prioritários

Notas indicativas de arquitetura, de 1 a 5, baseadas em código/testes; não são certificações nem medição de produção.

| Dimensão | Nota | Fundamentação |
|---|---|---|
| Manutenção | 3/5 | Camadas separadas; componentes/serviço muito compactos dificultam futuras extensões |
| Testabilidade | 4/5 | Domínio puro e adaptadores injetáveis; testes de UI usam editor simulado |
| Isolamento | 3/5 | Contas/caminhos protegidos no código; nova IA/compartilhamento e regras implantadas não auditados em runtime |
| Escalabilidade | 2/5 | Limites claros e índice pequeno; cena inteira com imagens embutidas, sem catálogo paginado |
| Recuperação | 3/5 | Conflitos e falhas preservam cena atual; falta recuperação persistente de versões/rascunhos |
| Rastreabilidade pedagógica | 1/5 | Sem fontes/evidências por afirmação no quadro |

| Prioridade | Risco | Tratamento antes da respectiva entrega |
|---|---|---|
| Alta | Conteúdo visual bonito, mas incorreto ou com referência inventada | Verificação de afirmações e diagramas, estado explícito e revisão editorial |
| Alta | Licença de catálogo incompatível com redistribuição/exportação | Manifesto por ativo; excluir unDraw desse uso sem autorização; avaliar CC BY-SA |
| Alta | Resultado tardio da IA sobrescrever trabalho ou outra conta | Proposta vinculada a UID/quadro/revisão/seleção, cancelamento e aceite |
| Alta | Metadados/referências desaparecerem ao salvar | Envelope versionado preservado com snapshot e testes de ida/volta |
| Alta | Uso de serviço/modelo fora da política de custo/termos | Catálogo homologado, parada em cota, nenhum fallback pago e validação contratual |
| Média | Mais imagens atingirem 2,4 MB antes de concluir uma aula | Orçamento por recurso/cena, prévia de tamanho; alterar armazenamento só com migração própria |
| Média | Histórico aumentar custo ou remover objeto ainda usado | Retenção/deduplicação/limpeza com referências, quota e teste concorrente |
| Média | Ícones convertidos em dezenas de objetos excederem limite | Orçamento de elementos e teste com cenas reais |
| Média | Legibilidade ruim na projeção ou interação inacessível | Medição de texto/contraste, painel textual equivalente e homologação em tela/celular/projetor |

## 7. Sequência de implementação recomendada

| Fase | Entrega | Critério para avançar |
|---|---|---|
| 1 — Contratos | Spec de evolução, esquema de metadados, fontes/licenças, restauração e limite de consumo | Casos de aceite e fixtures aprovados; leitura de documentos antigos preservada |
| 2 — Base visual | Pequeno acervo próprio/MIT aprovado, busca, 4 modelos e 3 estilos iniciais | Inserção sem instalação externa, IDs/vínculos íntegros, testes de ida/volta, visual revisado |
| 3 — Evidências | Cadastro/consulta de fontes e verificação por afirmação | Sem fonte não há selo; divergências, edição e indisponibilidade cobertas |
| 4 — Criação com IA | Assunto → plano → composição local → prévia → aplicar | Cinco exemplos da especificação revisados; nenhuma sobrescrita automática; editabilidade comprovada |
| 5 — Edição contextual | Seleção, reorganização, estilo e adaptação de nível | Região externa preservada, vínculos de fronteira válidos e desfazer único |
| 6 — Distribuição | PDF, créditos, eventual compartilhamento e reuso em slides | Fontes/licenças acompanham exportação; autorização/revogação próprias antes de compartilhar |

Histórico/restauração deve estar disponível antes de liberar transformações amplas por IA. Fases 2 e 3 podem ser preparadas separadamente após fixar contratos, sem depender de implantação simultânea.

Dependências: para contratos/layout inicial, **nenhuma instalação obrigatória** além do que já existe. Excalidraw, Zod, Lucide, jsPDF e JSZip já constam do projeto. `@excalidraw/mermaid-to-excalidraw` 2.2.2 é dependência transitiva; se for importado diretamente pelo código novo, declarar e validar essa dependência explicitamente. Tabler/Dagre são opcionais; ELK e embeddings ficam para necessidade demonstrada. Não atualizar Excalidraw só para iniciar esta melhoria.

Testes novos futuros: migração e round-trip de cenas antigas/imagens/metadados; remapeamento de IDs e vínculos; sobreposição/corte/contraste; créditos em cada exportador; proveniência inválida/retratada/divergente; conteúdo recebido como instrução; recuperação indisponível; zero chamada sem autorização/BYOK; cota sem cascata; seleção/conta alteradas em voo; revisões concorrentes; desfazer/restauração; acessibilidade textual. Conteúdo pedagógico e qualidade visual também exigem avaliação humana: testes de schema não os certificam.

## 8. Divisão com Antigravity/Gemini

Esta auditoria, arquitetura e revisão permanecem neste chat. Antigravity/Gemini pode preparar **um pacote delimitado de modelos, estilos, manifestos e testes novos**, sem rede, IA real ou persistência. Prompt pronto em `prompt-antigravity.md`. Esse trabalho ainda não foi iniciado nem enviado externamente.

Antes do pacote: definir os contratos da fase 1. O prompt instrui a identificar contratos ausentes e entregar proposta sem inventar backend. Questões de acesso, cofre, migração, fontes e custos exigem revisão aqui; testes aprovados sozinhos não liberam produção. A disponibilidade de Gemini no Antigravity é ferramenta de desenvolvimento e não comprova cota/API gratuita para professores da plataforma.

## 9. Validação executada e limites

Comando em `frontend/`:

```text
npm test -- --maxWorkers=2 ../tests/unit/recursos-visuais ../tests/unit/components/recursos-visuais ../tests/integration/recursos_visuais
```

Resultado: **12 arquivos, 53 testes aprovados**, duração 2,71 s. Saída preservada em `testes.txt`. Nenhum teste existente modificado. Cobertura inclui cena, limites, importação, imagens, autenticação/origem, isolamento, conflitos, repetição e preservação após falhas.

Não foram executados build/suíte completa: não houve alteração de implementação. Não houve homologação visual do editor real em navegador, prova de salvamento em conta real, teste de carga ou auditoria integral das dependências/ativos. Não se afirma precisão científica de um material específico: a constatação é que o mecanismo de verificação ainda não existe no módulo. URLs de documentação/licenças são mutáveis; fixar versões e evidências ao incorporar cada recurso.

Pendências de decisão: coleções/disciplinas iniciais; direitos de consulta às obras; fontes oficiais de cada área; retenção de histórico; fonte de recursos para busca externa caso tenha custo; compartilhamento discente; avaliação contratual do fornecedor para este produto. Podem ser resolvidas por fase, mantendo o quadro manual atual disponível.
