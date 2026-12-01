# IA-03 — execução autorizada em lotes

27/11/2026. Usuário autorizou prosseguir com a resolução. Preferência vigente: Antigravity executa lotes delimitados; chat acompanha arquitetura, segurança e revisão independente.

## Lote A — identidade e integração HTTP

Repasse pronto: `docs/prompts/2026-11-27-antigravity-ia03-pacote-a.md`. Inclui sete rotas legadas, helper assíncrono e verificação server-side de Firebase/Django. Sem alteração do gate. Condições: preservar ambos os logins, contratos, limites e segredos; Origin correto; teste sem sessão nega antes do provedor; identidade simulada antiga só muda após autorização específica.

## Lote B — dados enviados ao provedor

Planejar após conferir o delta A. Nome/turma não devem compor prompt por padrão. Redação, imagens/OCR, materiais e campos livres também podem identificar uma pessoa; excluir metadados não garante anonimização. Apoios pedagógicos genéricos são diferentes de diagnóstico/perfil de aluno identificado. O recorte B precisa definir campos realmente necessários, tratamento local/revisão de anexos, confirmação do contexto e rotas/provedores permitidos, sem copiar prontuário/observações pessoais ao modelo gratuito.

Não prometer anonimização total por regex. Não alterar gabaritos, notas, competências, histórico ou fonte original ao transformar contexto de IA. Proposta deve passar por revisão e testes antes de implementação. Informações brutas não devem vazar em logs/erros.

## Lote C — decisão de habilitação

Somente após comprovação dos controles e análise contratual aplicável. Consulta foi preparada, não enviada; não há resposta ou autorização do Google. Mudança de gate será isolada e testada. Não ativar billing/Storage, migrar para outra oferta ou trocar provedor automaticamente.

## Estado nesta rodada

Repasse A e sequência A/B/C registrados. Nenhuma alteração de código/testes/banco pelo chat. Envio manual ao Antigravity necessário: interface de controle falhou anteriormente; não há confirmação de recebimento deste novo lote.
