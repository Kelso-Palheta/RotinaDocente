# Antigravity — correções da revisão do Lote A

Projeto: `/Users/kelsopalheta/Developer/RotinaDocente`. Continuar a entrega local atual; não reiniciar nem implementar o Lote B nesta correção. Ler AGENTS.md, specs obrigatórias, `specs/JOGOS_SELECAO_PROGRESSIVA_SPEC.md` e `docs/analises/2026-12-02-lote-a-progressivo-revisao.md`.

Corrigir os três achados com TDD e testes novos, sem alterar testes existentes:

1. **R1, servidor:** sessão schema1 concluída com erros + `repetirSessaoId` + `usarTodas:true` grava snapshot vazio por `.slice(0,null)` e quebra retomada. Selecionar todos os erros elegíveis ou rejeitar combinação explicitamente antes de escrever. Garantir snapshot não vazio, autorização, idempotência, retomada e ausência de gabaritos futuros. Cobrir HTTP→serviço e persistência, sem montar snapshot artificial como única prova. Preservar contratos antigos e reforços schema2/3.
2. **R2, cotas:** cálculo reinicia pesos sobre o saldo em vez de distribuir restos da alocação original. Banco abundante100/100/100:5 retorna4/1/0 e4 retorna3/1/0. Definir arredondamento determinístico proporcional (maiores restos:5→2/2/1,4→2/1/1); redistribuir cotas sem capacidade, não enviesar fáceis a cada iteração. Testar1..12, banco assimétrico, níveis ausentes, soma exata,6→3/2/1, sorteio sem reposição e usarTodas preservando composição real. Atualizar contrato de arredondamento nas specs antes de implementar.
3. **R3, UI:** acervo65 com progressivo6 e usarTodas desligado mostra0 fases, embora botão esteja habilitado. Planejar pela quantidade efetiva, não pelo total do acervo. Testar UI→HTTP→snapshot:65 disponíveis,6 escolhidas, prévia2 fases, snapshot6; usarTodas acima do limite continua rejeitado claramente e sem criar sessão.

Evidências reproduzíveis existentes em `docs/evidencias/2026-12-02-lote-a-progressivo-revisao/`; não modificar reproduções para esconder sintomas. A reprodução `preview-acervo.test.jsx` afirma o comportamento defeituoso; novos testes de aceite devem afirmar o comportamento correto.

Manter formatos compatíveis, origem/série/matrícula, revogação, idempotência, histórico, cancelamento e notas íntegros. Não afrouxar auth, não usar dados reais, não chamar IA, não instalar dependências, não alterar regras/banco, não fazer commit/push/deploy. Se precisar alterar teste antigo, parar apenas essa alteração e apresentar arquivo/assertion exatos para autorização específica; correções independentes podem continuar.

Registrar teto60 como limite operacional enquanto não houver medição que o vincule ao orçamento900000 bytes. Não alegar derivação automática entre quantidade e bytes. Medir casos representativos por formato; não ampliar tetos sem validar tamanho e execução.

Validar novos testes e dirigidos, suíte completa, build, lint dos arquivos envolvidos, diffcheck. Manter1/25/26/60 questões na Plataforma concluindo sem perda/duplicação, última fase parcial e pontuação íntegra. Se precisar do emulador, reutilizar Java portátil existente em `/tmp/rotina-seguranca-v3/emulador/jdk-21.0.13.1+2-jre/Contents/Home`, somente projeto demo/local. Não declarar testes ignorados como aprovados.

Atualizar specs, TASKS, relatório de conclusão e evidências com comandos/contagens. Lote B e homologação autenticada390px/rede lenta continuam pendentes separadamente. Entregar localmente para segunda revisão independente aqui.
