# Planejamento anual — correções e validação real (28/12/2026)

Autorização: corrigir AN-01..05 da auditoria `docs/analises/2026-12-28-planejamento-anual/README.md`, preservar dados e validar criar/importar/editar/salvar/reabrir. Ampliação explícita: professor quer os dois fluxos de IA — organizar currículo fornecido e criar anual por disciplina/série/objetivos — além da criação manual. O teste pessoal do professor é etapa própria; não declarar concluído em seu lugar.

## Regras
- DOCX: decodificar entidades XML uma única vez como texto; preservar quebras, tabulações e separação dos parágrafos/células; não executar HTML, resolver entidades externas ou alterar DOC legado/TXT/PDF. Sem dependências novas.
- Falha ao abrir: estado identificável com repetição e retorno à lista; formulário de novo plano não fica habilitado nessa situação. Resposta tardia/conta antiga não prevalece.
- Estrutura sugerida: prévia/confirmar antes de substituir períodos; cancelar preserva rascunho; snapshot em memória permite restaurar etapas/tempo anteriores, inclusive em anual ainda não salvo. Restaurar não desfaz título/contexto externos; avisar sobre edições subsequentes nos períodos. Nada grava automaticamente.
- Importação: comparar também ano/tipo com base inicial; descarte restaura a base e limpa pendência. Salvar/descartar elimina aviso de saída já resolvido. Erro novo não é escondido.
- IA anual: mesma rota autenticada/BYOK, contrato discriminado `modo: criacao` para solicitação livre; ausência do modo preserva importação literal. Criação recebe contexto e solicitação limitada; retorna quatro bimestres válidos, conteúdo/objetivos revisáveis, sem IDs/autoria/fontes inventadas, códigos BNCC, notas ou persistência automática. Nunca afrouxar literalidade da importação.
- UI: entradas distintas “Criar anual com IA” e “Importar currículo com IA”; revisar solicitação/texto e distribuição antes de abrir editor. Mudar modo/conta descarta somente por escolha autorizada, sem aproveitar texto ou respostas antigas.
- Proposta IA não é currículo oficial nem checagem científica. Avisos explícitos de revisão de referências/cobertura. Organização livre é distinta de transcrição literal.
- Transporte anual limitado: uma tentativa de geração por gesto, provedor/modelo selecionados e cofre/modo temporário existentes; parar em 429/truncamento, sem cascata/fallback pago, timeout/cancelamento e erros sem eco de segredo. Outros consumidores do gateway legado permanecem intactos.
- Manter coleções, campos de planos, revisões/idempotência, turmas, vínculos anuais, quadros e regras de notas. Sem migração ou reescrita de registros existentes.

## Aceite e validação
Testes novos antes de src: DOCX real com entidades/runs/quebras/tabelas; falha/repetição/troca e restauração da estrutura; importação pendente por ano/tipo e avisos; criação IA domínio/HTTP sem writes e separação de modo literal; transporte sem repetição/segredo; ciclo de UI gerar → revisar → editar → salvar → reler. Preservar todos os testes existentes. Suíte completa, lint e build antes de commit/push; homologação no navegador com planos sintéticos e IA real sem dados de alunos. Revisão independente dos fluxos de preservação e IA. Publicar versão validada para o teste real solicitado pelo professor, sem avançar a outros motores.

Guia do professor: criação manual, organização de arquivo e criação livre por IA em passos curtos, com conferência e reabertura. Não operar o seu plano real nem marcar sua validação pessoal como feita. Bloqueio do ambiente de upload deve ser resolvido por meio autorizado ou informado; não ampliar permissões da extensão sem consentimento.
