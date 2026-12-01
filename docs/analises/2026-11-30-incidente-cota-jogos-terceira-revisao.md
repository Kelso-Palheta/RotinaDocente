# Contenção de cota — Terceira revisão independente

30/11/2026. **Lote A aprovado tecnicamente, localmente.** Reconexão manual e corrida entre polling antigo e quota posterior corrigidas. Bloqueios das revisões anteriores superados; relatórios preservados como histórico. Nesta revisão foram alterados somente documentação/evidências, sem edição produtiva/testes, commit/push/deploy, ativação de cobrança ou abertura de gate.

## Correção conferida

Cada evento de quota incrementa versão e mantém deadline monotônico. Polling captura a versão ao iniciar: sucesso ou erro comum antigo preserva erro/indisponibilidade de evento posterior e não antecipa consultas. Somente consulta nova válida após a espera restaura conexão. Reconectar não ignora nem prorroga quota; visibilidade/expiração preservam um único timer. Cota recebida em comando/resposta segue o mesmo controle.

Reproduções independentes de reconexão antecipada e corrida de resposta/polling passaram intactas. Novos testes cobrem comando concorrente, erro comum antigo, nova quota estendendo prazo, consulta antiga concluída depois da expiração e visibilidade/recibo preservados. Não foram encontrados novos bloqueios no escopo de contenção revisado.

## Verificações próprias

Evidências: `docs/evidencias/2026-11-30-incidente-cota-jogos-terceira-revisao/`.

| Verificação | Resultado |
| --- | --- |
| HTTP/quota/polling/reconexão/reproduções/medição | **7 arquivos, 20/20 testes aprovados**, exit 0 (`focados.log`) |
| Suíte completa, `--maxWorkers=2 --passWithNoTests` | **591 arquivos aprovados, 5 ignorados; 2743 testes aprovados, 11 ignorados, zero falhas**, 185,02 s, exit 0 (`suite-completa.log`) |
| Build executado após testes | 50/50 páginas, exit 0 (`build.log`) |
| ESLint dos cinco arquivos produtivos do Lote A | Sem erros/avisos, exit 0 (`lint.log`) |
| Hashes protegidos da correção | **28/28 OK**, incluindo useEntregas da frente IA preservado (`hashes.log`) |
| `git diff --check` | Limpo |

Logs da suíte contêm avisos conhecidos do jsdom para mídia/canvas não implementados, sem falhas; validação não equivale a homologação de mídia em aparelho. Não foram necessários dados reais, conexão com banco de produção ou chamadas IA para os testes.

## Alcance e pendências obrigatórias

Aprovação restrita à contenção: polling de 5 s, suspensão em aba oculta, erro de cota identificado e cooldown preservado. **Não recupera cota consumida, não confirma restabelecimento em produção e não resolve a amplificação estrutural das leituras**. Não publicar nem habilitar cobrança como parte desta revisão.

Próxima prioridade: **Lote B**, especificar e validar projeções agregadas/leituras direcionadas para retirar listagens completas de participantes e respostas do polling, preservando autorização/matrícula, revelação de gabarito, recibos, ranking acumulado e compatibilidade de salas. O desenho inicial do Antigravity ainda exige análise técnica; não está aprovado para schema/migração. Capacidade do Spark precisa ser medida no novo desenho, sem prometer que suportará qualquer quantidade de salas.

Confirmar capacidade/retorno real separadamente, após renovação/liberação de quota e versão revisada efetivamente disponível. IA-03 b4a já foi aprovado localmente em revisão própria; b4b/B5, Aleatório progressivo, legado e C continuam pendentes. Gate IA permanece fechado.
