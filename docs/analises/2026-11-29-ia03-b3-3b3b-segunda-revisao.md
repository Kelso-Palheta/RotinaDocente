# IA-03 B3.3b3b — Segunda revisão independente

29/11/2026. **Não aprovado: permanece caminho permissivo para destino desconhecido.** A troca entre provedores conhecidos foi corrigida, mas a ausência do destino inicial não bloqueia necessariamente o transporte. Nenhuma alteração produtiva ou em testes recebidos nesta revisão; somente teste independente e documentação/evidências. Sem publicação, commit/push ou gate.

## P2 — Origem nula aceita destino efetivo posterior

Em `frontend/src/hooks/agentes/useAgentChat.js`, `prepararRevisao` admite `destinoOrigem.provedor === null`; `validarRevisaoPendenteVigente` aceita `null === null`. Depois dos headers, o ramo `provedorCapturado ? ... : provedorPosHeaders !== null` aceita um provedor efetivo válido quando o provedor capturado e o local continuam nulos. Assim, a conferência mostra apenas “Provedor pessoal conectado” e não vincula o destino real.

Reprodução independente com hook real, sessão sintética fixa, getter local retornando `{}` e resolvedor autenticado devolvendo `x-user-ai-provider: gemini`: preparar, marcar e confirmar dispara fetch e grava pergunta/resposta. Esperado: bloquear transporte quando o destino da revisão é desconhecido. Teste novo `tests/unit/components/agentes/DestinoAusenteRevisaoIndependenteB33b3b.test.jsx`: **1 falha**, porque fetch é chamado. Fronteira de metadados/headers simulada, sem serviço externo; isso não prova incidente real ou caminho comum sob configuração íntegra.

O fallback contraria o requisito explícito de bloquear ausência de provedor e a instrução de não introduzir bypass para fixtures antigas. Quatro testes recebidos ainda mockam `getClientAIHeaders: () => ({})` embora seus headers autenticados usem Gemini: AgentesHistoricoRevisao, AgentesHistoricoRobustez, AgentesHistoricoRevisaoIndependente e AgentesHistoricoDesmontagemRetry. Esses mocks devem representar um destino conhecido, sem enfraquecer produção. Não se afirma intenção do implementador; a combinação entre fixtures e ramo permissivo é verificável no código.

## Verificação executada

- Reprodução nova: 1 falha pertinente (`destino-ausente-red.log`).
- Comando focado coletou também a reprodução nova, apesar do filtro solicitado: **21 arquivos: 20 aprovados e 1 falhou; 139 testes aprovados e 1 falhou; exit 1** (`focados-entrega.log`). Inclui os três casos independentes anteriores e quatro testes da correção, todos verdes.
- Hashes do baseline da correção: **34/34 OK** (`hashes.log`), incluindo reprodução anterior e arquivos fora do escopo.
- ESLint do hook: exit 0 (`lint.log`). `git diff --check` limpo.
- Build e suíte completa não repetidos nesta revisão: bloqueio já comprovado. Resultados da entrega permanecem evidência histórica, não aprovação independente atual.

Evidências próprias: `docs/evidencias/2026-11-29-ia03-b3-3b3b-segunda-revisao/`.

## Correção e autorização pendente

Exigir provedor capturado válido e igualdade com o atual e os headers efetivos; ausência bloqueia, sem I/O de transporte/persistência. Não derrubar sessão global nem impedir nova revisão após configurar destino válido. Preservar todas as verificações existentes.

Repasse concreto: `docs/prompts/2026-11-29-antigravity-ia03-b3-3b3b-correcao-destino-ausente.md`. Ajuste dos quatro mocks depende de autorização específica: somente retornar `x-user-ai-provider: gemini` no getter local, preservando demais fixtures, expectativas e cenários. Autorizações anteriores de preparação/confirmação não cobrem essa alteração adicional.

Após correção: TDD, regressões, build/lint/suíte completa, hashes/AST e nova revisão. B3.3b4–b5, recuperação legada explícita, minimização visual e C continuam pendentes; gate fechado e sem publicação.
