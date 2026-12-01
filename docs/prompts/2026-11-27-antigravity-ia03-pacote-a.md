# Antigravity — Pacote A: autenticação de rotas legadas de IA

Projeto: `/Users/kelsopalheta/Developer/RotinaDocente`.
Usuário pediu resolver IA-03 e autorizou prosseguir. Implementar **somente este pacote delimitado**, com revisão independente neste chat antes de publicação. Não reabrir decisões de UI nem recomeçar a assistência.

Ler AGENTS aplicáveis, RULES, PRD, API_SPEC, TESTS_SPEC, SEGURANCA_V3_SPEC, `docs/analises/2026-11-27-ia03-auditoria-fronteiras.md` (inclusive ressalvas da revisão do chat), `docs/analises/2026-11-27-gemini-ia03-resolucao.md`. Preservar worktree alheio, testes existentes e todo o histórico de autorizações limitadas.

## Objetivo

Chave BYOK não equivale a sessão docente. Impedir que as rotas abaixo sejam usadas anonimamente ou por cookie do Portal, sem quebrar professor que entrou por Firebase **ou Django**. Não afirmar que verificar identidade comprova maioridade ou resolve contrato.

## Escopo de rotas

- `frontend/src/app/api/corrigir/route.js`
- `frontend/src/app/api/extrair/route.js`
- `frontend/src/app/api/agentes/route.js`
- `frontend/src/app/api/adaptacoes/gerar/route.js`
- `frontend/src/app/api/maritaca/route.js`
- `frontend/src/app/api/ai/test/route.js`
- `frontend/src/app/api/calendario/importar/route.js`

Não alterar publicação/notas, matrículas/registro de acesso, gates de apresentações/assistência, Firestore rules, configuração BYOK ou player. Outras rotas de imagem/documentos/recursos-visuais devem entrar em inventário de pendências com indicação do controle atual; este lote não as certifica nem as modifica silenciosamente.

## Desenho obrigatório antes do código

Registrar contrato em spec específica, TESTS_SPEC e API_SPEC. Compartilhar um adapter de autorização server-side e um helper cliente assíncrono, sem duplicar verificadores por rota. Manter camadas atuais Next, domínio/aplicação/infra e handlers injetáveis para testes.

1. Firebase: validar Bearer pelo Admin incluindo revogação; identidade autoritativa vem do token verificado. Não aceitar UID do body/header como prova. O adapter existente `infraestrutura/aula-gamificada/acessoServidor.js` é referência, mas não substituir o comportamento de salas/Portal para atender este lote.
2. Django: preservar a sessão hoje suportada por `lib/auth-context.js` e `lib/api-client.js`. O backend já expõe `/api/v1/auth/perfil/` com IsAuthenticated (`backend/apps/autenticacao/views.py`). Validar a sessão pelo backend confiável configurado para o projeto, ou mecanismo servidor equivalente comprovado; não decodificar JWT no cliente e tratá-lo como verificado. Não enviar token Django ao Firebase como única opção nem forçar novo login Firebase.
3. Se for preciso distinguir emissores no request, use hint fechado apenas para escolher verificador; o hint nunca autoriza acesso. Não tentar provedores arbitrários até algum aceitar. Token inválido não deve cair para cookie do aluno ou para outro usuário.
4. URL de verificação Django vem exclusivamente de configuração confiável do servidor/contrato existente, nunca de body/query/Host/x-forwarded-host. Não ler .env para relatórios nem divulgar valores. Encaminhar somente Bearer ao endpoint de identidade fixo, jamais BYOK/prompt/dados do aluno. Impor timeout, resposta limitada e não seguir redirect com token. Invalidade de token é distinta de indisponibilidade do backend; ambos falham fechados.
5. Cliente: criar headers de IA autenticados **assíncronos**, preservando os três headers BYOK e acrescentando sessão correspondente ao principal ativo de `sessaoClienteIA`. Antes/depois de obter token/refresh, confirmar conta e namespace; não enviar chave A com identidade B. Funções síncronas de leitura de BYOK podem continuar para exibição, mas não substituem autenticação HTTP.
6. Atualizar todos os consumidores das sete rotas neste lote: correção de redação, OCR/documentos, chat, adaptações, chamadas via /maritaca, calendário e testar conexão do modal. Localizar também consumidores indiretos em `infraestrutura/documentos/extracaoVisual.js`, `utils/atividades/visionExtractor.js`, utilitários de Diário/correção e `AIConfigService.testarConexao`. Não quebrar assinatura de utilitário ou header explicitamente fornecido; headers fornecidos não podem suprimir a exigência de sessão real.
7. Validar Origin com Host real normalizado, conforme `SEGURANCA_V3_SPEC.md`: localhost/LAN/IP/porta padrão funcionam, origem externa/null é recusada, forwarded host não confiável não decide origem. Preservar contratos JSON/mídia e limites de payload atuais (não reduzir arbitrariamente limites da RN-63/maritaca).
8. Falhas de autorização acontecem antes de chamada ao LLM. Erros e logs não podem reproduzir chave, Bearer, prompt ou resposta externa bruta. Respostas privadas sem cache. Preservar schema de sucesso das rotas e regras de notas/competências.

## TDD e aceitação

Criar testes novos antes de implementação (ver falha Red):
- Sem sessão, Bearer malformado/expirado/revogado, identidade desconhecida e cookie discente: rejeitar antes do provedor.
- Professor Firebase válido e professor Django válido: sucesso nos contratos existentes, com verificação realista injetada e sem chamadas Google reais.
- Header de emissor/UID/body forjado não concede acesso; divergência de conta no cliente bloqueia envio.
- Django indisponível, perfil inválido e redirect para outro host: falha fechada, zero LLM, zero vazamento de token/BYOK.
- Origem externa/forwarded host forjado recusados; localhost e127.0.0.1/porta legítima aceitos no runtime apropriado.
- Todos os clientes preservam Content-Type, sinal de cancelamento, orçamento de payload, resultado de transcrição/correção e ausência de fallback de identidade.
- Header BYOK sem sessão não basta, mesmo que tenha chave válida.

**Testes antigos não podem ser editados sem autorização específica.** É previsível que fixtures antigas com apenas BYOK conflitem com autenticação obrigatória. Liste arquivos/cenários e proposta mínima de identidade simulada para revisão/autorização do usuário; não remova asserções, não aceite token fictício em produção e não enfraqueça a implementação para manter testes passando. Autorizações antigas de transcrição/clique não se aplicam a novos cenários.

## Limites e entrega

- Não abrir IA-03; não instalar dependências, migrar dados, alterar configurações de cobrança ou usar chaves reais.
- Não implementar Pacote B neste lote: mapear identificação/conteúdo livre/anexos que precisam de minimização e registrar próximo recorte. Autenticar rota não torna envio de dados pessoais permitido.
- Preservar login/Portal, planejamento anual/derivados, notas e permissões de acesso existentes. Não declarar RBAC institucional/maioridade implementados.
- Após testes focados: lint/build, suíte completa quando os testes conflitantes tiverem autorização e adaptação limitada. Se houver falha conhecida, registrar e não publicar.
- Atualizar TASKS, specs afetadas e relatório com arquivos, decisões, resultados e pendências. Não declarar implementação completa por ter criado somente adapter sem integrar clientes/rotas.
- Tudo local: sem commit, push, merge ou deploy. Entregar diff para revisão independente aqui.
