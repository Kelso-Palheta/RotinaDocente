# Antigravity — Questões Multijogo Lote B, correção R2

Projeto `/Users/kelsopalheta/Developer/RotinaDocente`. Ler AGENTS.md, spec multijogo e `docs/analises/2026-12-03-questoes-multijogo-segunda-revisao.md` integralmente. R1 não aprovada. Preservar schema canônico corrigido, progressivo, outros lotes locais e todos os testes existentes.

1. M-R5: substituir deduplicação exclusivamente por instância por protocolo compartilhado/atômico antes da IA, sem I/O na transação. Mesmo requestId/origem/revisão/formato deduplica entre instâncias; payload divergente409 inclusive em voo. Definir falha/expiração/retomada sem repetir geração indevidamente nem persistir chaves. Teste precisa criar duas instâncias, como runtime real.
2. M-R9: origem revision não basta para aprovar conteúdo derivado. Contrato, UI e serviço devem validar versão/hash de cada variante vista pelo professor. Geração que muda variante entre prévia e confirmação exige409 e nova revisão; versões/dados antigos não sobrescrevem variante nova. Vincular idempotência ao payload completo autorizado.
3. M-R10: gateway ainda envia correta e omite respostaCorreta/criterioOrdenacao. Corrigir contexto canônico/prompt/saída para MC, pares, ordenação e abertas, sem adivinhar gabarito conhecido. Testar gateway real com chamarIA simulado, não somente serviço com gateway substituído.
4. M-R6: preservar edição de legado>4 alternativas (caso6 reproduzido), além de2/3; padrão4 em criação nova. Não truncar acervo nem mudar sessões antigas. Não relaxar validação de gabarito.
5. M-R8: editor deve permitir corrigir alternativas/gabarito, cartas/associações e ordem/critério antes de aprovar. Spans/li só exibem dados. Prévia ordenação deve seguir respostaCorreta, mesmo com array físico embaralhado; IDs estáveis. Provar edições reais UI→HTTP→persistência.

Começar por `tests/integration/questoes_multijogo_segunda_revisao.test.js`:4 RED+1 GREEN do SDK. Corrigir implementação e preservar aceites; adicionar contratos/integração/UI necessários. Manter7 reproduções originais GREEN e progressivo28 GREEN. Não modificar testes existentes sem autorização específica; listar arquivos/fixtures antigos de2/3 alternativas e alterações mínimas propostas, mantendo verificações.

`questoes_multijogo_nove_jogos_emulador.test.js` é store em memória. Entregar prova real local do pipeline com SDK/emulador demo e fluxo de resposta nos nove jogos, quatro alternativas/gabarito nos compatíveis, sem exposição de respostas futuras. Não chamar Map de emulador nem criação de sala de homologação completa do jogo. Medir leituras/bytes/IA/retries; medir payload real com imagens quando suportadas, sem duplicar mídia.

Preferência Gemini Free/configuração da conta, uma geração agrupada, nenhuma IA real nos testes. Manter autenticação/isolamento/publicação revisável, origem segura sem chave e descarte em troca de conta/revisão/cancelamento. Execução retroativa real continua posterior à revisão, sem banco de produção nesta tarefa.

Atualizar specs/TASKS/conclusão/evidências com pendências honestas. Dirigidos, suíte/build/lint/diffcheck e emulador apropriado; hashes5/5 e9/9. Entrega local para terceira revisão, SEM commit/push/deploy, instalação, dados reais, migração, mudanças em notas/regras globais ou edição dos outros lotes.
