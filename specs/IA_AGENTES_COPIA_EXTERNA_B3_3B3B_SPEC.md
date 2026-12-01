# IA-03 B3.3b3b — Revisão da cópia externa dos agentes

29/11/2026. **Aprovado tecnicamente localmente na terceira revisão independente**, após corrigir troca de provedor e destino ausente. Verificação própria: 2703 testes aprovados, 11 ignorados, zero falhas; focados 144/144; build/lint/hashes/AST e quatro getters autorizados aprovados. Relatório `docs/analises/2026-11-29-ia03-b3-3b3b-terceira-revisao.md`. Sem publicação, commit/push ou gate.

## Objetivo e limites

**Histórico da segunda revisão independente (29/11), superado pela terceira revisão aprovada:** Troca entre provedores conhecidos corrigida, mas destino capturado nulo aceita headers de provedor válido quando getter local continua sem destino. Reprodução nova falhou; relatório `docs/analises/2026-11-29-ia03-b3-3b3b-segunda-revisao.md`. Exigir presença e igualdade dos destinos, sem fallback para preservar fixtures. Ajustar somente os quatro getters locais dos testes listados no novo repasse depende de autorização específica adicional; as verificações continuam intocadas.

Antes de cada envio ou retry, o professor confere uma cópia editável de **todas as mensagens que serão enviadas**: histórico de usuário, respostas anteriores do assistente e pergunta atual. Editar a cópia não substitui o histórico original. Declaração de revisão vincula o conteúdo exato ao contrato validado no servidor; não comprova anonimização, identidade do revisor ou autorização contratual.

Preservar RN-14/RN-15, B3.3b3a, prompts exclusivamente no servidor, provedor/modelo BYOK, temperature 0.7, maxTokens 4000, resposta HTTP atual, 50 mensagens, 32000 caracteres por mensagem e corpo total de 256 KiB. Não alterar autenticação global, SDKs, gateway geral, notas ou persistência remota. Legado global permanece intacto/inativo. Reutilizar SHA-256 e serialização canônica exportados de `dominio/ai/revisaoConteudoIA.js` sem alterar esse módulo compartilhado.

## Fluxo e propriedade

1. `sendMessage(text)` prepara revisão **local**, sem headers autenticados, fetch, chamada IA ou gravação da pergunta em storage. Preservar texto original para eventual envio confirmado. A UI abre diálogo acessível “Revisar conteúdo para IA”, com origem do provedor visível, papéis somente leitura e conteúdo editável de cada mensagem.
2. Selecionar até as últimas 50 mensagens, incluindo a pergunta atual, antes da prévia. Informar quantas mensagens anteriores ficaram fora; sem truncar conteúdo, resumos automáticos ou novo corte depois da confirmação. Histórico anterior fora da seleção nunca entra no corpo/digest. Mensagem acima do limite ou corpo final acima de 256 KiB bloqueiam com orientação; não truncar silenciosamente.
3. Snapshot externo é cópia independente, em memória. Não persistir cópia editada nem declaração no histórico, backup ou logs. Nesta etapa não oferecer edição de role, reordenação ou exclusão de mensagens: cada conteúdo pode ser desidentificado. O professor pode cancelar para reformular a pergunta. Conteúdo vazio bloqueia a confirmação.
4. Checkbox inicialmente desmarcado: “Revisei todas as mensagens e removi dados pessoais desnecessários.” Confirmação final separada “Confirmar e enviar”. Modificar qualquer texto invalida confirmação. Cancelar/fechar não chama headers/rede nem modifica histórico; restaurar pergunta original no campo ao cancelar, sem transferi-la a outra conta.
5. Capturar origem imutável da revisão: conta canônica, agentId, chave, versão da conversa e assinatura do histórico/pergunta base. Conta, agente, logout, limpeza, nova conversa ou mudança do contexto base invalidam revisão e confirmação. Guardar antes de preparar/confirmar, resolver headers, fetch e aplicar cada resultado; funcionar sem rerender. Guardas não podem adotar conta atual como se fosse proprietária da cópia anterior.
6. Somente após confirmação válida, acrescentar a **pergunta original** uma vez ao histórico local do proprietário e enviar exclusivamente a cópia revisada. Acrescentar a resposta recebida ao histórico local com as guardas existentes. Não substituir mensagens originais pelas cópias editadas. O vínculo é o snapshot confirmado, não uma reconstrução posterior a partir do histórico.
7. Retry sempre reabre revisão e exige nova confirmação; não duplica a pergunta original após falha. Não manter uma autorização reutilizável para novo envio. Duplo clique não cria duas revisões/chamadas concorrentes. Reabrir/cancelar/confirmar não pode liberar operação obsoleta nem recrear storage apagado. Preserve StrictMode e cancelamento de B3.3b3a.
8. Alertas locais de possíveis identificadores são auxiliares, sem IA externa e sem promessa de detecção completa; podem reutilizar detecção existente. Não enviar nomes de conta, UID, tokens, chaves, storageKey ou arquivo ao provedor. Credencial BYOK permanece exclusivamente no mecanismo existente de headers, nunca dentro da cópia textual.

9. Esclarecimento da revisão independente: destino exibido faz parte do contexto da conferência. Capturar identificador do provedor em metadados locais, sem credenciais; revalidar antes de confirmar/persistir/obter headers e após sua resolução, comparando também o provedor efetivo dos headers antes do fetch. Mudança ou ausência do destino invalida confirmação e exige nova revisão; não enviar silenciosamente a fornecedor novo nem manter credenciais antigas. Não exige alteração do digest HTTP ou autenticação global.

## Contrato HTTP planejado

Domínio novo sugerido: `frontend/src/dominio/agentes/RevisaoConversaIA.js`.

Snapshot canônico **exato**, sem normalizar/recortar textos depois da prévia:

```js
{
  versao: 'ia-revisao-agentes-b3.3b3b-v1',
  escopo: 'agentes-conversa',
  agentId, // ensino-medio | fundamental-2
  messages: [{ role: 'user' /* ou assistant */, content: 'texto conferido' }]
}
```

`impressaoDigital = calcularImpressaoDigitalSnapshot(snapshot)`, reutilizando serialização canônica existente. Ordem, role, conteúdo de cada mensagem e agentId participam do digest. Construir projeção fechada com mensagens contendo somente role/content; rejeitar mensagens com campos extras pelos validadores existentes.

```js
POST /api/agentes
{
  agentId,
  messages, // cópia revisada exata
  revisaoConteudo: {
    versao: 'ia-revisao-agentes-b3.3b3b-v1',
    escopo: 'agentes-conversa',
    confirmado: true,
    impressaoDigital: '64 caracteres hexadecimais minúsculos'
  }
}
```

Servidor autentica antes de ler o corpo; mantém validação de chave, tamanho bruto, JSON, agentId e mensagens antes da declaração (preservar erros existentes de payload inválido). Para payload estruturalmente válido, ausência de declaração => 400 `CONTENT_REVIEW_REQUIRED`; estrutura/versão/escopo/confirmado/digest inválidos => 400 `CONTENT_REVIEW_INVALID`; digest divergente => 400 `CONTENT_REVIEW_MISMATCH`. Nenhum desses caminhos invoca callAI. Respostas privadas/no-store e nosniff preservados.

Após validar, callAI recebe somente prompts existentes + mensagens projetadas da cópia validada + parâmetros/configuração existentes. Não encaminhar declaração, digest, identidade, opções da UI ou campos extras do envelope. Ausência de revisão nunca tem fallback legado. Digest não é assinatura ou mecanismo de autenticação.

## Testes e autorização

Novos testes de domínio, hook/UI real e integração HTTP devem provar: digest de todos os campos/ordem, rejeição de adulteração, histórico assistant identificado editado e ausente do transporte original, confirmação obrigatória, invalidação após edição, cancelamento sem I/O, retry sem duplicação, conta/agente/clear/logout em cada await e antes do clique sem rerender, cópia/exportação preservadas, limites no envelope completo, nenhum legado ativado e projeção fechada observada em callAI.

Adaptações **autorizadas especificamente pelo usuário em 29/11/2026**, mediante resposta “autorizo” à solicitação que delimitou os oito arquivos abaixo. Autorização restrita à preparação/confirmação e às declarações nas fixtures; não permite alterar verificações:

- Nos testes de envio/retry de `AgentesHistoricoRevisao`, `AgentesHistoricoRobustez`, `AgentesHistoricoRevisaoIndependente`, `AgentesHistoricoDesmontagemRetry` e `IsolamentoHistoricoB33b3` (todos em `tests/unit/components/agentes/*.test.jsx`): acrescentar somente preparação/confirmação explícita, mantendo o ponto de captura da promise de transporte depois da confirmação; preservar asserts e os momentos de troca de sessão/clear/unmount que estão sendo testados. Não confirmar automaticamente no mock do hook.
- Em `tests/integration/agentes_api_revisao.test.js`, `agentes_api_validacao.test.js` e **somente PAYLOAD_AGENTES** de `ia_rotas_autenticacao.test.js`: acrescentar declaração às fixtures válidas, sem enfraquecer erros de payload inválido, limites, autenticação, provedor/configuração ou resposta. Payload inválido continua testando o erro original, não um bloqueio antecipado de revisão.

Os demais testes, inclusive reprodução independente de cópia, não têm autorização de alteração. Qualquer ampliação exige escopo exato e autorização. Baseline/hashes e comparação AST devem distinguir acréscimos de preparação de alterações das verificações; não aplicar normalização ampla que esconda expectativas alteradas. Não introduzir bypass produtivo para conservar fixture antiga. Aprovação de B3.3b3a não autoriza mudar testes para b3b.

## Aceite final e pendências

RED antes da implementação; GREEN novos e regressões; lint, build, suíte completa sem falhas, hashes protegidos e diff check; logs sem dados reais. Atualizar specs/contratos/pendências com estado real. Nova revisão independente obrigatória antes de encerrar lote. Gate segue fechado; recuperação legada explícita, gateway/atividades, apresentações/voz, minimização visual e C continuam separados.

## Autorização adicional — destino ausente (29/11/2026)

Usuário respondeu “autorizo” à solicitação específica: alterar somente o mock de `getClientAIHeaders` para retornar `{ 'x-user-ai-provider': 'gemini' }` em `AgentesHistoricoRevisao.test.jsx`, `AgentesHistoricoRobustez.test.jsx`, `AgentesHistoricoRevisaoIndependente.test.jsx` e `AgentesHistoricoDesmontagemRetry.test.jsx`, todos em `tests/unit/components/agentes/`. Preservar demais fixtures, asserts, conteúdo e cenários; nenhuma autorização para ampliar alterações. Registro supera a pendência de autorização nos relatos históricos. Correção produtiva, validações e nova revisão continuam pendentes; não manter fallback de destino nulo.
