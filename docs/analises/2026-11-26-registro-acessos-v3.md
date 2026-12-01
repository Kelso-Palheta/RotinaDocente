# Segurança V3 — registro global e isolamento por professor (2B)

## Implementação local

- `/api/alunos/acessos`: Bearer Firebase com revogação, origem própria, payload até16KiB, resposta no-store. UID do corpo não autoriza nada; cookie de aluno não serve para operação docente.
- Registro consulta primeiro o Diário privado do UID autenticado. Nome, nascimento e homônimos são derivados do aluno selecionado no documento salvo; o cliente envia apenas IDs de contexto. Não há busca global de identidade por nome.
- Identidade compartilhada é criada somente se ausente; nunca atualizada ou excluída. Conflitos usam candidato alternativo ou falham sem devolver nome de outro aluno. Identidade, vínculo e índice privados são registrados em transação com todas as leituras antes das escritas.
- Índice `professores/{uid}/acessosAluno/{hash}` é mantido somente pelo servidor. O cliente pode ler seu índice, mas não criar/alterar/excluir nem escrever subcoleções para contornar a regra. Sem collection-group global.
- Listagem consulta o índice privado por turma, pagina e revalida cada vínculo exato. Para legado sem índice, deriva candidatos do próprio roster, incluindo formato DDMM quando o Diário atual usa ISO; não enumera identidades.
- Limpeza usa páginas de200, relê vínculo e Diário em transação e exclui somente vínculo próprio órfão e seu índice. Identidades permanecem. Casos legados sem alunoId são revogados quando a turma não existe ou quando a remoção do aluno é comprovada; casos incertos são mantidos.
- Publicação de notas, sincronização, redação, associação e exibidor do Diário passam pelos transportes autorizados. O hook oculta imediatamente logins de outra conta/turma e ignora respostas tardias.
- Publicação de redação valida registro pelo BFF fora da transação SDK; dentro dela revalida revisão e vínculo vivo antes de publicar. O modo redação não permite desativar a proteção de contexto com uma flag no corpo.
- Regras negam todo acesso SDK a `alunoLogin` base e notas globais legadas. Vínculos exatos permitem só leitura/exclusão do próprio UID; wildcard recursivo de collection-group removido. Portal/Admin preservam login e histórico existentes.

Nenhuma regra implantada, migração em massa ou alteração de dados de produção. O índice nasce em novas publicações; compatibilidade legada funciona por leitura, sem gravar ao abrir telas.

## Achados da revisão corrigidos

1. Documentos privados com professorUid forjado poderiam esgotar limite da consulta global e bloquear outra conta. Corrigido por consulta exclusivamente ao índice privado, protegido por UID e contra escrita SDK. Teste adversarial usa501 registros forjados.
2. Vínculo legado sem alunoId poderia manter acesso depois de excluir turma. Corrigido com prova de ausência no Diário e revogação transacional.
3. Teto500 bloqueava contas maiores e impedia limpar excedente. Removido; paginação validada com600 acessos ativos e600 órfãos, sem truncar ou excluir identidades.

Revisão independente final confirmou correções sem novo P1/P2 identificado no delta.

## Testes e evidências

Novos testes de domínio/aplicação/HTTP/cliente: roster obrigatório, nomes forjados ignorados, conflitos e imutabilidade, UID, vínculo/contexto, enumeração, limpeza/paginação/legado, origem/limites e troca de conta. Teste com Firestore/Admin real no emulador comprovou concorrência entre duas contas, persistência do índice e limpeza.

Emulador de regras:12 testes aprovados (notas, identidade, índice e regressões de atividades). Testes anteriores de publicação e redação tiveram somente os simuladores autorizados adaptados; verificações de notas, contexto, acesso e histórico preservadas. Suíte completa final: **2354 aprovados, 11 ignorados, zero falhas**, com4 workers. O teste adicional condicional de emulador foi executado separadamente e aprovado. Lint: zero erros e dois avisos preexistentes de `<img>` na redação. Build Next16.4.6 aprovado; teste real do build aprovou localhost e127.0.0.1 (405 para GET,401/no-store sem Bearer e403 para origem externa).

Evidências: `docs/evidencias/2026-11-26-seguranca-v3/registro-acessos/`.

## Limites e próximo gate

Esta etapa fecha acesso direto de clientes e interferência entre contas nesses registros. Não conclui toda a segurança SaaS: BYOK legado ainda precisa de isolamento/proteção; RBAC institucional permanece na auditoria. O acesso atual de alunos por nome/nascimento foi preservado e é previsível; não equivale a autenticação forte para uma oferta comercial. Qualquer troca por senha/PIN/convite exige transição explícita, sem cortar acessos existentes silenciosamente.

O índice e a compatibilidade aumentam leituras Firestore, sujeitas às cotas do projeto; nenhuma dependência paga, serviço de IA ou billing foi ativado. BNCC permanece após os gates prioritários.

Teste real adicional identificou hostname interno do Next diferente do Host do acesso por IP. Checagem de origem corrigida para Host/protocolo, sem confiar em forwarded-host; dez testes HTTP e revisão independente aprovados. Cursor de paginação depois da exclusão do documento âncora também verificado no emulador.
