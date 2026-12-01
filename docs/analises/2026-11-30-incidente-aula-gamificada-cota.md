# Incidente — Aula Gamificada e portal indisponíveis

30/11/2026. **Diagnóstico confirmado de cota esgotada no banco; serviço ainda não restabelecido nesta análise.** Usuário relatou professor e todos os alunos sem conexão. Priorização deste incidente sobre revisão IA-03 b4a e modo progressivo, preservando suas pendências. Nenhuma alteração produtiva, reinício de sala, exclusão de dados, cobrança ou deploy.

## Evidências

- Navegador do usuário em produção: catálogo exibe “Não foi possível concluir a operação”; tentar novamente reproduziu falha. Nenhuma sala foi reiniciada.
- Vercel CLI, consulta somente leitura a logs de produção das últimas horas: HTTP 500 em GET catálogo, GET estado de sala e POST entrar. Códigos de sala, identificadores de alunos e credenciais não são reproduzidos neste registro.
- Logs de `/api/aluno/login` e `/api/aluno/boletim`: `Error: 8 RESOURCE_EXHAUSTED: Quota exceeded.`, com `code: 8` e `details: 'Quota exceeded.'`. A falha também atinge outras operações que dependem do banco compartilhado.
- O handler `infraestrutura/aula-gamificada/httpServidor.js` converte erros internos não reconhecidos em 500 genérico, ocultando a distinção entre cota e problema de conexão. Na rota de jogos não há diagnóstico interno suficiente para ligar cada erro 500 individual ao erro do banco; a correlação usa a ocorrência simultânea nos serviços compartilhados.

Não foi verificado no painel Firebase qual métrica/cota específica esgotou, qual plano está ativo ou o saldo diário. Não afirmar que foi necessariamente leitura, escrita, cobrança ou falta de internet local. Não há evidência de perda dos registros já salvos; também não se pode garantir persistência de respostas recusadas durante a indisponibilidade.

## Consumo identificado no código

`components/aula-gamificada/useSalaGamificada.js` consulta estado a cada 2500 ms por cliente enquanto sala não encerrada; já há backoff exponencial em falhas, limitado a 16000 ms. `AulaGamificadaService.estado/projetar` lê sala, conteúdo, lista de participantes e lista completa de respostas, filtrando rodada depois. Isso pode amplificar leituras com alunos e rodadas. É hipótese fundamentada de pressão sobre quota, **não medição do consumo real deste incidente**. Não basta propor “adicionar backoff”: ele já existe.

## Restabelecimento e prevenção

1. Conferir Firebase/Google Cloud Usage/Quotas para identificar limite, período e plano, sem mudar faturamento. Documentação oficial: https://firebase.google.com/docs/firestore/quotas . Quotas gratuitas diárias são reiniciadas por volta de meia-noite no horário do Pacífico; aumentar além da franquia gratuita pode exigir faturamento. Não ativar cobrança automaticamente.
2. Se for franquia diária gratuita, reduzir acessos desnecessários e aguardar reinício ou avaliar com o usuário faturamento/limite adicional. Se for outra quota, tratar a causa específica do painel. Alterar mensagem de erro não recupera capacidade esgotada.
3. Preparar correção de consumo em lote próprio: medir leituras por consulta/tamanho de turma, evitar reler listas completas por aluno/ciclo, agregar estado de forma autorizada e preservar atualização de respostas/ranking. Não usar cache global sem isolamento de sala/papel/participante ou revelar gabarito. Não substituir persistência por memória efêmera.
4. Reconhecer cota no servidor com mensagem pública controlada e diagnóstico interno mínimo sem dados sensíveis; cliente diferencia indisponibilidade de logout, mantém rascunho e não confirma resposta não persistida. Preservar idempotência dos reenvios e nunca avançar/reiniciar rodada para ocultar erro.
5. Validar retorno em catálogo, docente, estado e resposta do aluno com sala de teste autorizada após restabelecimento. Não usar resposta/nota de aluno real para ensaio.

Pendentes: inspeção do painel de uso, decisão sobre capacidade, otimização com spec/TDD e validação de produção. Revisão IA-03 b4a e jogo progressivo permanecem separados.

## Painel enviado pelo usuário — confirmação adicional (30/11)

Print do Firebase do projeto `dashboard-gestao-notas`, banco `(default)`, período de cota nov. 30–dez. 1 (UTC−8): plano **Spark**, **49 mil leituras** exibidas, linha de franquia em **50 mil**, **313 gravações** e aviso de proximidade do limite gratuito. O gráfico mostra aumento concentrado das leituras. Segundo print: pico de uma conexão/listeners e poucas avaliações de regras; esses gráficos não demonstram ausência de consultas Admin/HTTP feitas pelo backend, nem permitem contar alunos a partir deles.

As leituras são o principal indício do limite diário envolvido. O valor exibido é agregado/arredondado e não comprova sozinho ultrapassagem exata de 50000; a ocorrência de `RESOURCE_EXHAUSTED: Quota exceeded` está confirmada independentemente nos logs de produção. Não afirmar que 49000 seja o limite ou que a cota de gravações esteja esgotada. Não há confirmação de restabelecimento após estes prints.

Priorizar redução das leituras amplificadas das salas antes de novas funcionalidades. Plano gratuito pode retomar após renovação diária, mas o padrão atual pode consumir a franquia novamente. Faturamento só mediante decisão explícita do usuário e avaliação de consumo; nenhuma cobrança ativada. Preservar estado/respostas existentes e não reiniciar salas como suposta solução.

## Contenção validada localmente (30/11)

Lote A aprovado na terceira revisão independente: polling 5 s/aba oculta, identificação de quota e cooldown com ordem de eventos preservada. Suíte própria 2743 aprovados, 11 ignorados, zero falhas; build/lint/hashes aprovados. Relatório `2026-11-30-incidente-cota-jogos-terceira-revisao.md`. Sem publicação, faturamento ou confirmação de retomada real. Lote B estrutural e decisão/validação de capacidade continuam pendentes; a cota consumida não foi recuperada por esta validação.
