# Segurança V3 — isolamento de notas publicadas (2A)

## Resultado local

Novas publicações ficam em `professores/{uid}/notasAluno/v2_{chave}`. A chave codifica o par turma/aluno, distinguindo IDs com underscores; a regra compara UID explicitamente. A coleção global legada nega toda leitura, consulta, escrita e exclusão por SDK. Nenhuma migração em massa, regra implantada ou dado remoto alterado.

O Portal continua autenticando o aluno e conferindo vínculo vivo antes de ler notas. O BFF/Admin combina histórico legado com recortes privados, projetando apenas as notas do aluno. Publicação anual completa dispensa legado; atualização parcial preserva outros períodos e recuperação. Erro privado é informado e não libera fallback silencioso.

Todos os escritores ativos de notas publicados identificados foram atualizados: API publicar-notas, sincronizações de turma/aluno e integração de simulado. Os helpers SDK antigos importados sem uso pelo Portal não concedem acesso ao legado bloqueado; a navegação ativa já utiliza o BFF.

## Revisão e preservação de notas

A revisão independente identificou dois riscos, reproduzidos por testes novos e corrigidos:

1. Sincronização individual: máscara substitui somente os períodos enviados. Outros períodos privados permanecem e o registro não declara mapa completo.
2. Primeiro simulado privado: usa o bimestre canônico completo do Diário atualizado; preserva atividades, configuração e outras notas do próprio aluno.

Sincronização da turma marca apenas o mapa de bimestres como completo; recuperação legada continua disponível. Publicação parcial de recuperação ausente grava null explícito, evitando ressuscitar nota antiga; zero permanece zero. Usuário autorizou somente atualizar o simulador de máscaras do teste anterior; nenhuma asserção removida ou enfraquecida.

## Evidência

- RED: acesso global indevido reproduzido no emulador; 2 falhas dos escritores parciais reproduzidas antes das correções.
- GREEN focado: 21 testes em 7 arquivos. Testes novos do emulador: 3 aprovados, cobrindo operações entre contas, consulta global negada, dono privado e UIDs com prefixos semelhantes.
- Revisão independente final: ambos os P1 resolvidos, sem outro P1/P2 no delta.
- Lint dos arquivos alterados aprovado. Suíte completa: 2322 aprovados, 10 ignorados, zero falhas. Build Next 16.4.6 aprovado.

### Limite encontrado na regressão antiga do emulador

`atividades_firestore_emulador.mjs`: 4 testes aprovados; uma asserção espera 403 e recebe HTTP 500 ao tentar alterar entrega alheia. O mesmo resultado ocorre carregando as regras originais de HEAD em projeto local separado; portanto não foi introduzido pela restrição de notas. Nenhum teste antigo foi alterado para esconder o resultado. Causa isolada: acesso ao campo `professorId` ausente na regra de criação. Guarda explícita preserva a exigência de autoria e retorna recusa limpa. Regra corrigida; os cinco testes antigos e os três novos passaram juntos (8/8), sem alterar testes antigos.

Java portátil Temurin 21 foi baixado e seu SHA-256 conferido para executar exclusivamente o emulador em `/tmp`; nenhuma instalação global ou dependência do aplicativo acrescentada.

## Próximos gates

Cadastro global de logins (2B) ainda tem permissão ampla para professores autenticados. Fechá-lo exige BFF com prova de vínculo no Diário, resolução de homônimos sem expor identidades, identidade global imutável e revisão dos consumidores de redação/publicação. Não implantar isoladamente nem declarar a segurança completa.

Depois: isolamento/proteção BYOK e integração curricular/BNCC. Evidências em `docs/evidencias/2026-11-26-seguranca-v3/notas-privadas/`.

Referência: [Firestore — regras e consultas](https://firebase.google.com/docs/firestore/security/rules-query), [condições de autorização](https://firebase.google.com/docs/firestore/security/rules-conditions). Admin ignora regras de cliente: autorização do BFF permanece obrigatória.
