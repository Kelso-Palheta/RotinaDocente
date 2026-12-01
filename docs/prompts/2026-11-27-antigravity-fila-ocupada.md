# Antigravity — impedir aceite enquanto a fila carrega

Projeto `/Users/kelsopalheta/Developer/RotinaDocente`. Leia AGENTS aplicáveis e preserve trabalho alheio. Lote anterior: 44 testes focados passaram na revisão do chat; preservação da fila com estado real está corrigida. Resta o caso abaixo. Gate IA-03 fechado, sem dependências ou publicação.

## Reprodução confirmada

`docs/evidencias/2026-11-27-ia-universal-revisao/fila-em-andamento.test.jsx` usa um editor com `useState`:
1. Consultar dois destinos vazios; primeira resposta chega, segunda permanece pendente.
2. Botão Aplicar da primeira proposta está habilitado mesmo com `ocupado=true`.
3. Aceitar muda plano, reconhecido como aceite local. Cleanup aborta consulta antiga.
4. `finally` verifica `vigente()`, que agora é falso; `setOcupado(false)` não ocorre. Painel permanece Consultando mesmo após resolução da segunda resposta.

Log: `docs/evidencias/2026-11-27-ia-universal-revisao/fila-em-andamento-falha.txt`.

## Correção mínima

- Desabilitar aplicação de sugestões enquanto `ocupado` estiver true, tanto prévia única quanto itens da fila.
- Guardar também os handlers `aplicar` e `aplicarItemFila` contra aceite durante consulta, sem depender apenas de botão disabled.
- Não liberar escrita com consulta pendente nem remover guardas de contexto/conta para corrigir o estado ocupado.
- Criar teste novo, sem alterar testes existentes: primeira resposta disponível/segunda pendente → aplicar desabilitado, nenhuma alteração de plano; resolver segunda → ocupado encerra, ambas propostas permanecem e os dois aceites funcionam sequencialmente. Usar wrapper `useState` real, não apenas callback vi.fn().
- Validar também falha parcial: interrompe novas chamadas, libera UI e mantém prévia válida já recebida.

Atualizar TESTS_SPEC/TASKS/relatório/evidências. Rodar testes focados, lint e build pertinentes; executar a suíte completa antes de declarar entrega concluída. Não alterar o cenário antigo autorizado além do clique já aplicado pelo chat. Sem commit/push/deploy ou envio real ao Gemini.
