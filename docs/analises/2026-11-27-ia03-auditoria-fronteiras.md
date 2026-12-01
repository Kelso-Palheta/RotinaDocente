# Auditoria Técnica de Fronteiras — IA Docente vs. Player Discente (IA-03)

Data: 27/11/2026  
Status: Auditoria técnica concluída (Sem alteração de código, chaves, rotas ou banco nesta etapa)  
Referência: `docs/prompts/2026-11-27-antigravity-ia03-fronteiras.md` e `docs/analises/2026-11-27-gemini-ia03-resolucao.md`

---

## 1. Mapeamento Exaustivo de Rotas e Consumidores de IA

| Rota API | Identidade Exigida | Operação / Gatilho | Campos Enviados ao Provedor | Provedor / Chave | Fallback / Retries | Acesso por Aluno | Status Atual |
|---|---|---|---|---|---|---|---|
| `/api/assistencia-ia` | Professor autenticado (`Bearer JWT`, `ator.tipo === 'professor'`) | Assistência pedagógica ao planejamento de aula regular | Disciplina, ano escolar, conteúdo, objetivo, etapa, campo atual selecionado (máx 1500/3000 chars). Zero dados de alunos. | Gemini via BYOK em header (`x-user-ai-key`) | Zero fallback; sem retry automático | Direto: 403 / Negado<br>Indireto: Nenhum | **BLOQUEADO** (Gate IA-03 com `habilitado: false` → 503) |
| `/api/apresentacoes/gerar` | Professor autenticado (`Bearer JWT`, `ator.tipo === 'professor'`) | Geração de slides pedagógicos | Tema, disciplina, ano escolar, recorte de etapas do plano (título, descrição, conteúdos, objetivos). Máx 24.000 chars. | Gemini via BYOK (`x-user-ai-key`) | Zero fallback; sem retry | Direto: 403 / Negado<br>Indireto: Nenhum (salvo em IndexedDB docente) | Ativo para professor com chave |
| `/api/apresentacoes/narrar` | Professor autenticado (`Bearer JWT`, `ator.tipo === 'professor'`) | Conversão de texto de slide em áudio WAV | Texto do slide gerado/editado pelo professor | Gemini via BYOK (`x-user-ai-key`) | Zero fallback; sem retry | Direto: 403 / Negado<br>Indireto: Nenhum | Ativo para professor com chave |
| `/api/aula-gamificada/gerar` | Professor autenticado (`Bearer JWT`, `ator.tipo === 'professor'`) | Geração de banco de questões para modalidades de jogos | Disciplina, ano escolar, tema/conteúdo, modalidade do jogo, qtd questões | Provedor central (`ai-provider-central`), BYOK (`x-user-ai-key`) | Reordena modelos disponíveis (`prioritizeGeminiModels`) | Direto: 403 / Negado<br>Indireto: Nenhum (questões salvas em Firestore) | Ativo para professor com chave |
| `/api/aula-gamificada/planos/gerar-anual` | Professor autenticado (`Bearer JWT`, `ator.tipo === 'professor'`) | Estruturação de plano anual a partir de texto de currículo | Disciplina, série, texto curricular fornecido pelo docente | Provedor central, BYOK (`x-user-ai-key`) | Reordena modelos disponíveis | Direto: 403 / Negado<br>Indireto: Nenhum | Ativo para professor com chave |
| `/api/agentes` | **Qualquer um com chave** (LACUNA: não valida Bearer docente) | Chat pedagógico com Agente EM ou Agente EF2 | Histórico de mensagens do chat (`messages`, máx 50) + `systemPrompt` fixo do servidor | Provedor central, BYOK (`x-user-ai-key`) | Reordena modelos disponíveis | Direto: **Permitido se enviar header**<br>Indireto: Nenhum | Ativo (UI restrita a `/agentes`, mas API desprotegida) |
| `/api/corrigir` | **Qualquer um com chave** (LACUNA: não valida Bearer docente) | Avaliação e atribuição de nota a redações | **`studentName`**, **`studentClass`**, texto da redação (`text`), imagem da folha manuscrita (`imageBase64`), tema, motivador | Provedor central / Gemini via BYOK (`x-user-ai-key`) | Reordena modelos disponíveis | Direto: **Permitido se enviar header**<br>Indireto: Não disparado pelo portal | Ativo (UI em `/redacao`, API desprotegida e vazando PII) |
| `/api/extrair` | **Qualquer um com chave** (LACUNA: não valida Bearer docente) | Transcrição OCR de redação manuscrita | Imagem em base64 da folha de redação manuscrita | Gemini multimodal via BYOK (`x-user-ai-key`) | Nenhum | Direto: **Permitido se enviar header**<br>Indireto: Nenhum | Ativo para quem enviar chave |
| `/api/adaptacoes/gerar` | **Qualquer um com chave** (LACUNA: não valida Bearer docente) | Geração de atividade adaptada (DUA / PEI) | **`aluno.nome`**, **`aluno.necessidades`** (deficiências/transtornos), **`aluno.nivelSuporte`** (CID/DSM), **`aluno.hiperfoco`**, **`aluno.observacoes`** (PEI), conteúdo base | Provedor central, BYOK (`x-user-ai-key`) | Reordena modelos disponíveis | Direto: **Permitido se enviar header**<br>Indireto: Nenhum | Ativo (UI em `/adaptacoes`, API desprotegida e vazando dados de saúde) |
| `/api/adaptacoes/imagem` | **Qualquer um com chave** (LACUNA: não valida Bearer docente) | Geração de imagem pedagógica adaptada | Prompt descritivo, audiodescrição, disciplina, lista de necessidades | Provedor central / Gemini via BYOK (`x-user-ai-key`) | Modelo fallback se versão 2 | Direto: **Permitido se enviar header**<br>Indireto: Nenhum | Ativo para quem enviar chave |
| `/api/adaptacoes/verificar-imagem` | **Qualquer um com chave** (LACUNA: não valida Bearer docente) | Avaliação de adequação pedagógica de imagem gerada | Imagem base64 + diretrizes de acessibilidade | Provedor central, BYOK (`x-user-ai-key`) | Nenhum | Direto: **Permitido se enviar header**<br>Indireto: Nenhum | Ativo para quem enviar chave |
| `/api/calendario/importar` | **Qualquer um com chave** (LACUNA: não valida Bearer docente) | Extração estruturada de eventos de calendário | Texto livre colado do calendário da escola | Provedor central, BYOK (`x-user-ai-key`) | Nenhum | Direto: **Permitido se enviar header**<br>Indireto: Nenhum | Ativo para quem enviar chave |

---

## 2. Comprovação do Player Discente e Materiais Aprovados

Auditados os fluxos e arquivos consumidos pelo estudante:
- **Rotas de Aluno**: `/app/aluno/page.js`, `/app/aluno/atividade/[id]/*`, `/app/aluno/notas/page.js`, `/app/aluno/revisao/page.js`, `/app/aluno/revisar/page.js`, `/app/aluno/aula-gamificada/[codigo]/page.js`, `/app/redacao/aluno/[id]/page.js`.
- **APIs de Aluno**: `/api/aluno/login`, `/api/aluno/logout`, `/api/aluno/sessao`, `/api/aluno/entregar`, `/api/aluno/boletim`, `/api/aluno/atividade/[id]`, `/api/aluno/redacao/[id]`.
- **Serviços e Modos de Jogo**: `frontend/src/infraestrutura/revisao/` (Revisão / Aulão), `frontend/src/infraestrutura/revisao-autonoma/` (Plataforma 2D), `frontend/src/components/aula-gamificada/jogos/` (Quiz, Tabuleiro, Memória, Natação, Heróis, etc.).

### Constatações Fatuais por Código:
1. **Zero Chamadas de IA no Player**:
   - `revisao` e `revisao-autonoma`: Nenhuma importação de `ai-provider-central`, `callAI` ou `gemini`. As questões são totalmente estáticas e locais (`acervoServidor.js`).
   - `aula-gamificada` (Player Discente): O aluno executa apenas `entrar` (`POST /salas/:codigo/entrar`), `estado` (`GET /salas/:codigo/estado`) e `responder` (`POST /salas/:codigo/respostas`). O método `responder` em `AulaGamificadaService.js` (linha 1001) realiza apenas validação determinística de gabarito contra a questão persistida em Firestore (`tx.get(conteudoPath(...))`). Não há qualquer chamada a `this.ia` ou modelo externo.
   - `aluno/entregar`: Registra a entrega na coleção `entregas/` via transação Firestore. A correção não é disparada em tempo real pelo envio do aluno.
   - `aluno/redacao/[id]`: Apenas lê a correção previamente gravada pelo professor em `professores/:uid/correcoes/:id`.
   - `aluno/boletim`: Apenas lê notas e publicações privadas do Firestore.
2. **Isolamento de Credenciais**:
   - O estudante não recebe credenciais de IA, não tem acesso a `sessionStorage` de chave docente (`sessaoClienteIA`) e os cookies de sessão de aluno (`aluno_sessao`) não contêm cabeçalhos `x-user-ai-*`.
3. **Imutabilidade e Congelamento**:
   - As atividades e salas consumidas pelo aluno são previamente criadas, configuradas e congeladas pelo professor. A interação do estudante é puramente transacional de leitura/escrita no banco de dados da aplicação.

**Conclusão**: As ações do estudante **NÃO provocam geração, avaliação ou qualquer chamada externa de IA**. O player consome exclusivamente conteúdo estático ou pré-aprovado pelo docente.

---

## 3. Matriz Arquivo / Linha / Evidência / Lacuna

| Arquivo | Linhas | Evidência Técnica | Classificação | Lacuna / Risco Identificado |
|---|---|---|---|---|
| `frontend/src/app/api/corrigir/route.js` | 13-25 | `userConfig = extractUserAIConfigFromHeaders(request.headers)` sem validar `Authorization: Bearer` ou perfil docente. | **Crítica** | Rota aberta a qualquer cliente que envie chave de API. Sem verificação de identidade docente no backend. |
| `frontend/src/app/api/corrigir/route.js` | 58-65 | `generateCorrection({ text, imageBase64, studentName: cleanStudentName, studentClass: cleanStudentClass, ... })` | **Crítica** | **Vazamento de PII de menor**: Nome e turma do aluno são enviados diretamente no prompt do Gemini/LLM no tier gratuito. |
| `frontend/src/app/api/adaptacoes/gerar/route.js` | 12-22 | Não valida `Authorization: Bearer` nem perfil docente. | **Crítica** | Rota de adaptação curricular desprotegida contra chamadas diretas de clientes não docentes. |
| `frontend/src/dominio/adaptacoes/AdaptacaoPromptBuilder.js` | 70-79 | Prompt interpola: `${aluno.nome}`, `${aluno.necessidades}` (deficiências/códigos), `${aluno.nivelSuporte}` (DSM/CID), `${aluno.observacoes}` (PEI). | **Crítica** | **Vazamento de Dados Sensíveis de Menores (LGPD Art. 5, II e 14 e Termos Gemini)**: Diagnósticos médicos, necessidades especiais e dados comportamentais enviados ao modelo. |
| `frontend/src/app/api/agentes/route.js` | 54-62 | `extractUserAIConfigFromHeaders` sem autenticação Bearer JWT de professor. | Alta | Qualquer cliente com chave pode usar a rota como proxy de LLM com prompts do servidor. |
| `frontend/src/app/api/extrair/route.js` | 7-16 | Valida apenas presença de `x-user-ai-key`, sem autenticação docente. | Alta | API de OCR multimodal exposta sem amarração de identidade do professor. |
| `frontend/src/app/api/assistencia-ia/route.js` | 7 | `habilitado: false` retorna HTTP 503 fixo. | Conforme | Gate IA-03 preservado fechado; projeção de dados pedagógicos estritamente mínima quando habilitado. |
| `frontend/src/infraestrutura/aula-gamificada/httpServidor.js` | 89, 104, 250 | `docente: true` e `if (definicao.docente && ator?.tipo !== 'professor') throw falha(403)`. | Conforme | Geração de questões de jogos e planos anuais protegida com token Bearer JWT docente no backend. |
| `frontend/src/infraestrutura/apresentacoes/http.js` | 14 | `if (ator?.tipo !== 'professor') throw falhaApresentacao(403)`. | Conforme | Presentation Studio isolado para professores adultos com token válido. |

---

## 4. Desenho de Fronteiras: Autoria Docente vs. Entrega/Player

```
                    [ PROFESSOR ADULTO AUTENTICADO ]
                                   │
                                   ▼
                   ┌───────────────────────────────┐
                   │    Ambiente de Autoria Docente│
                   │    - Assistência ao Plano     │
                   │    - Presentation Studio      │
                   │    - Gerador de Questões Jogo │
                   │    - Planejador Anual         │
                   └───────────────┬───────────────┘
                                   │
              (Token JWT Docente + Headers BYOK Docente)
                                   │
                                   ▼
                   ┌───────────────────────────────┐
                   │   APIs Protegidas (Backend)   │
                   │   - Valida JWT (ator=professor│
                   │   - Valida Origem da Requisição│
                   │   - Sanitização / Minimização  │
                   └───────────────┬───────────────┘
                                   │
                      (Apenas Recorte Pedagógico)
                                   ▼
                       [ Google Gemini API (BYOK) ]
                                   │
                     (Proposta Pedagógica Bruta)
                                   ▼
                   ┌───────────────────────────────┐
                   │    Revisão Humana Docente     │
                   │    (Aceite / Edição / Descarte│
                   └───────────────┬───────────────┘
                                   │
                       (Material Aprovado / Salvo)
                                   ▼
                   ┌───────────────────────────────┐
                   │   Banco de Dados (Firestore)  │
                   │   - Planos congelados         │
                   │   - Salas com questões salvas │
                   │   - Atividades publicadas     │
                   └───────────────┬───────────────┘
                                   │
                          (Somente Leitura)
                                   ▼
                   ═════════════════════════════════
                   FRONTEIRA DE SEGURANÇA E DADOS
                   ═════════════════════════════════
                                   │
                                   ▼
                   ┌───────────────────────────────┐
                   │        Player Discente        │
                   │   - Sala Aluno (Gamificada)   │
                   │   - Revisão e Aulão Temático  │
                   │   - Plataforma 2D Autônoma    │
                   │   - Portal de Atividades      │
                   └───────────────┬───────────────┘
                                   │
                     (Zero Chave IA / Zero LLM Call)
                                   ▼
                     [ ESTUDANTE (Pode ser <18) ]
```

---

## 5. Plano de Correções Incrementais Necessárias

Para corresponder rigorosamente ao cenário declarado na consulta Google (`docs/prompts/2026-11-27-consulta-google-gemini-educacao.md`) e sanar as lacunas encontradas:

### Pacote A — Blindagem de Identidade Docente em APIs Legadas (Crítico)
- **Escopo**: Adicionar `autenticar` (`autenticarAulaGamificada`) e exigência de `ator.tipo === 'professor'` em `/api/corrigir`, `/api/extrair`, `/api/agentes`, `/api/adaptacoes/gerar` e `/api/adaptacoes/imagem`.
- **Critério de Aceite**: Requisições sem Bearer token de professor ou com token de aluno devem receber HTTP 401/403 imediato antes de ler `x-user-ai-key` ou chamar qualquer provedor.
- **Novos Testes**: Testes de contrato de rota garantindo HTTP 401/403 para chamadas não autenticadas em cada endpoint legado.

### Pacote B — Minimização Estrita e Anonimização de Dados (Crítico para IA-03 / LGPD)
- **Escopo**:
  1. Em `/api/corrigir`: Remover `studentName` e `studentClass` do payload enviado ao provedor. Enviar apenas o texto/tema pedagógico da redação desprovido de metadados identificadores de menores.
  2. Em `/api/adaptacoes/gerar` e `AdaptacaoPromptBuilder.js`: Remover estritamente o envio de `aluno.nome`, substituindo por papel genérico. Sanitizar as necessidades para remover menções a prontuários ou diagnósticos médicos diretos (usar estritamente diretrizes DUA abstratas de acessibilidade visual/cognitiva, sem dados clínicos de menores).
- **Critério de Aceite**: Payloads montados para a IA não devem conter nomes próprios de alunos, identificadores de turma escolar ou diagnósticos médicos individualizados.
- **Novos Testes**: Testes unitários de prompt builder assegurando ausência de PII e dados sensíveis de menores nas strings enviadas à IA.

### Pacote C — Isolamento e Habilitação do Gate IA-03 (Condicionado à Consulta)
- **Escopo**: Manter o Gate IA-03 estritamente com `habilitado: false` em `/api/assistencia-ia/route.js` até manifestação conclusiva do responsável/canal oficial.
- **Critério de Aceite**: Somente após os Pacotes A e B e o parecer contratual favorável, autorizar em lote isolado a abertura do gate com testes de regressão completos.

---

## 6. Alterações Críticas Reservadas para Revisão no Chat Principal
Conforme as regras do projeto:
- Nenhuma alteração nas rotas de autenticação, sessões de aluno ou publicação de notas foi realizada.
- Nenhuma chave ou dependência foi instalada.
- O Gate IA-03 permanece com `habilitado: false` (HTTP 503).
- Todas as evidências foram levantadas exclusivamente por inspeção estática de código e rotas.
- A consulta a terceiros **não foi enviada**, permanecendo como rascunho em `docs/prompts/2026-11-27-consulta-google-gemini-educacao.md`.

## Revisão do chat — alcance e ressalvas

Conferidos nesta rodada os handlers de correção/adaptação e seus builders: existem caminhos que incorporam nome/turma e informações individualizadas no prompt, sem autenticação docente explícita nesses handlers. Isso demonstra risco de envio; não é comprovação de incidente real, uso efetivo de dado de menor ou modalidade de cobrança de cada conta. Nenhuma chamada externa foi feita na revisão.

Antes de executar A/B, corrigir as seguintes premissas da auditoria:

- O inventário não é exaustivo: também precisam de rastreio `/api/maritaca` e `/api/ai/test`, além dos demais consumidores visuais/importadores. Não confundir as 28 rotas Next com 28 rotas de IA.
- Bearer verificado e `ator.tipo=professor` não comprovam idade adulta nem uma política de elegibilidade docente. A idade não está sendo validada pelo middleware mostrado; a legenda “adulto” é requisito proposto, não garantia atual.
- Retirar `studentName`/`studentClass` não anonimiza texto livre, motivadores ou imagem manuscrita. O pacote B deve cobrir conteúdo e anexos e não prometer ausência de PII apenas por excluir metadados ou aplicar regex. Campos livres do piloto também dependem de revisão e política efetiva de dados.
- Ausência de chave na resposta/cookie discente e isolamento funcional por namespace não constituem isolamento contra código do mesmo origin/XSS. Não anunciar sessionStorage como barreira criptográfica entre papéis.
- As evidências do player são estáticas e restritas aos caminhos rastreados; leitura/escrita de respostas existe. Usar “não identificada chamada de IA nos fluxos rastreados”, sem certificar universalmente qualquer caminho futuro ou indireto.
- Autenticação/minimização resolvem questões técnicas, mas não encerram a análise contratual IA-03. Gate preservado; consulta ainda não enviada.

Estado: auditoria entregue, pontos prioritários confirmados e ressalvas registradas; implementação dos pacotes e conclusão contratual continuam pendentes. Nenhum código, teste, banco ou credencial modificado nesta revisão.
