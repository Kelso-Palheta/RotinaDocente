# Liberação das questões existentes para Revisar sozinho

02/12/2026. **Operação concluída em produção**, por solicitação expressa do proprietário. Escopo: banco do professor proprietário, acessível apenas às matrículas válidas de suas turmas ativas. Nenhum banco de outro professor foi publicado.

## Resultado
- 54 questões revisadas e compatíveis: 51 de múltipla escolha e 3 de pares.
- 11 turmas ativas autorizadas para todas as 54 questões.
- 39 questões tiveram liberação atualizada; 15 já estavam liberadas para todas essas turmas e não foram regravadas.
- Verificação posterior: 54/54 documentos com indicador de liberação e lista das 11 turmas corretos, sem divergência do conteúdo.
- Consulta real do catálogo pelo serviço, com vínculo ativo existente: 54 questões distribuídas em 27 grupos; catálogo sem gabaritos, explicações privadas ou loginKey. Verificação da camada de aplicação, sem criação de sessão/login de aluno no navegador.

## Procedimento e proteção
Reutilizado `RevisaoAutonomaService.publicar` com `FirestoreRevisaoStore` e credencial administrativa local já existente do projeto confirmado. Conta proprietária e turmas conferidas antes de qualquer escrita. Prévia executou o mesmo serviço em memória e validou as 54 questões antes da operação.

Backup privado dos metadados anteriores de liberação/revisão, plano e diário de execução guardado fora do repositório, na pasta operacional local do Codex. Arquivos restritos ao usuário; nenhuma chave administrativa, loginKey ou conteúdo de questão foi versionado. Os scripts usados também foram preservados nessa pasta privada.

Transações verificaram `expectedRevision`; alterações restritas aos metadados de liberação, revisão técnica e horário de atualização previstos pelo serviço. Hash do conteúdo não relacionado à publicação permaneceu idêntico para todas as 54 questões. Não foram alterados matrícula, texto, gabarito, dificuldade, salas, tentativas, respostas ou notas do Diário.

## Validação
`npm test -- revisao_autonoma.test.js revisao_autonoma_multijogo.test.js revisao_autonoma_filtros_urgente.test.js`: 27 testes aprovados em 3 arquivos. Prévia sem escritas aprovada; operação confirmou 39 atualizações e verificação final 54/54. Sem nova implementação ou mudança de regra; build/deploy do aplicativo não são necessários para essa alteração de dados.

## Uso e limites
Aluno entra no Portal → Revisar sozinho e recarrega a página, se já estava aberta. Conteúdos e jogos aparecem conforme os tipos de questão disponíveis; seleção continua limitada à matrícula ativa. Nenhuma sala ao vivo é necessária e a revisão não lança notas no Diário.

Esta liberação abrange as questões existentes no momento da operação. Questões novas ou editadas continuam seguindo o fluxo de aprovação/liberação vigente; não foi criada publicação automática permanente.
