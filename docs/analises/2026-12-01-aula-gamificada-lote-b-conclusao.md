# Lote B — estado materializado de jogos ao vivo

01/12/2026. Implementação direta autorizada pelo usuário após revisão da entrega incompleta do Antigravity. **Concluída localmente; validação final documentada abaixo. Sem commit/push/deploy, billing, novas dependências, alteração de regras ou migração em produção**, conforme escopo específico do repasse. Este relatório supera o diagnóstico inicial de implementação incompleta, que permanece como histórico.

## Resultado e arquitetura

GET preparado usa snapshot readOnly real no adaptador próprio do SDK e não lista participantes/respostas. Docente lê somente sala e projeção; aluno lê autorização atual, projeção comum e recibo próprio, sem servir dados docentes ou respostas de colegas. Relógio, prazo e abertura são recalculados em cada consulta.

`EstadoLeituraService` centraliza projeções atômicas no mesmo commit das mutações canônicas. Leituras/cache/buffer vivem somente durante a transação. Respostas/entradas preparadas atualizam resumos por delta; comandos reaproveitam suas listas canônicas. Agregado mantém participantes resumidos, respostas resumidas da rodada corrente e totais por equipe, sem textos abertos/recibos históricos. `versaoLeitura` própria preserva `revision` de comandos. Replays sem escrita não incrementam versão nem pontuação.

Reparo administrativo deliberado exige dono, confirmação, versão esperada e requestId; reconstrói fontes canônicas na mesma transação, com diagnóstico somente por código fixo. Bootstrap de sala legada é autorizado e transacional, converge sob concorrência e preserva controle/tempo/pontos/recibos. Projeção corrompida retorna503 e não dispara reconstrução repetida. Checksum canônico detecta corrupção acidental; **não é assinatura criptográfica nem substitui autorização**. Documento tem orçamento conservador de850KiB em JSON UTF-8, sujeito ainda aos limites nativos de documento/transação.

Memória usa cache privado derivado do último recibo no participante, com faces já permitidas, atualizado no mesmo commit. Isso evita ultrapassar8leituras mesmo no terceiro fallback de matrícula. Não modifica o mapa canônico de recibos nem introduz faces no agregado público. Fluxo remoto individual sem polling é preservado, fora desta materialização comum.

## Evidência funcional e segurança

-154cenários de equivalência com o DTO legado:11modalidades/experiências,7estados de fase/revelação,2modos de participação; comparação aluno e professor em cada cenário. Inclui quiz/equipes/memória/associação/ordenação/heróis/tabuleiro/natação/acerte-perde/plataforma/resgate.
- Regressões de jogos e atividades:370testes aprovados antes dos testes adicionais de orçamento; nenhum conflito funcional remanescente.
- Revisão independente em duas rodadas: corrupção de agregado, DTO público incompleto e memória com fallback9leituras reproduzidos/corrigidos.168testes focados aprovados na segunda revisão, sem novo bloqueio P1/P2 identificado. Reparo administrativo também revisado, 5/5 testes aprovados.
- Emulador local com Admin SDK real:3testes aprovados; snapshot readOnly,30respostas simultâneas/idempotência/versões e9negações de acesso direto às projeções, inclusive para professor dono. Nenhum acesso a dados reais.
-30respostas simultâneas:30confirmadas,119tentativas transacionais,18.488ms totais e p9518.294ms no emulador. **Há contenção significativa**; estes números não medem produção nem asseguram atendimento no último segundo da rodada.
-625arquivos de testes antigos e6fontes protegidas intactos. Única exceção autorizada: contador/categorias/preparação/expectativas de custo de `aula_gamificada_medicao_leituras.test.js`; AST de `montarCenario`,16chamadas de serviço e3assertivas de autenticação/autorização idênticos. Demais testes novos, sem redução de verificações antigas.
- Lint alterados com zero avisos, equivalência AST na formatação, diff whitespace e build final Next 51/51 aprovados (exit 0, `build-entrega.log`). Suíte final: **3.005 aprovados / 14 ignorados**, **611 arquivos aprovados / 6 ignorados**, zero falhas, 176,06 s. Os 3 testes de emulador são ignorados sem host explícito e foram executados separadamente com aprovação integral.

## Custo medido

Contagem de documentos em store instrumentado, não faturamento Google. Autorização e documentos ausentes contabilizados. Cenário frio com histórico completo de5rodadas; consultas quentes constantes:

| Alunos | Frio: leituras/escritas | GET aluno | GET docente | Resposta: leituras/escritas por commit | Comando observado: leituras/escritas |
| --- | ---: | ---: | ---: | ---: | ---: |
|1|14/4|6|2|7/6|11/5|
|15|98/4|6|2|7/6|95/5|
|30|188/4|6|2|7/6|185/5|
|60|368/4|6|2|7/6|365/5|

Memória/grupo têm fanout e cache próprios. Retentativas acrescentam leituras; escritas só contam no commit bem-sucedido. Bytes também registrados no log. Em60alunos, resposta comum observada leu10.042bytes e escreveu19.031bytes (JSON estimado); GET aluno3.771bytes/docente14.642bytes. Crescimento em bytes/computação continua existindo apesar de contagem constante de documentos.

Antes, com30alunos/rodada5:185docs por GETaluno e182por docente; agora6e2. Polling da sala a5s cai de68.784 para2.184leituras/min nesse cenário. Comando/preparação ainda podem ler histórico inteiro de forma deliberada, não no polling ou na resposta comum.

## Orçamento da aplicação

Simulação de uma sala legada inicialmente sem respostas: preparação, entrada de todos os alunos,5rodadas completas respondidas, início/transições/revelações/rankings/encerramento. Somar polling constante durante todo o intervalo é uma projeção conservadora, não execução de relógio15/50min. Sem cota de autenticação adicional, regras/índices/retries internos, criação inicial de questões/arquivos ou outros módulos; não atribuir os valores à fatura real.

| Alunos | Operações: leituras/escritas | Total15min a5s | Total50min a5s | Total50min a15s (apenas cenário) |
| --- | ---: | ---: | ---: | ---: |
|15|2.054/634|18.614|57.254|20.454|
|30|3.989/1.159|36.749|113.189|40.389|
|60|7.859/2.209|73.019|225.059|80.259|

**Não garante aula de50min no Spark com o polling atual de5s.** Frequência adaptativa/mais espaçada ou outro transporte deve ser avaliado antes de prometer essa capacidade. Cenário15s não foi aplicado ao cliente. Para30alunos, a margem projetada a15s ainda depende de retries e uso compartilhado do projeto;60alunos ultrapassam50mil mesmo nesse cenário. Nenhum billing foi ativado.

## Evidências e pendências

Logs locais ignorados pelo Git em `docs/evidencias/2026-12-01-aula-gamificada-lote-b/`: `red-dominio.log`, `green-dominio.log`, `red-integracao.log`, `green-integracao.log`, `red-entrada.log`, `green-entrada.log`, `red-corrupcao-memoria.log`, `green-corrupcao-memoria.log`, `equivalencia-medicao.log`, `medicao-v2.log`, `custo-v2.log`, `orcamento-completo.log`, `regressoes-final.log`, `emulador.log`, `emulador-contencao.log`, `suite.log`, `suite-final.log`, `lint.log`, `build.log`. Matriz de mutações e hashes/AST em arquivos versionáveis dessa pasta.

Pendentes: publicação específica do Lote B; homologação autenticada em turma real, latência/contenção e capacidade compartilhada; frequência/transporte para aulas longas; publicação da rota já implementada de reparo deliberado sob controle do servidor. Storage/imagens adaptadas, IA b4b/B5/progressivo/legado/C mantidos separados. Esta implementação não recupera cota já consumida nem declara produção restabelecida.
