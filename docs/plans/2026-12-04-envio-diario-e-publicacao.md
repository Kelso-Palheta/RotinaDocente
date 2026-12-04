# Plano de execução autorizado

1. Backend e domínio do envio opcional, TDD e emulador sintético: destinos, aproveitamento sem arredondamento intermediário, prévia/plano, confirmação transacional/idempotente, histórico e desfazer com revalidação. Rules negam acesso direto aos novos documentos. Reutilizar checkout limpo atual em branch codex/estudio-pedagogico, preservando alterações alheias.
2. Revisão de conformidade da especificação; correção de lacunas. Depois revisão de qualidade/isolamento/concorrência.
3. Interface do acompanhamento com seleção explícita, prévia/confirmação e histórico/desfazer. Guardas de contexto e rascunho local, TDD, revisão de conformidade e qualidade.
4. Validação integrada: dirigidos, emulador Firestore real, suíte completa, lint e build remoto. Sem notas reais para teste. Commit/push conforme preferência do projeto.
5. Investigar publicação no Portal após implementação: traçar escopo turma/período e verificar se existe comparação semântica para ignorar registros inalterados. Reproduções sintéticas; relatar evidências, sem publicação real de notas e sem ampliar correção sem base.

Contrato detalhado: specs/FORMULARIOS_ENVIO_DIARIO_SPEC.md. Comunicação Caveman Ultra; código e documentos legíveis.
