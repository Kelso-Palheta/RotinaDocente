# Quarta revisão independente — gravações diferidas de consumo

Data: 01/12/2026. Escopo delimitado R3-C1. Sem alterações em fontes/testes anteriores, sem dados reais, commit/push/deploy.

## Parecer
Aprovado tecnicamente no escopo revisado, sem novo achado bloqueante reproduzido. O P2 de perda de responsável no buffer está corrigido. Esta aprovação dirigida não substitui emulador ou homologação autenticada pendentes no relatório do executor.

## Correção verificada
`EstadoLeituraService.js` captura a identidade congelada em cada entrada set/create/delete e a reaplica no flush nativo. Sobrescrita da mesma entrada substitui também seu contexto. Metadados ficam no envelope interno, não em dados acadêmicos. Processamento derivado de cada sala usa somente responsável das operações autorizadas já presentes, preservando a atribuição neutra quando ausente. Adaptação não modifica ordem/semântica de autorização, notas, respostas ou SDK.

## Evidência independente reexecutada
- `consumo-ao-vivo-handler.jsonl`: handlers reais de entrada200 com5 gravações e resposta200 com6 gravações; todas atribuídas ao ator opaco e `prof_A`. Pré-autorização permanece neutra.
- `consumo-buffer-handler.jsonl`: entrada remota200 com1 gravação e resposta200 com2 gravações, todas `prof_A`. Agregação enviada mostra3 gravações de aluno em `prof_A`; nenhuma gravação órfã do aluno.
- `consumo-script-v2-reexecutado.jsonl`: catálogo de dois professores, callback tardio e período/DST continuam corretos.
- `reproduzir-buffer-operacoes.mjs` + `consumo-buffer-operacoes.jsonl`: fixture instrumentada reutilizada do novo teste do executor, verificações independentes com Node assert. Overwrite A→B na mesma entrada emite somente B; create final emite A; delete final emite B; operação neutra permanece sistema/nula. Dados finais corretos e sem metadados de observabilidade. Nenhuma rede real.

## Testes e integridade
- `npm test -- consumo_admin ConsumoAdmin consumo_usuario ConsumoPorUsuario consumo_r2_c1_c2 consumo_r3_c1_gravacoes_diferidas EditarSalaEConsumoAjustes --maxWorkers=2`:51 testes/17 arquivos aprovados,0 falhas (`consumo-testes-dirigidos.log`).
- Novo teste oficial R3 executado4/4: handlers ao vivo/remoto, avanço, replay sem gravações extras, requisições concorrentes com atores/professores distintos, buffer multi-sala, overwrite/create/delete, retry com emissão somente do commit vencedor, falha de commit sem emissão e operação sem professor mantida neutra.
- `consumo-hashes-v4.json`: comparados todos os arquivos do manifesto da terceira revisão; somente `frontend/src/aplicacao/aula-gamificada/EstadoLeituraService.js` mudou. Testes anteriores e demais arquivos monitorados preservados. Novo teste R3 é adição, não alteração de teste antigo.

## Limites
Estas provas usam handlers/serviços/adaptadores reais com persistência transacional simulada instrumentada. Não constituem aprovação de emulador Firestore, identidade em navegador real, viewport390px/rede lenta, faturamento por UID ou cobertura dos módulos fora do inventário declarado. Sem novas exigências fora do repasse.
