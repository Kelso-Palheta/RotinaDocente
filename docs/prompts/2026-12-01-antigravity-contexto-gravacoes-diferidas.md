# Antigravity — preservar responsável nas gravações diferidas

Projeto `/Users/kelsopalheta/Developer/RotinaDocente`. Ler AGENTS.md, specs obrigatórias e `docs/analises/2026-12-01-terceira-revisao-jogos-consumo.md`. R2-J3 e R2-C2 foram corrigidos. Resta somente o P2 R3-C1 reproduzido abaixo, além das homologações já registradas.

## Defeito
`EstadoLeituraService.transaction` registra `tx.set/create/delete` no buffer apenas com tipo/dados. O flush nativo ocorre fora do subescopo do professor autorizado. `firestoreAdmin.js` captura contexto no adaptador nativo, tarde demais para recuperar o responsável.

Provas preservadas em `docs/evidencias/2026-12-01-terceira-revisao-jogos-consumo/`:
- `reproduzir-escritas-contexto.mjs`, usando `node-loader-consumo.mjs`: resposta ao vivo confirma seis gravações com `responsavelUid:null`.
- `consumo-buffer-handler.jsonl`: entrada remota confirma uma gravação sem responsável; resposta remota confirma duas.

O aluno mantém seu ator opaco e as operações funcionam; o contador filtrado pelo professor fica incompleto. Não resolver com professor inferido de path/corpo nem identidade global mutável.

## Correção e aceite
- Capturar identidade validada por operação no buffer intermediário e propagá-la corretamente até a emissão após commit, incluindo gravações de domínio e projeções. Manter metadado fora dos documentos acadêmicos. Considerar overwrite de uma entrada do buffer, create/delete, retries e transações de várias salas.
- Não executar escritas nativas antecipadas nem reintroduzir R2-J3. Sem mudança de notas, payloads acadêmicos, autorização, checksum, idempotência ou orçamento de leituras.
- Criar novos testes de handler real → serviço/buffer → adaptador Admin → telemetria para entrar, responder e avançar, ao vivo e remoto. Conferir cada gravação confirmada com ator/responsável corretos; aluno com dois professores, duas requisições concorrentes, callback tardio e operação pré-autorização explicitamente neutra. Não usar apenas `some(evento.professor)` como aceite.
- Repetição idempotente não gera gravações extras; retry conta escritas somente do commit vencedor; falha de commit não emite sucesso. Nunca enviar loginKey, caminhos, textos ou credenciais na telemetria.
- Reexecutar as provas preservadas sem alterar assertions/scripts para esconder falha e manter J1/J2/J3/J4/J5/C2/C3 verdes.

## Entrega
Testes existentes intocados. Sem dependências, IAM, billing, migrações, dados reais, commit, push ou deploy. Registrar Red/Green, regressões dirigidas, suíte completa, lint/build e hashes. SDK/rules quando emulador disponível; informar testes ignorados. Homologação autenticada390px/rede lenta continua pendente antes da publicação. Atualizar documentos e devolver para revisão independente, sem autoaprovar.
