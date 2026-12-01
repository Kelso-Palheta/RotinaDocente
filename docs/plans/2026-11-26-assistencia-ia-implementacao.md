# Assistência de IA — plano de implementação aprovado por etapa

**Objetivo:** implementar base compartilhada e piloto revisável do planejamento, preservando operações manuais e registros oficiais.
**Arquitetura:** domínio de patches tipados, serviço sem persistência, gateway de tentativa única e componente de prévia. BYOK ativo isolado por UID e sessão; o legado global não será migrado automaticamente.
**Stack:** Next/React/Firebase/Vitest existentes, sem dependências novas.

Aprovação: usuário pediu “vamos implementar” após diagnóstico. Escopo desta entrega: base e piloto, não todas as fases futuras. Gate contratual IA-03 continua fechado; endpoint novo não chama provedor em produção. Não habilitar por variável de ambiente como substituto de revisão contratual. Testes injetam um gateway simulado; código do transporte é verificável sem chave real. Fluxos legados ainda não migrados serão registrados como pendência, sem alegar segurança integral.

1. Criar testes novos para BYOK por sessão/conta e patches/serviço/HTTP (Red); implementar (Green). Manter repositório antigo apenas para contrato legado, sem consumidores ativos.
2. Configuração ativa não grava nova chave no localStorage nem Firestore. Chave em sessionStorage identificado por UID; apagar sessão anterior na troca/logout. Conectar exige principal confirmado Firebase/Django com namespace separado; explicar necessidade de reconexão. Registros antigos não são apagados indiscriminadamente nem reutilizados.
3. Definir objetivo, orientação de etapa por ID e avaliação. Contexto allowlist, confirmação de revisão de dados e sem gravação automática. Professor aceita cada proposta, vínculo anual intacto. Testar concorrência e campo editado depois da geração.
4. Reutilizar transporte estrito do Studio para schema pequeno de assistência; sem importar schema de slides para este caso. A chamada real permanece bloqueada no handler por IA-03.
5. Integrar painel ao editor regular de conteúdo; UI indica gate pendente. Provar manual/previews com dependências simuladas. Não criar resposta fictícia quando serviço estiver indisponível.
6. Executar testes novos, suíte completa, lint/build; registrar contagens, limites e pendências. Sem commit/push/deploy: decisão local preservada.

Testes existentes não serão editados. Revisão crítica de credenciais e concorrência obrigatória antes da conclusão; revisar diff e cenários adversariais, sem presumir correção por contagem de testes.
