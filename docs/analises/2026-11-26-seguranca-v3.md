# Segurança antes da integração curricular — etapa inicial

## Estado

Correções locais validadas (suíte completa sem falhas). Não representam fechamento integral da auditoria. Sem deploy, migração de dados ou alteração das regras Firestore nesta etapa.

## Correções implementadas

- Dependências vulneráveis atualizadas; versões efetivamente resolvidas verificadas pelo teste de contrato. `happy-dom` removido (runner usa jsdom).
- Next/eslint-config-next 16.4.6; PDF.js 6.5.438; DOMPurify 3.5.0; Tiptap 3.35.0; Sharp 0.35.5; Zod 4.6.7; gRPC 1.14.7; PostCSS 8.5.23; Vitest 4.1.12. Firebase permanece na linha 12 (12.19.0), Admin na linha 14 (14.5.1).
- SheetJS 0.20.3 via distribuição oficial, com integridade no lockfile, em dependências de execução. Imports existentes `xlsx` preservados.
- Publicação de notas verifica token Firebase com revogação e exige `userId` igual ao UID autenticado. Não confia somente na presença do Bearer.
- Boletim individual projeta o mapa de notas por aluno antes da resposta, inclusive para documentos legados contendo dados de colegas.
- Publicação e sincronizações produzem somente notas do aluno correspondente. Sincronização usa substituição do mapa de bimestres com `mergeFields`, impedindo que merge recursivo conserve colegas antigos. Demais campos, atividades, configuração, zero e recuperação própria preservados.

## Evidência

- RED observado: contrato de versões (10 falhas), autenticação (4 falhas), boletim (1 falha), projeção ausente e merge legado (2 falhas).
- Novos contratos/auth/boletim/projeção: 19 testes aprovados. Sincronização e regressões de imagens: 13 aprovados, incluindo 2 testes novos de merge.
- Build Next 16.4.6 aprovado. Lint dos quatro arquivos fonte alterados aprovado. Revisão independente identificou merge recursivo e confirmou sua correção.
- `npm audit`: 63 ocorrências anteriores → 0 ocorrências no lockfile atualizado. Esse resultado cobre o catálogo npm consultado; não comprova ausência de vulnerabilidades, nem substitui revisão de autorização/segredos.
- Primeira suíte completa: 2284 aprovados, 9 falhas, 10 ignorados, mais dois arquivos que falharam ao importar Sharp. Os dois imports internos de Sharp foram adaptados com autorização expressa e suas regressões passaram. Quatro falhas de UI passaram isoladamente e na repetição sem build concorrente.
- Suíte repetida: **2303 aprovados, 3 falhas de autenticação simulada, 10 ignorados**, em 501 arquivos (495 aprovados, 2 falhos, 4 ignorados). Nenhum outro erro repetiu.
- Autorização recebida: somente a autenticação simulada dos dois arquivos foi adaptada. Comparação com HEAD confirmou todas as verificações originais intactas. Suíte final: **2306 aprovados, 10 ignorados, zero falhas**, em 501 arquivos (497 aprovados, 4 ignorados).

Evidências em `docs/evidencias/2026-11-26-seguranca-v3/`.

## Bloqueadores antes da BNCC

1. **Acesso Firestore global**: `alunoLogin` e `notasAluno` ainda permitem acesso amplo por docentes autenticados. Fechar regras exige coordenar resolução de homônimos, publicação, redação e SDK; fechamento isolado interromperia esses fluxos. Nenhuma regra parcial implantada.
2. **Credenciais BYOK**: armazenamento legado não está cifrado e precisa de isolamento por conta/migração explícita sem destruir chaves existentes.
Validação integral desta etapa concluída: suíte completa sem falhas. Publicação permanece suspensa; os bloqueadores de acesso e credenciais acima continuam pendentes.

## Próxima sequência autorizada

- Introduzir BFF autenticado para cadastro global de login: provas de vínculo no Diário do próprio UID, resolução sem revelar nomes/logins alheios, identidade global imutável, remoção somente do vínculo próprio.
- Transferir consultas globais dos clientes para esse contrato. Publicação de redações deve preservar atomicidade; não executar chamada HTTP dentro de callback de transação Firestore.
- Notas com proprietário/contexto explícitos; legado servido apenas pelo servidor após checagem de vínculo. Não usar prefixo ambíguo de ID concatenado como prova de propriedade.
- Testar isolamento entre duas contas, aluno sem vínculo, homônimos, publicação parcial, revogação e preservação de histórico no emulador; somente depois fechar regras em conjunto com os consumidores.
- Revisar BYOK e configuração operacional; depois selecionar catálogo curricular versionado, com fonte oficial e licença verificadas, integrado ao planejamento anual já existente. Jogos avulsos e revisão docente continuam disponíveis.

## Fontes primárias

- [Release Next 16.4.6](https://github.com/vercel/next.js/releases/tag/v16.4.6).
- [Release Sharp 0.35.5](https://github.com/lovell/sharp/releases/tag/v0.35.5).
- [Distribuição oficial SheetJS](https://docs.sheetjs.com/docs/getting-started/installation/nodejs/): registry público desatualizado; usar tarball oficial.
- Alertas e evidências completos: auditoria V3 original em Downloads e `npm-audit.json` desta etapa.
