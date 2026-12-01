# Antigravity — correções urgentes de jogos avaliativos

Implementar no checkout atual `/Users/kelsopalheta/Developer/RotinaDocente`. Professor precisa concluir avaliações de fim de ano; prioridade operacional, sem perder resultados das duas turmas já utilizadas.

Leia integralmente:
- AGENTS.md, specs/RULES.md, PRD.md, TESTS_SPEC.md.
- **specs/JOGOS_AVALIATIVOS_URGENTE_SPEC.md** e **docs/plans/2026-12-01-jogos-avaliativos-urgente.md**: escopo/aceite desta tarefa.
- `specs/JOGOS_ATIVIDADES_CICLO_SPEC.md`.
- `specs/AULA_GAMIFICADA_LOTE_B_SPEC.md` e `docs/analises/2026-12-01-aula-gamificada-lote-b-conclusao.md`.

## Atenção ao estado recebido

Há alterações locais NÃO commitadas de Lote B, implementadas neste chat e validadas: 3.005 testes aprovados/14 ignorados, build51/51, revisão independente e emulador SDK. **Preservar integralmente.** Não resetar checkout, não reimplementar esboço antigo, não editar protegidos para fazer teste passar. Baseline é o estado atual do filesystem, não só HEAD. Capture hashes antes de mexer e registre seu diff separado.

Lote B reduz polling preparado de30alunos/rodada5 de185→6 leituras aluno/182→2 docente. Ainda não foi publicado. Não garante50min gratuitos: duas turmas compartilham cota e o cliente ainda pode gerar muitas consultas. Emulador30simultâneos teve119tentativas/18,5s; trate contenção/latência como risco real a medir, não como desculpa de conexão lenta.

## P0 — corrigir primeiro

**A. Quiz avaliativo indevidamente abre plataforma2D; andar reinicia jogador.**
- Rastrear experiência de `PrepararSala.jsx`/plano → `AulaGamificadaService.criarSala` → DTO/normalizador → `SalaAlunoView.jsx`.
- Quiz padrão deve abrir perguntas; plataforma só sob opção explícita. Preservar experiências opcionais e caminho direto acessível, inclusive salas já existentes.
- Pista estática: pai passa callback inline e `revisao-autonoma/Plataforma2D.jsx` recria mundo/jogador em efeito `[fase,onDesafio]`. Reproduzir reset com polling/rerender/coleta/relógio; corrigir estabilidade do ciclo de vida sem desligar controles ou fingir ausência de morte. Verificar também física/colisões e móvel390px.
- Teste novo deve falhar antes da correção e comprovar movimento contínuo, mesmo callback mudando de identidade, além de mudança real de fase e morte legítima.

**B. Heróis exige repetir confirmação e demora para avançar.**
- Investigar `jogos/JogoHerois.jsx`, `SalaAlunoView.jsx`, `AcessoAlunoView.jsx`, `useSalaGamificada.js`, `api.js`, `CicloAtividadesService.js` e serviço/DTO. Atualmente escolher alternativa já chama onResponder: não introduzir envio duplicado.
- Um acionamento de confirmar deve bastar; distinguir seleção/confirmar com interface clara, ocupado imediato, trava de duplo toque, requestId estável, retry seguro e seleção preservada.
- Aplicar recibo retornado sem depender de polling redundante, mantendo validação do servidor e sem antecipar gabarito/nota. Não bloquear por animação/áudio. Ao vivo aguarda professor com mensagem clara; remoto avança individualmente quando resposta concluída.
- Medir rede lenta/perda/reconexão: tempos de clique/envio/recibo/avanço e número de requests. Não declarar “é internet” sem evidência.

**C. Atividade e notas não aparecem/atualizam no Diário.**
- Rastrear de ponta a ponta, não só mock: criação com finalidadeavaliativa e turma correta → atividades pendentes do Portal → respostas → relatório → finalizar → prévia/confirmar sincronização → Diário aberto e reaberto.
- O contrato existente NÃO sincroniza só por concluir/finalizar. Reaproveitar `RelatorioAvaliacao.jsx`, API, `finalizarAvaliacao`/`sincronizarDiario`, repositório/hook de persistência do Diário e portal. Tornar o percurso de “Concluir e enviar ao Diário” visível e guiado, preservando prévia/confirmacão antes de nota.
- Exibir status verdadeiro por turma/bimestre; mensagens de sucesso só após persistência. Evitar duplicar colunas/atividades/notas em retry ou sobrescrever por estado local antigo. Preservar outros bimestres, revisões manuais, isolamento e histórico. Não ativar nota automática silenciosa ou alterar critério de pontuação.

**D. Firebase atingiu limite após duas turmas.**
- Integrar/preservar Lote B e medir TODAS operações: polling, listagem, histórico/relatório, respostas/SDK-retries, Diário, navegação e múltiplas abas.
- Evitar timers paralelos/reconexão agressiva; respeitar Retry-After, aba invisível, sala finalizada e ausência de polling remoto. Não carregar relatório histórico a cada tick nem cachear autorização. Retorno de comando/recibo atualiza interface quando correto.
- Apresentar orçamento completo de duas turmas para15/50min e ritmo de polling escolhido. Sem afirmar que código recupera cota já gasta, sem ativar billing, trocar banco ou instalar dependências. Se não couber no Spark, explicitar limitação e propor redução adicional; não esconder tráfego nos testes.

## P1 — relatório e edição, sem segurar hotfix P0

**E. Resultados dentro da sala docente.** Relatório já existe mas `SalaDocenteView` o monta só quando encerrada. Dar acesso explícito a relatório parcial/final, inclusive remoto aberto, com alunos/turmas, respondidas, acertos, erros, não respondidas e pendentes, pontos do jogo e nota acadêmica separados. Reusar detalhes/CSV/PDF. Segurança de publicação e resultado próprio do aluno mantidas. Relatório sob demanda, sem custo histórico no polling.

**F. Edição completa da sala.** Disponibilizar todos campos de preparação/configuração com validação server-side, proprietário e revisão. Antes de aplicação pode editar com segurança; depois de início/respostas/publicação, alterações incompatíveis geram nova versão/aplicação vinculada, preservando respostas e notas originais. Permitir metadados/prazo seguros com auditoria. Nunca “editar completamente” apagando resultados ou mudando prova já respondida retroativamente. Não criar bypass de matrícula/revisão.

## Arquivos prioritários

`frontend/src/components/aula-gamificada/{PrepararSala,SalaAlunoView,SalaDocenteView,AcessoAlunoView,RelatorioAvaliacao}.jsx`, `jogos/JogoHerois.jsx`, `api.js`, `useSalaGamificada.js`; `components/revisao-autonoma/Plataforma2D.jsx` e `dominio/revisao-autonoma/plataforma.js`; `aplicacao/aula-gamificada/{AulaGamificadaService,CicloAtividadesService,EstadoLeituraService}.js`; `dominio/aula-gamificada/{sala,avaliacao,estadoLeitura}.js`; `infraestrutura/aula-gamificada/{httpServidor,FirestoreStore}.js`; Diário e Portal somente onde a causa demonstrada exigir.

## Disciplina e entrega

- TDD por incidente. Criar testes novos. **Nenhuma nova autorização para editar testes antigos.** A permissão anterior do contador Lote B é estritamente aquela já aplicada; não ampliá-la. Se houver conflito de fixture, informar arquivo/delta exatos, sem enfraquecer assertivas/timeout ou criar bypass produtivo.
- Preservar mudanças locais/nota/cota/auth e não misturar IA b4b, Storage, slides, progressivo ou redesign geral. Sem dados reais em testes; não reiniciar, excluir, editar ou sincronizar salas reais para ensaiar correção.
- Não autoaprovar, publicar, fazer commit/push/deploy, alterar billing/rules ou migrar produção. Não enviar chaves, prompts, nomes ou respostas de alunos em evidência/log.
- Entregar P0 primeiro se P1 demorar: relatório de causas comprovadas/hipóteses ainda abertas, diffs delimitados, novos testes Red/Green, evidência em navegador com aluno/professor e rede lenta, contagem de requests/leituras/escritas, regressões/emulador/lint/build/suíte completa sequenciais e hashes dos protegidos.
- Atualizar specs/TASKS/TESTS_SPEC/API/banco quando aplicável e `docs/analises/2026-12-01-jogos-avaliativos-urgente-conclusao.md`, evidências em `docs/evidencias/2026-12-01-jogos-avaliativos-urgente/`. Indicar exatamente o que está pronto e o que resta. Devolver para revisão independente neste chat antes da publicação.
