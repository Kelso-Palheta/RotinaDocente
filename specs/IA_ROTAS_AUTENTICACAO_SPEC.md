# Especificação: Autenticação de Rotas Legadas de IA (Pacote A)

## 1. Contexto, Escopo e Limites
As sete rotas legadas de IA abaixo exigem sessão docente verificada no servidor e origem própria (`same-origin`) antes de qualquer leitura de chave BYOK ou chamada a provedores externos:

1. `POST /api/corrigir`
2. `POST /api/extrair`
3. `POST /api/agentes`
4. `POST /api/adaptacoes/gerar`
5. `POST /api/maritaca`
6. `POST /api/ai/test`
7. `POST /api/calendario/importar`

Limites explícitos deste pacote:
- **Gate IA-03 (`/api/assistencia-ia`)**: permanece estritamente fechado (`habilitado: false`).
- **Alcance da autenticação**: validar token Firebase ou sessão Django comprova apenas vínculo à conta docente autenticada no aplicativo; **não** comprova maioridade civil, elegibilidade institucional ou conformidade contratual automática com provedores externos, nem substitui a minimização de dados prevista para o Pacote B.
- **Inventário fora deste lote**: rotas como `/api/adaptacoes/imagem`, `/api/adaptacoes/imagem-fallback`, `/api/adaptacoes/verificar-imagem`, `/api/adaptacoes/extrair-documento` e `/api/recursos-visuais` permanecem catalogadas nas pendências de auditoria e não são certificadas nem alteradas silenciosamente neste pacote.

---

## 2. Validação Estrita de Origem (`validarOrigemDocenteIA`)
Conforme `SEGURANCA_V3_SPEC.md`, a verificação de origem ocorre **antes** de qualquer verificação criptográfica de token, I/O externo ou leitura de payload:
1. O cabeçalho `Origin` é **obrigatório** em todas as requisições `POST` às sete rotas. Não há exceção silenciosa para `Origin` ausente: chamadas legítimas partem do navegador via `fetch(..., { method: 'POST' })`, que sempre envia `Origin`. `Origin` ausente ou `"null"` retorna `403 Forbidden`.
2. `Origin` deve ser uma URL `http:` ou `https:` canônica sem credenciais, caminho, query, fragmento ou barra final, normalizando host em minúsculas e porta padrão (`:80` em `http:`, `:443` em `https:`).
3. Referência de destino:
   - Se o cabeçalho `Host` estiver presente: rejeitar imediatamente valores vazios ou malformados (`/[\s\/\\@?#,]/`, credenciais ou caminhos); combinar `${urlRequisicao.protocol}//${host}` e normalizar esquema + host + porta padrão via `URL.origin`. Isso preserva acesso legítimo via `localhost`, `127.0.0.1`, IP de LAN e portas explícitas ou padrão no runtime Next.js (onde `request.url` pode usar hostname interno distinto do `Host` real).
   - Cabeçalhos de proxy não verificados (`x-forwarded-host`, `x-forwarded-proto`) são **ignorados** e nunca substituem `Host` ausente ou divergente.
   - Sem cabeçalho `Host` (transporte sintético de teste): `new URL(request.url).origin` é a referência.
4. Protocolo, host e porta normalizados de `Origin` devem coincidir exatamente com a origem esperada; caso contrário, responder `403` imediatamente.

---

## 3. Autenticação Docente no Servidor (`acessoDocenteIA.js`)

### 3.1. Extração de Credencial e Bloqueio de Sessão Discente
- Exige `Authorization: Bearer <token>` com token único sem espaços ou caracteres de controle (`/^Bearer ([^\s]+)$/i`).
- Ausência de `Authorization`, token malformado, envio apenas de headers BYOK (`x-user-ai-*`) ou envio apenas de cookies do Portal do Aluno (`portal_aluno_sessao`, `aluno_sessao`, etc.) $\rightarrow$ `401 Unauthorized` antes de acionar qualquer provedor de IA.

### 3.2. Roteamento Fechado de Verificador (`x-user-ai-auth-provider`)
- Aceita exclusivamente `'firebase'` (padrão quando omitido) ou `'django'`.
- Qualquer outro valor retorna `401 Unauthorized` sem acionar verificadores.
- O header seleciona apenas qual verificador será consultado; nunca concede acesso nem faz fallback entre provedores ou para cookies.

### 3.3. Verificação Firebase Admin
- Invoca `getAuth(getAdminApp()).verifyIdToken(token, true)` (`checkRevoked: true`).
- Valida identidade canônica na saída: `decoded.uid` deve ser string não vazia de até 128 caracteres, sem espaços, barras ou caracteres de controle (`/[\s\/\\\x00-\x1f]/`).
- Saída canônica: `{ tipo: 'professor', uid, conta: 'firebase:' + uid, email, provedorAuth: 'firebase' }`.
- Falha, expiração, revogação ou UID inválido $\rightarrow$ `401 Unauthorized`.

### 3.4. Verificação Django (`/api/v1/auth/perfil/`)
- URL base obtida exclusivamente de configuração confiável do servidor (`DJANGO_API_URL` / `NEXT_PUBLIC_API_URL`), nunca de headers/body/query da requisição.
- Requisição `GET` para `${base}/api/v1/auth/perfil/` enviando apenas `Authorization: Bearer <token>` e `Accept: application/json`, com `redirect: 'error'` e `AbortController` de 5 segundos. Nenhum header BYOK, prompt ou dado de aluno é encaminhado.
- Leitura da resposta em stream limitada estritamente a **64 KiB (`65.536` bytes)**, cancelando o stream imediatamente se `Content-Length` ou os bytes lidos excederem o teto.
- Tratamento de status e falhas:
  - `401` ou `403` do Django $\rightarrow$ `401 Unauthorized`.
  - Erro de rede, timeout, redirect bloqueado, status HTTP diferente de `200`, resposta acima de 64 KiB ou JSON malformado $\rightarrow$ `503 Service Unavailable`.
- Validação do schema real de `ProfessorSerializer` (`backend/apps/autenticacao/serializers.py`):
  - Objeto JSON plano contendo `id` inteiro positivo seguro (`> 0`) e `email` string não vazia em formato válido de e-mail (`<= 254` chars); campos opcionais (`nome_completo`, `escola`, `disciplina_principal`, `avatar_url`, `data_cadastro`), quando presentes e não nulos, devem ser strings.
  - Proibido fallback para `pk` ou `username`. Perfil `200` vazio (`{}`) ou sem `id`/`email` canônicos válidos $\rightarrow$ `401 Unauthorized`.
- Saída canônica: `{ tipo: 'professor', uid: String(id), id: Number(id), conta: 'django:' + id, email, provedorAuth: 'django' }`.

---

## 4. Respostas Privadas, Sanitização de Erros e Logs
- Todas as respostas das sete rotas e do adaptador de autenticação (sucesso e erro) incluem `Cache-Control: private, no-store` e `X-Content-Type-Options: nosniff`.
- Nenhuma das sete rotas retorna `error.message` bruto de SDK/provedor externo nem payloads brutos (`data`) de erro do provedor. Mensagens de erro públicas são fixas/tipadas em português, preservando códigos contratuais esperados pelo cliente (`AI_KEY_REQUIRED`, `INVALID_ENEM_SCORES`, `INVALID_MESSAGES`, `PAYLOAD_TOO_LARGE`, etc.) e os limites/orçamentos de payload existentes.
- Logs de servidor registram apenas metadados operacionais mínimos (rota, provedor, código/status), sem imprimir chaves BYOK, tokens Bearer, prompts, nomes de alunos ou corpo bruto retornado pelo provedor.

---

## 5. Cliente Fail-Closed e Composição Segura no OCR

### 5.1. `obterHeadersAutenticadosIA` (`frontend/src/utils/aiHeaders.js`)
- Assinatura: `obterHeadersAutenticadosIA({ signal, contaEsperada, permitirSemChave = false } = {})`.
- Falha fechada (`fail-closed`):
  1. Se `signal?.aborted`, interrompe imediatamente com `AbortError` sem ler/retornar chaves.
  2. Confere sessão ativa em `sessaoClienteIA` (`obterContaAtualIA()` e `obterDetalhesSessaoIA()`) e `contaEsperada` antes de obter o token. Sem sessão docente verificada, lança erro controlado (`AI_AUTH_REQUIRED`) e retorna **zero** headers/segredos.
  3. Quando `permitirSemChave === false` (padrão), exige configuração BYOK válida na conta inicial antes de solicitar token (`AI_KEY_REQUIRED`).
  4. Obtém token Firebase (`currentUser.getIdToken(false)`) ou token Django corrente (`api.getTokens().access === sessao.access`).
  5. Revalida `signal`, conta ativa, sessão ativa e invariância da chave BYOK da mesma conta **após** o `await`. Se a conta, sessão ou chave mudou durante a resolução assíncrona, lança erro controlado (`AI_ACCOUNT_CHANGED`) sem retornar chave antiga nem parcial.
  6. Nenhum erro lançado inclui tokens, chaves ou payloads sensíveis.
- Consumidores das sete rotas usam exclusivamente o conjunto atômico retornado por `obterHeadersAutenticadosIA` (sem recombinar `...getClientAIHeaders()` ou `...getAIHeaders()` de outro instante) e revalidam contexto/montagem antes do `fetch`.

### 5.2. Composição Segura no OCR (`comporHeadersOCR` em `aiHeaders.js`, `visionExtractor.js` e `extracaoVisual.js`)
- `options.headers` explícito com `x-user-ai-key` **não** dispensa sessão docente ativa verificada:
  - Extrai apenas os três cabeçalhos BYOK permitidos (`x-user-ai-key`, `x-user-ai-provider`, `x-user-ai-model`), descartando qualquer `Authorization` ou `x-user-ai-auth-provider` externo.
  - Exige `obterHeadersAutenticadosIA` da sessão corrente e comprova **propriedade da chave** (`sessaoHeaders['x-user-ai-key'] === chaveExplicita` e compatibilidade de provedor). Se a chave explícita pertencer a outra conta ou a conta ativa não possuir essa chave, bloqueia antes do `fetch`.
- `options.headers` explícito sem `x-user-ai-key` (ex.: `{ headers: {} }` no Presentation Studio):
  - Mantém a semântica estrita de processamento **sem visão/IA**: PDFs com camada digital retornam texto sem acionar sessão de IA ou rede; páginas escaneadas ou imagens falham imediatamente com `AI_KEY_REQUIRED` antes de renderizar ou chamar `/api/extrair`, sem usar chave salva na sessão nem chave global.
