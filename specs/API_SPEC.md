# 🌐 Especificação de APIs e Contratos (API_SPEC) — SimuladoApp.Edu

## 1. Integração com Maritaca AI / LLM

### 1.1 Endpoint de Correção de Redação
- **URL:** `https://chat.maritaca.ai/api/chat/inference`
- **Método:** `POST`
- **Headers:**
  ```http
  Authorization: Key <MARITALK_API_KEY>
  Content-Type: application/json
  ```
- **Payload Request:**
  ```json
  {
    "model": "sabiazinho-4",
    "messages": [
      { "role": "system", "content": "Prompt com os critérios INEP..." },
      { "role": "user", "content": "Texto da redação e tema..." }
    ],
    "temperature": 0.2,
    "max_tokens": 2048
  }
  ```
- **Formato da Resposta:**
  ```json
  {
    "scores": {
      "c1": 160,
      "c2": 160,
      "c3": 160,
      "c4": 200,
      "c5": 160,
      "total": 840
    },
    "feedback": "Análise detalhada por competência..."
  }
  ```

---

### 1.2 Endpoint de Extração de Planejamento Anual
- **Modelo:** `sabiazinho-4`
- **Objetivo:** Converter ementas, BNCC e textos brutos em lista estruturada de tópicos com duração estimada em aulas.

---

## 2. Contratos de BYOK (Bring Your Own Key) & Gateway Unificado

### 2.1 Headers Canônicos de IA e Autenticação Docente (Pacote A)
Todas as requisições `POST` enviadas pelo frontend às sete rotas legadas de IA (`/api/corrigir`, `/api/extrair`, `/api/agentes`, `/api/adaptacoes/gerar`, `/api/maritaca`, `/api/ai/test`, `/api/calendario/importar`) exigem:
1. **Origem própria obrigatória (`Origin`)**: esquema + host + porta normalizados idênticos ao `Host` real válido recebido pelo servidor (ou `URL.origin` em transporte sintético sem `Host`). `Origin` ausente, `"null"`, protocolo divergente ou origem externa retornam `403 Forbidden` antes da autenticação. `x-forwarded-host` não é aceito como substituto.
2. **Sessão docente verificada (`Authorization: Bearer <token>`)**:
   - `x-user-ai-auth-provider: firebase | django` (opcional; padrão `firebase`; valores fora da lista retornam `401`).
   - Firebase: verificado via `verifyIdToken(token, true)` (com revogação) e UID canônico válido.
   - Django: verificado via `GET /api/v1/auth/perfil/` em URL confiável do servidor (timeout 5s, `redirect: 'error'`, leitura em stream limitada a 64 KiB e validação do schema `ProfessorSerializer` com `id` inteiro positivo e `email` válido). Falha de infraestrutura/upstream retorna `503`; token inválido/perfil sem identidade válida retorna `401`.
   - Cookies do Portal do Aluno ou headers BYOK isolados sem `Bearer` docente retornam `401`.
3. **Headers BYOK da conta ativa** (exceto `/api/ai/test`, que recebe a chave candidata no corpo JSON):
```http
Authorization: Bearer <TOKEN_DOCENTE_VERIFICADO>
x-user-ai-auth-provider: firebase | django
x-user-ai-provider: gemini | openai | anthropic | maritaca | openrouter
x-user-ai-key: <CHAVE_PESSOAL_DA_CONTA_ATIVA>
x-user-ai-model: <MODELO_OPCIONAL>
```
4. **Respostas privadas e erros sanitizados**: todas as respostas (sucesso e erro) incluem `Cache-Control: private, no-store` e `X-Content-Type-Options: nosniff`, com mensagens públicas fixas/tipadas sem expor segredos, prompts ou payloads brutos de erro externo.

### 2.2 Resposta de Bloqueio por Ausência de Chave (RN-29)
Quando o professor tentar invocar qualquer funcionalidade de IA sem possuir uma chave configurada nos headers ou no perfil:
- **Status HTTP:** `400 Bad Request`
- **Payload:**
  ```json
  {
    "error": "AI_KEY_REQUIRED",
    "message": "Você precisa conectar sua chave de IA para utilizar este recurso."
  }
  ```

### 2.3 Endpoint de Teste de Conexão: `POST /api/ai/test`
Valida a chave do professor com uma requisição de baixo consumo (ping de validação).
- **Request Body:**
  ```json
  {
    "provider": "gemini",
    "apiKey": "AQ...",
    "model": "gemini-1.5-flash"
  }
  ```
- **Response Sucesso (200):**
  ```json
  {
    "ok": true,
    "provider": "gemini",
    "model": "gemini-1.5-flash",
    "latencyMs": 420,
    "message": "Conexão estabelecida com sucesso!"
  }
  ```
- **Response Erro (400 ou 401):**
  ```json
  {
    "ok": false,
    "error": "Chave de API inválida ou sem saldo disponível no provedor selecionado."
  }
  ```

---

### 2.4 Extração de Imagem: `POST /api/extrair`
- Requer sessão docente autenticada (`autenticarDocenteIA`) e headers BYOK canônicos. Recebe `imageBase64` (sem prefixo data URL), `mediaType` (`image/jpeg` | `image/png` | `image/webp`), `finalidade` (`redacao` | `motivador` | `documento`) e declaração criptográfica obrigatória `revisaoArquivo` (`ia-revisao-arquivo-b2.2-v1`).
- Contrato estrito ativo (B3.3a — `frontend/src/app/api/extrair/route.js` com `criarHandlerExtrair({ exigirRevisaoArquivo: true })` → `validarDeclaracaoRevisaoOCR`): recusa pré-provedor (`400`, `requerRevisaoArquivo: true`, `private, no-store`, sem ecoar imagem) qualquer pedido sem `revisaoArquivo`, com `confirmadoPeloDocente !== true`, `garanteAnonimizacao !== false`, finalidade inválida/divergente, bounds `numeroPagina`/`totalPaginasVisao` (> 10) ou divergência de `digestBitmapBase64` (SHA-256 do bitmap achatado) / `digestSnapshot`. (Na transição histórica B2.2 mantinha default `false` apenas enquanto consumidores B3 migravam.) A correspondência criptográfica comprova integridade do snapshot revisado — não comprova anonimização ou consentimento legal.
- `finalidade: "documento"` ou `"motivador"`: transcreve livro, lista ou material didático, preservando nomes e números. `finalidade: "redacao"` mantém a transcrição fiel de redação manuscrita.
- Sucesso: `{ "text": "texto transcrito" }`. Erros reais do provedor são propagados; falta de chave usa o contrato `AI_KEY_REQUIRED`.
- Os fluxos de `/redacao` e `/adaptacoes` preparam documentos/imagens 100% localmente no navegador antes de abrir revisão visual com zoom + tarjas opacas + exportação de novo bitmap achatado (removendo EXIF e metadados) + confirmação por página. PDFs digitais puros (inclusive com texto curto) permanecem locais sem OCR; PDFs mistos preservam ordem original; limite de cliente: 15MB/documento, 7MB/imagem, 10 páginas visuais com OCR por envio.
- `POST /api/adaptacoes/extrair-documento` exige `autenticarDocenteIA` pré-I/O, aceita `multipart/form-data` com orçamento real de corpo de **16 MiB** via stream (`lerFormDataLimitado`, com recusa antecipada por `Content-Length` e contagem efetiva de bytes mesmo sem header ou com header mentiroso, cancelando o stream em 413 antes do parsing) e limite de arquivo de **15 MiB** (`413` antes da extração), suporta aliases `file|arquivo|documento`, mantém Word (`.docx`/`.doc`) e texto (`.txt`/`.md`) sem envio a modelos, recusa PDFs no servidor (`422`) orientando extração no navegador sem OCR servidor e responde com `respostaJsonPrivadaIA` (`private, no-store`, `nosniff`) sem vazar conteúdo, nome de arquivo ou exceção bruta.
- `POST /api/adaptacoes/imagem`, `POST /api/adaptacoes/verificar-imagem` e `POST /api/adaptacoes/imagem-fallback` exigem `autenticarDocenteIA` antes de ler corpo/credenciais/pixels/rede, respondem via `respostaJsonPrivadaIA` e sanitizam erros/logs (sem vazar URLs com chave/prompt, base64, corpo upstream ou exceções brutas), preservando contratos de validação/domínio v1/v2 e fallback histórico sem novo uso na UI. *(Autenticação/sanitização B3.3b1 não certifica minimização/anonimização de prompts/pixels nem política histórica de URL; essas frentes seguem pendentes.)*

## 3. Contratos de Atividades Adaptadas & Educação Inclusiva

### 3.1 Endpoint de Geração de Atividade Adaptada: `POST /api/adaptacoes/gerar`
Transforma ou cria atividade escolar adaptada segundo os preceitos do DUA e necessidades selecionadas.
- **Headers:** Requer headers canônicos de BYOK (`x-user-ai-provider`, `x-user-ai-key`).
- **Request Body:**
  ```json
  {
    "origem": "atividade_existente | do_zero",
    "conteudoOriginal": "Texto da atividade ou tema da BNCC",
    "disciplina": "Ciências",
    "anoLetivo": "6º Ano",
    "habilidadeBNCC": "EF06CI02",
    "necessidades": ["tea", "di"],
    "nivelSuporte": 2,
    "hiperfoco": "Dinossauros",
    "observacoes": "Lê com apoio de imagens e frases curtas",
    "qtdQuestoes": 3,
    "tipoQuestoes": "mista | objetiva | discursiva"
  }
  ```
- **Response Sucesso (200):**
  ```json
  {
    "ok": true,
    "atividadeAdaptada": {
      "titulo": "Ciclo da Água — Atividade Adaptada",
      "habilidade": "EF06CI02",
      "instrucoesAluno": "Passo a passo visual e leitura facilitada...",
      "questoes": [
        {
          "numero": 1,
          "tipo": "objetiva",
          "enunciado": "Enunciado em ordem direta com negrito estratégico...",
          "apoioVisualDescricao": "Ilustração do sol aquecendo a água do rio.",
          "alternativas": [
            { "letra": "A", "texto": "A água sobe em vapor." },
            { "letra": "B", "texto": "A água vira pedra." },
            { "letra": "C", "texto": "A água desaparece para sempre." }
          ],
          "gabarito": "A",
          "dica": "Lembre-se da fumaça da panela quente."
        }
      ]
    },
    "guiaMediacao": {
      "objetivo": "Compreender as etapas do ciclo da água sem a barreira da leitura densa.",
      "materiaisConcretosSugeridos": ["Copo com água morna e plástico filme para simular chuva."],
      "tempoSugeridoMinutos": 35,
      "estrategiasBloqueio": "Se o aluno demonstrar sobrecarga, faça pausas sensoriais a cada 2 questões."
    }
  }
  ```

### 3.2 Endpoint de Perfis de Alunos (PEI Rápido): `/api/adaptacoes/alunos`
- **`GET /api/adaptacoes/alunos`**: Lista os alunos inclusivos cadastrados pelo professor autenticado.
- **`POST /api/adaptacoes/alunos`**: Cadastra ou atualiza o perfil do estudante (nome, turma, necessidades multi-select, nível de suporte, hiperfoco, notas).
- **`DELETE /api/adaptacoes/alunos?id={id}`**: Remove perfil de aluno.


## POST /api/calendario/importar

Exige sessão docente verificada (`autenticarDocenteIA`), mesma origem (`Origin`/`Host`), BYOK do provedor central de IA e declaração obrigatória `revisaoConteudo` (`ia-revisao-calendario-b3.3b2-v1`, escopo `calendario-importacao`, `confirmado: true`, `impressaoDigital` SHA-256 canônico sobre `{ text, disciplina, anoLetivo }` via `revisaoImportacaoIA.js`, reutilizando `serializarJsonCanonico`/`calcularImpressaoDigitalSnapshot`).

- **Canonização e limites:** `text` obrigatório até `60.000` caracteres (trim, sem truncamento silencioso), `disciplina` opcional (`Geral` por padrão, até `200` caracteres) e `anoLetivo` explícito de 4 dígitos (inteiro ou string numérica convertida para inteiro, sem fallback implícito e sem coerção de objetos/arrays).
- **Bloqueios pré-provedor (`400`, `private, no-store`, `nosniff`):** ausência de declaração (`CONTENT_REVIEW_REQUIRED`), versão/escopo/confirmação/digest inválidos, coerção inválida ou divergência de snapshot (`CONTENT_REVIEW_MISMATCH`) bloqueiam antes da IA. Chave ausente: `400 AI_KEY_REQUIRED`; conteúdo de IA inválido: `422`; falha upstream: `429`/`502` sem ecoar conteúdo, identificador local ou chave.
- **Projeção fechada no transporte:** envia ao provedor apenas `SYSTEM_PROMPT`, `response_format: { type: 'json_object' }`, `temperature: 0.2`, `max_tokens: 6000` e prompt montado exclusivamente com `{ text, disciplina, anoLetivo }` validados — sem texto original bruto, identificador/nome da turma, professor, nome de arquivo ou `revisaoConteudo`/`digest`. Retorno: `{ topicos: [{ ordem, titulo, descricao, duracaoEstimadaAulas }] }` com `private, no-store`. Salvar ocorre apenas após prévia e ação separada no cliente. *(A conferência certifica correspondência ao snapshot revisado — não comprova anonimato nem autorização contratual.)*

Arquivos PDF/imagem/DOCX/TXT/MD são lidos localmente no cliente (incluindo revisão visual B3.1 antes do OCR) sem organização automática após upload ou OCR.

### Publicação de notas — RN-67
`POST /api/publicar-notas` mantém o contrato de entrada/saída e inclui `recuperacao` no documento `notasAluno/{professor}_{turma}_{aluno}`: objeto individual `{rec1?, rec2?}`, nunca o mapa de recuperações dos demais alunos. `GET /api/aluno/boletim` retorna esse campo no objeto `notas` existente. Campo ausente em publicação legada equivale a nenhuma recuperação; republicar atualiza o snapshot.

### Publicação por recorte (RN-68)
`POST /api/publicar-notas` aceita opcionalmente `periodo: "ano" | 1 | 2 | 3 | 4` (também strings numéricas) e `alvos: [{turmaId, alunoId}]`. Ausência de período preserva compatibilidade anual. A resolução de homônimos usa a turma inteira antes de filtrar os alvos.

Em publicação bimestral, máscaras atômicas de campos atualizam somente `bimestres.<período>`, recuperação do semestre correspondente e metadados, preservando outros bimestres/recuperação. A resposta mantém contadores existentes e acrescenta `resultados: [{turmaId, alunoId, nome, status: "ok" | "semData" | "error", error?}]`. Resultado individual orienta repetição apenas das falhas.


## Atividades — RN-69
- `GET /api/aluno/atividade/:id?token=...`: exige acesso emitido e vínculo vigente; token novo com segredo aleatório ou legado com sessão/vínculo revalidado no banco. Resposta pública por lista de campos permitidos. Sem cache. Arquivada permite apenas devolutiva já existente.
- `POST /api/aluno/entregar`: recebe `activityId`, `token` e respostas. Identificadores opcionais enviados pelo cliente devem coincidir com o acesso. Validação de contexto, prazo e respostas dentro da transação. 401 sem credencial, 403 acesso/contexto inválido, 400 resposta/prazo inválido, 409 entrega existente. Nunca sobrescreve correção.
- `GET /api/aluno/boletim`: valida `loginKey` da sessão contra vínculo vigente exato professor/turma/aluno. Aplica a mesma projeção pública, encontra tokens novos/legados e conserva feedback de atividade arquivada com entrega.
- `GET /api/aluno/boletim` (RN-75): cada seção lida isoladamente. Falha em notas, atividades, entregas, tokens ou redações retorna `falhas.<seção> = true` com HTTP 200 e as demais seções preservadas; a seção afetada vem vazia, nunca como conteúdo confirmado. `success` continua indicando resposta autenticada, não sucesso integral.

### Recuperação semestral por atividades (RN-81)
- `POST /api/aluno/entregar` (recuperação): `finalidade`, `conjuntoRecuperacaoId` e `semestre` são derivados da atividade autorizada. Valores enviados pelo cliente só são aceitos se coincidirem; divergência retorna 403. Recuperação não tem bimestre: o campo não é gravado nem aceito como substituto do semestre.
- `GET /api/aluno/atividade/:id` e `GET /api/aluno/boletim` projetam `finalidade`, `conjuntoRecuperacaoId` e `semestre` da atividade de recuperação, além do prazo e do valor de cada parcela. A resposta individual nunca inclui destinatários colegas, gabarito, rubrica ou material privado.
- Atividade de recuperação só é acessível ao aluno presente em `destinatariosIds`, mesmo que exista token emitido para outro aluno ou link direto por ID. A atividade regular continua acessível à turma inteira.
- Lançamento em `rec1`/`rec2` não tem rota pública: passa pela persistência versionada do Diário, com prévia, revalidação de entregas e confirmação explícita de substituição. Corrigir não lança; lançar não publica no Portal.

## RN-73 — Redação
- `POST /api/corrigir`: exige sessão autenticada, BYOK obrigatório, competências e profundidade validados e, em B3.3a (`criarHandlerCorrigir({ exigirRevisaoConteudo: true })`), declaração `revisaoConteudo` (`ia-revisao-b2.1-v1`) íntegra correspondente ao snapshot textual revisado (`CONTENT_REVIEW_REQUIRED` / `CONTENT_REVIEW_MISMATCH` -> `400` pré-provedor). Envio direto de `imageBase64` (com ou sem `text` ou `revisaoConteudo`) no POST público é recusado pré-provedor com `409 DIRECT_IMAGE_REQUIRES_B2_2`; fotos/manuscritos passam pela interface via fluxo em etapas (revisão visual B2.2 → `POST /api/extrair` → cópia textual revisada B2.1 → `POST /api/corrigir`). O helper interno `generateCorrection` retém suporte compatível de transcrição apenas internamente (inventariado), não exposto no POST público. Retorna `result + scores` válidos (completa/parcial/anulada), sem persistir; erro de avaliação inválida retorna 422 sem nota zero artificial. `GET /api/aluno/redacao/:id`: exige vínculo atual, identidade e estado publicado; projeção pública. Boletim retorna redação atual publicada e lista autorizada `redacoes` para histórico. (Demais endpoints de geração/extração do app ainda não certificados por B3.3a.)

## RN-82 — Cópia de atividade de recuperação

Sem novo endpoint HTTP. `copiarRecuperacaoParaOutraTurma` lê origem própria e destino, reconhece retry do mesmo ID/contexto/conteúdo antes de nova escrita e usa criação transacional RN-81. Nova criação carrega a versão conferida, nunca uma versão renovada silenciosamente. A UI mantém semestre/ano/turma do snapshot de destino; mudança exige nova conferência. Destinatários/tokens pertencem ao destino. Nenhuma escrita no Diário/entregas/boletim ao copiar.

## Planejamento privado da Aula Gamificada (2026-11-25)
- `GET /api/aula-gamificada/planos`: resumos dos planos do docente autenticado.
- `GET /api/aula-gamificada/planos/:id`: `{plano}` privado, com revisão e etapas.
- `POST /api/aula-gamificada/planos`: `{plano,expectedRevision?,requestId}` → `{plano}`. Novo plano recebe ID do servidor; edição exige revisão exata. Repetição idêntica é idempotente; reutilização de requestId com outro corpo e revisão desatualizada retornam 409. POST exige mesma origem.
- Criação de sala aceita `planoId/planoRevision`. Jogo, experiência e sequência de questões devem coincidir com a versão privada salva. Servidor congela snapshot próprio; ignora snapshot forjado enviado pelo cliente.
- Respostas privadas usam `Cache-Control: private, no-store`. Alunos não acessam estes endpoints nem recebem snapshot nas projeções.

### Módulo Planejamento: retrocompatibilidade
Endpoints de planos existentes também aceitam planos regulares e escalas longas conforme `MODULO_PLANEJAMENTO_SPEC.md`, com o mesmo isolamento/revisão/idempotência. Não há nova API pública de leitura. Formatos antigos sem tipo/escala continuam gamificados de aula. Referenciar plano regular ao criar sala retorna 422; criar sala avulsa sem planoId permanece permitido.

### Reutilização de planejamento regular
`POST /planos` aceita origem mínima `{planoId,revision,etapaIds}` ao criar uma nova versão gamificada. Origem é verificada na conta docente na mesma transação e armazenada com título/escala verdadeiros. Cliente não controla esse snapshot. Repetição do pedido retorna a mesma cópia antes de revalidar a fonte. Edições da cópia preservam origem imutável e não dependem da revisão atual do original. Não há criação automática de sala ou questões.

### POST /api/aula-gamificada/planos/gerar-anual
Docente Firebase autenticado, mesma origem e headers BYOK canônicos. JSON: `{disciplina, anoEscolar, anoLetivo, tipo: normal|gamificado, texto, nomeMaterial?}`. Texto de 30 a 60000 caracteres; limite HTTP compartilhado de 400000 bytes. Resposta privada/no-store `{rascunho, avisos}`: anual da disciplina em quatro bimestres, sem ID ou vínculo externo. Conteúdos precisam constar literalmente no material; campos de currículo inventados, duplicação e bimestres incompletos são recusados. Nenhuma escrita no banco nesta operação; salvamento posterior usa POST /planos existente. Sem BYOK: 400 com `error: AI_KEY_REQUIRED`.

## Assistência ao planejamento — base local (27/11/2026)

`POST /api/assistencia-ia`: exige Bearer Firebase docente verificado e Origin correspondente ao Host real; aluno recebe 403 e sessão inválida 401. JSON do piloto contém `{contexto, revisado:true}`; transporte lê no máximo 24 KB quando habilitado em testes. Contexto permite somente campo/etapa/limite/disciplina/série/conteúdo/objetivo/valor atual. Nenhum acesso a banco é feito por esta rota.

**Estado produtivo:** gate contratual fechado, resposta 503 com mensagem de revisão de termos e nenhum envio ao provedor. Não há parâmetro ou variável de ambiente para ativá-lo. Testes injetam `habilitado:true` e gateway falso para validar o contrato `{sugestao:{contexto,texto}}`; não constituem habilitação real. Respostas têm `Cache-Control: no-store`; erros internos não são expostos.
# Contrato — Agentes B3.3b3b (29/11/2026; aprovado localmente)

`POST /api/agentes` exige `revisaoConteudo` com versão `ia-revisao-agentes-b3.3b3b-v1`, escopo `agentes-conversa`, `confirmado:true` e SHA-256 canônico sobre snapshot `{ versao, escopo, agentId, messages }`. Após autenticação e validações existentes (`401`/`403`, `AI_KEY_REQUIRED`, `413 PAYLOAD_TOO_LARGE`, `INVALID_JSON`, `INVALID_BODY`, `INVALID_AGENT`, `INVALID_MESSAGES`), declaração ausente/inválida/divergente produz respectivamente 400 `CONTENT_REVIEW_REQUIRED`, `CONTENT_REVIEW_INVALID` ou `CONTENT_REVIEW_MISMATCH` (`Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff`), sem chamar `callAI`. Transporte ao provedor contém somente `SYSTEM_PROMPTS[agentId]`, mensagens revisadas projetadas `[{ role, content }]` e parâmetros existentes (`temperature: 0.7`, `maxTokens: 4000`, `userConfig`); declaração/dados locais não são encaminhados. Contrato integral: `IA_AGENTES_COPIA_EXTERNA_B3_3B3B_SPEC.md`. Entrega aprovada localmente na terceira revisão independente; não constitui garantia de anonimização ou abertura do gate. No cliente, destino conhecido e imutável da revisão é conferido novamente após os headers, antes do transporte. Relatório: `docs/analises/2026-11-29-ia03-b3-3b3b-terceira-revisao.md`.


## Jogos avaliativos integrados — 30/11/2026
Sob `/api/aula-gamificada`, preservando autenticação existente, origem obrigatória nos POSTs, erros seguros e `private, no-store`:
- `GET /atividades/minhas`: aluno autenticado; retorna `{atividades:[{id,salaCodigo,titulo,disciplina,bimestre,modoAplicacao,categoria,emAndamento,dataEntrega?,resultadoPublicado,criadoEmMs}]}`. Categoria por aluno; sem respostas/gabarito/notas não publicadas.
- `POST /salas`: novos campos opcionais `modoAplicacao: ao_vivo|remota` (padrão ao_vivo), `prazoEmMs` obrigatório no remoto, futuro até 366 dias. Remoto exige avaliativa individual e questões/modalidade compatíveis.
- `POST /salas/:codigo/avancar`: aluno, `{rodada,requestId}`; resposta `{estado}` pessoal. Não aceita avanço coletivo, sem resposta completa, fora da rodada/prazo ou após fechamento.
- `POST /salas/:codigo/reiniciar`: docente proprietário, `{confirmar:true,requestId,prazoEmMs?}`; retorna `{sala}` nova. No remoto, prazo futuro obrigatório (interface solicita renovação). Origem é encerrada/arquivada atomicamente; retry da mesma requisição retorna mesmo código.
- `POST /salas/:codigo/arquivar`: docente proprietário, `{confirmar:true,requestId}`; retorna `{arquivada:true,codigo}`. Não apaga respostas, versões ou notas.
- `GET /salas/:codigo/estado` e `POST .../entrar`: projetam rodada pessoal no remoto. Docente mantém visão de aplicação e contador de conclusões.
- `GET /api/aluno/boletim`: campo `jogos` reutiliza códigos de atividades da consulta autorizada por professor/turma, sem duplicar atividades comuns ou consultar tokens de jogo. Falha independente sinalizada em `falhas.jogos`.

## Consumo administrativo — 30/11/2026
`GET /api/admin/consumo`: token Firebase Bearer validado com revogação; somente UID presente em `CONSUMO_ADMIN_UIDS` ou e-mail proprietário verificado. Ausência/invalidade: 401; outro usuário: 403, sem consultar Monitoring/Logging. Nunca confiar em `perfil.isAdmin` ou sessão de aluno/Django. Resposta privada, no-store.

Retorno: `janela` no fuso America/Los_Angeles, `consultadoEm`, `metricas.{leituras,gravacoes,exclusoes}` com valor/limite/alerta/origem/última amostra, `porModulo` estimado via Cloud Logging, saúde local da telemetria e avisos de cobertura. Erro de fonte mantém `valor:null`; consulta truncada explicitada; cache backend 60s somente após autenticação. Nenhum endpoint de escrita de contagem aceito de clientes.

### Consumo por usuário e filtros (01/12/2026)
- `GET /api/admin/consumo?verificar=1`: retorna apenas confirmação de permissão administrativa sem consultar Monitoring/Logging nem expor totais.
- Parâmetros opcionais de filtro em `GET /api/admin/consumo`: `uid` (UID Firebase do professor ou `atorUid` opaco `alu_<hash>`), `modulo` (um valor de `MODULOS_CONSUMO`), `dataInicio` e `dataFim` (`YYYY-MM-DD` real no fuso `America/Los_Angeles`). Regra inclusiva: no máximo 7 dias corridos entre início e fim efetivos (`01/11–07/11` aceito; `01/11–08/11` ou extremo isolado acima de 7 dias rejeitados com HTTP 422 antes de consultar Google).
- Campos adicionais na resposta: `consultaFiltrada` (`porModulo`, `porUsuario`, `filtros`), `porUsuario` global agregado por `{atorUid, tipoAtor, responsavelUid, modulo, origem}`, `legadoNaoAtribuido`, `cobertura` (`inicioIdentidade`, `fontes`). Nunca aceita `responsavelUid` ou identidade do body; atribuição de aluno segue apenas autorização verificada no servidor em subescopos imutáveis.

### Revisão Autônoma — Estratégia progressiva e usarTodas (Lote A — 02/12/2026)
- `POST /api/revisao-autonoma/sessoes`: aceita campos opcionais retrocompatíveis `estrategia: 'fixa' | 'progressiva'` (padrão `'fixa'`) e `usarTodas: boolean` (padrão `false`), além de `quantidade` até o limite operacional `MAX_QUESTOES_SESSAO = 60` (`>= 3` no Resgate do Rio).
  - Em `estrategia === 'fixa'`: mantém exatamente `dificuldade` obrigatória e formato legado de `fases × estrelasPorFase` (quando `fases` é enviado sem `usarTodas`) ou jogos (`quantidade`/`usarTodas`).
  - Em `estrategia === 'progressiva'`: `dificuldade` é dispensada (salva como `null`, sem gravar quarta dificuldade nos itens); o servidor agrega apenas questões revisadas e liberadas da mesma origem autorizada (`professorId`, `turmaId`, `disciplina`, `anoEscolar` quando informado e modalidade compatível), aloca cotas pelo **método proporcional determinístico dos maiores restos (Hamilton)** sobre pesos `facil: 3`, `medio: 2`, `dificil: 1` (exemplos em acervo abundante: `4 → 2/1/1`, `5 → 2/2/1`, `6 → 3/2/1`, `10 → 5/3/2`), redistribuindo proporcionalmente apenas quando um nível atinge sua capacidade, ou usa todas quando `usarTodas: true` preservando a composição real; sorteia internamente sem reposição e ordena globalmente `facil → medio → dificil`. Em Plataforma V2, planeja fases cheias seguidas de última fase parcial opcional (`planejarFasesPorQuantidade`) sem cortar em 10 ou 24 questões (sujeito tanto ao limite operacional `MAX_QUESTOES_SESSAO = 60` quanto à validação independente de tamanho em bytes `LIMITE_BYTES_SESSAO = 900_000` antes de persistir, sem derivação automática entre quantidade e bytes).
  - Idempotência: `assinatura` inclui `estrategia`, `usarTodas` e configuração de V2 por quantidade quando aplicáveis, rejeitando troca no mesmo `requestId` com HTTP 409. Sessões progressivas projetam `estrategia`, `composicao` (`{facil, medio, dificil, total}`), `usarTodas` e `anoEscolar` sem expor gabaritos futuros.
  - Reforço (`repetirSessaoId`): sessões progressivas recuperam erros em ordem progressiva (`facil → medio → dificil`) até `MAX_QUESTOES_SESSAO`, exigindo `estrategia === 'progressiva'`. Em todos os schemas (`schema === 1` legado, `schema === 2` e `schema === 3`), enviar `repetirSessaoId` com `usarTodas: true` seleciona todos os erros elegíveis até `MAX_QUESTOES_SESSAO` (rejeitando HTTP 422 se exceder o limite operacional, se ultrapassar `LIMITE_BYTES_SESSAO` ou se não houver erros elegíveis), garantindo snapshot não vazio.

## Lote B — GET de estado ao vivo (01/12/2026)
Contrato externo preservado. Polling preparado usa projeção do papel e documentos próprios em snapshot readOnly. Autorização atual a cada consulta; nenhum retorno de envelope/checksum/agregado ou contexto interno pela API. Memória expõe apenas faces do próprio recibo ou revelação pública legítima. `servidorAgora`, `prazo` e `aberta` usam relógio da requisição.

Sala legada autorizada é preparada transacionalmente, com versão própria de leitura; consulta quente faz zero listagens. Corrupção/coerência inválida/tamanho excedido:503 público controlado, sem servir DTO misturado ou reconstruir repetidamente. Não há abertura de acesso direto Firestore. Meta medida:6documentos aluno/2docente em quiz preparado; memória com terceiro fallback de matrícula fica dentro de8. Respostas comuns:7leituras/6escritas por commit antes de retries; grupos/memória podem envolver fanout adicional.

### Reparo deliberado das projeções
`POST /api/aula-gamificada/salas/:codigo/reparar-leitura`: somente professor proprietário autenticado, origem POST validada e body `{confirmar:true, expectedVersaoLeitura:inteiro, requestId:string}`. Dono e versão revalidados dentro da transação; replay idempotente. Reconstrói pelas fontes canônicas e incrementa versão de leitura, preservando controle/pontos/recibos. Não há reconstrução automática de projeções corrompidas em GET. Diagnóstico contém somente código fixo `LEITURA_INCOERENTE`, sem usuário, sala, caminho ou conteúdo.

## Nota calculada de formulários — 03/12/2026
Adendo autorizado: `FORMULARIOS_NOTA_CALCULADA_SPEC.md`. Nota configurável apenas no acompanhamento docente, sem lançamento automático no Diário. PUT `/api/formularios/aplicacoes/[id]/calculo-nota`; configuração em `aplicacoesFormularios/{id}.calculoNota`, histórico em `operacoes/{requestId}`. Testes novos de domínio, HTTP/serviço/store e UI conforme adendo.

## Tabela de notas — 04/12/2026
Adendo autorizado `FORMULARIOS_TABELA_NOTAS_SPEC.md`: GET privado paginado de notas resumidas e tabela no acompanhamento, sem Diário.

## Envio opcional ao Diário — 04/12/2026

Base privada `/api/formularios/aplicacoes/[id]/diario`, conforme `FORMULARIOS_ENVIO_DIARIO_SPEC.md`:

| Método/caminho | Entrada/resultado |
|---|---|
| GET `/destinos` | Contexto da turma/ano, alunos e destinos por bimestre; sem escrita |
| POST `/previa` | `{anoLetivo,bimestre,destino,alunoIds,substituirAlunoIds}` → plano/hash/expiração, linhas e impacto no total |
| POST `/confirmar` | `{planoId,hash,requestId,confirmarSubstituicoes?,reconhecerTeto?}` → `{recibo,replay}` após commit atômico |
| GET `/envios?cursor=` | Histórico paginado por ID estável, sem promessa de ordem cronológica; origem alterada sinalizada |
| POST `/desfazer/previa` | `{envioId}` → prévia reversa; confirmação pelo mesmo `/confirmar` |

Identidade canônica docente, proprietário revalidado, origem obrigatória nas mutações e `private, no-store`. Até100 selecionados; excesso/orçamento413, validação422, contexto alterado/expiração409. Cliente não envia notas calculadas nem autoridade de outro usuário. Nenhuma rota publica notas no Portal.

## Publicação incremental no Portal — 04/12/2026
`POST /api/publicar-notas` mantém Bearer docente verificado com revogação e `userId` compatível com UID canônico. Cliente atual acrescenta `modo:"alteradas"`, `turmaId` explícito e `todasTurmas:false`; Todas exige `turmaId:null,todasTurmas:true`. `turmas`, `periodo` e `alvos` são a conferência/escopo; valores persistidos vêm do Diário canônico revalidado transacionalmente. Corpo limitado5MiB, máximo1000alunos; IDs/duplicatas/escopo incoerentes400, excesso413. Modo desconhecido não recai em legado.

Retorno inclui `total` (alunos efetivamente publicados), `semAlteracao`, `erros`, `semData` e `resultados` com `status:"ok"|"sem_alteracao"|"error"|"semData"`. No-op não grava nem acesso; conflitos de fonte/acesso são erros individuais para nova conferência. `private,no-store` no retorno incremental. Contrato sem `modo` preservado para clientes antigos; tela atual sempre utiliza incremental. Detalhes em `PORTAL_PUBLICACAO_INCREMENTAL_SPEC.md`.

## Exclusão segura de aplicações
`DELETE /api/formularios/aplicacoes/[id]`, docente proprietário autenticado, origem validada e body `{expectedRevision}`. Sem conteúdo: `{excluida:true,aplicacaoId}`; aplicação com respostas ou rascunhos:409 e nenhum conteúdo removido. Publicação com `bloquearDuplicataAberta:true` consulta todas aplicações do mesmo owner/form/turma e bloqueia qualquer aberta; overridefalse continua explícito. Retry de operação cuja aplicação foi excluída409, nunca sucesso com aplicação nula.

## Jogos remotos — envio parcial ao Diário (08/12/2026)
POST `/api/aula-gamificada/salas/[codigo]/avaliacao/sincronizar` preserva o contrato integral; `parcial: true` seleciona exclusivamente o fluxo remoto avaliativo aberto descrito em `JOGOS_REMOTOS_NOTAS_PARCIAIS_SPEC.md`.
- Prévia: `dryRun: true`, `expectedRevision`, `requestId`, `participanteIds` opcional (padrão: concluídos elegíveis). Retorna `previa` com `previaId`, `participanteIds`, `salaRevision`, `diarioRevision`, linhas e conflitos. O snapshot é privado e imutável no servidor.
- Confirmação: `dryRun: false`, `parcial: true`, `previaId`, os mesmos `participanteIds`, `expectedRevision`, `diarioRevisionEsperada` e `requestId`; `confirmarSobrescrita: true` somente quando explicitamente confirmada. Alteração do snapshot/seleção/destino devolve conflito sem lançamento.
- Revisão mantém endpoint `/avaliacao/revisar` existente, permitindo remoto concluído antes do fechamento. Relatório docente inclui `sincronizacaoParcial` com recibos por participante e `pendentesRevisao`; não publica resultados para alunos.

## Envio incremental sem regravação — 08/12/2026
Contrato: `ENVIO_DIARIO_INCREMENTAL_SPEC.md`. Relatório privado dos jogos remotos acrescenta `alunos[].envioDiario` com situação conferida na célula real (`sem_alteracao`, `novo`, `revisado`, `bloqueado`, `pendente`) e motivo de bloqueio. Leituras de conferência permanecem.
- Prévia parcial de jogos: `alteracoes` lista apenas mudanças reais; `linhasDetalhadas` pode incluir conferidos sem alteração. `semAlteracoes: true` não persiste plano, Diário, entrega, recibo ou ledger. A UI não permite confirmar zero lançamentos. Prévia legada persistida é revalidada; confirmação já idêntica retorna zero efeitos preservando pendências efetivas.
- Prévia de formulários com `alteracoes: 0`: `semAlteracoes: true`, sem persistir plano. `planoId` é opaco, podendo representar plano efêmero autocontido; clientes não devem derivar caminho de documento desse valor.
- Confirmação efêmera de formulário é apenas compatibilidade: autentica o titular, reconstitui integralmente o plano com dados atuais e exige zero patches; retorna `recibo.efemero: true`, sem registro histórico ou possibilidade de desfazer. Token/hash não autorizam notas fornecidas pelo cliente nem saltos para o ramo de gravação. Planos com alterações mantêm persistência privada, expiração, snapshots, idempotência e confirmação existentes.
- Destinos de formulários só habilitam submissões canônicas elegíveis. Marcador de envio sem resposta válida, rascunhos, revogados e cálculo pendente não são aptos.

## Recuperação — publicação exclusiva no Portal (11/12/2026)
`POST /api/recuperacao/publicacao` exige Bearer Firebase docente verificado/revogação e origem da mutação válida; corpo máximo 32KiB. `{acao:'previa',conjuntoId}` retorna `{turmaId,turmaNome,anoLetivo,semestre,versao,alunos:[{alunoId,nome,nota,publicada,status}],hash}`; status `pendente | sem_alteracao | alterada`. A prévia não grava. `{acao:'publicar',conjuntoId,hash,selecionados:[alunoId]}` confirma apenas as recuperações selecionadas, revalidando fonte/publicado/contexto; retorna `{publicados,semAlteracao,semestre,resultados}`. Sem notas no corpo; origem numérica exclusiva do Diário. 400 seleção/corpo inválido; 401 sessão; 403 origem/alvo; 404 conjunto; 409 contexto/prévia obsoleta; 413 limite; 422 nota ausente/inválida. Não altera bimestres, outro semestre, acessos, Diário ou notas de terceiros. Contrato: `RECUPERACAO_PUBLICACAO_PORTAL_SPEC.md`.

## Resumo de novos envios (11/12/2026)

POST `/api/envios/resumo`: autenticação docente Firebase/Django, origem local, corpo até16KiB, resposta privada sem cache. `listar` recebe até40 recursos `{tipo,id,turmaId?}`; retorna UID e estado/total/novos/corte por recurso. `visto` recebe recurso e corte observado válido; atualiza marcador monotonicamente após verificar propriedade. Falha individual nunca equivale a zero. Ver NOVOS_ENVIOS_CARDS_SPEC.md.

## Reabertura de formulários para pendentes — 12/12/2026
POST `/api/formularios/aplicacoes/[id]/reabrir`: docente proprietário, origem validada, resposta privada sem cache. Corpo: `expectedRevision`, `requestId`, `destIds` (1–400 IDs canônicos únicos), `prazoEmMs` futuro. Confirmação transacional; conflito409, entrada inválida422. Replay idêntico retorna recibo sem escrita, mesmo após prazo. Ver `FORMULARIOS_REABERTURA_PENDENTES_SPEC.md`.
