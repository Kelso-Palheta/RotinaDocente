# Questões Multijogo — quarta revisão independente (R3)

03/12/2026. Revisão somente do Lote B R3, sem alteração de fonte produtiva, Central ou Apresentações. Duas leituras independentes, reprodução dos cenários e Firestore Emulator local com dados sintéticos; nenhuma IA real ou escrita em produção.

## Diagnóstico

Nenhum novo defeito bloqueante confirmado na correção R3. M-R5 e M-R11 corrigidos nos cenários verificados:

- Conclusão, falha e descarte pós-IA validam atomicamente identidade da tentativa e fencingToken antes de escrever. A expirada não sobrescreve B em andamento ou concluída. O finally remove somente o próprio registro local.
- Assinatura completa inclui revisão, hash da fonte e formatos; divergência rejeita409 mesmo com base de formatos igual. Replay exato mantém idempotência; falha da dona atual permite retomada imediata.
- IA permanece fora das transações e chaves não são persistidas nos cenários verificados.

O comentário do aceite R3 sobre formatos “em andamento” excedia o cenário efetivamente executado naquele teste. Acrescentado arquivo independente `tests/integration/questoes_multijogo_quarta_revisao.test.js` com dois casos, sem editar testes existentes: mesmo store e stores distintos, pedido pendente, troca de formato e edição só de gabarito retornam409, preservam marcador e não disparam IA adicional; a resposta antiga é descartada por edição. Ambos aprovados.

## Evidência independente

- Dirigidos Multijogo:12 arquivos aprovados/2 condicionais ignorados;53 testes aprovados/2 ignorados.
- Regressões HTTP/BYOK/cliente/progressivo:6 arquivos,41 testes aprovados.
- Nova cobertura em voo:1 arquivo,2 testes aprovados. Total dirigido executado96 aprovados, zero falhas.
- Emulador com prazo padrão: R3 fencing/replay passou; teste monolítico dos nove jogos falhou por timeout5000ms. EXIT1 preservado.
- Diagnóstico CLI `--testTimeout=30000`, sem editar teste:2 arquivos/2 testes aprovados, duração total13,92s. Confirma R3 e ciclo real dos nove jogos. Não declarar comando padrão aprovado.
- BuildEXIT0; lintEXIT0,0 erros/27 avisos. Diffcheck limpo. Baselines9/9 e5/5 preservados.
- Suíte global imediatamente anterior, após as quatro fixtures autorizadas:680 arquivos aprovados/12 ignorados,3204 testes aprovados/22 ignorados,zero falhas. A fonte R3 já estava nessa árvore; os dois novos testes desta revisão foram executados separadamente. Não apresentar soma como nova execução global.

Logs e hashes: `docs/evidencias/2026-12-03-multijogo-quarta-revisao/`. Suíte global: `docs/evidencias/2026-12-03-multijogo-fixtures-autorizadas/suite-completa.log`.

## Decisão e pendências

Correções funcionais R3 aceitas nos cenários auditados. Fechamento da validação padrão condicionado à autorização específica para aumentar somente o prazo do teste real dos nove jogos para30s, preservando todas as verificações; ele executa os nove ciclos sequencialmente e ultrapassa5s. Alternativa futura: separar os ciclos por modalidade.

As quatro fixtures antigas já foram autorizadas, adaptadas e enviadas no commit1f149d6; a pendência citada na conclusão do Antigravity está superada.

Homologação autenticada, chamada real de IA com chave do professor e eventual retroativo exigem etapa própria. Preservados snapshots, dados reais e notas/Diário. Nenhum commit/push/deploy do módulo nesta revisão: há falha conhecida no comando padrão do emulador e as implementações dos lotes continuam locais/compartilhadas. O novo teste depende dessa implementação ainda não registrada; não publicar teste órfão.

## Prazo autorizado e validado — 03/12/2026

Autorização expressa aplicada: alterado somente o argumento de prazo do único teste em `questoes_multijogo_emulador_real.test.js` para `30_000`. Comparação integral confirmou todos os demais bytes preservados, incluindo todas as asserções. Nenhuma configuração global ou fonte produtiva alterada.

Comando normal, sem `--testTimeout`, no Firestore Emulator local: três arquivos e quatro testes aprovados, zero falhas, EXIT0, duração11,22s (nove jogos, R3 emulador e dois casos de divergência em voo). Evidências `prazo-autorizado.log` e `prazo-autorizado.json`. A pendência de prazo da revisão está encerrada. Build/lint e suíte global não repetidos: alteração exclusiva no prazo de um teste condicionado ao emulador, validado diretamente no ambiente real local.

R3 tecnicamente validada no escopo revisado. Homologação autenticada/IA real/retroativo permanecem separados. Sem deploy. O teste e seu serviço ainda integram o lote local não registrado; não registrar apenas o teste dependente nem incluir outros lotes para cumprir publicação automática. Commit/push do pacote funcional devem preservar essa unidade e o trabalho alheio.
