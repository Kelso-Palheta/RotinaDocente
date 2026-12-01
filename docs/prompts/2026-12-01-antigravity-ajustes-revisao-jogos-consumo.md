# Antigravity — ajustes da revisão de jogos/filtros e consumo

Projeto `/Users/kelsopalheta/Developer/RotinaDocente`. Entregas anteriores ainda **não aprovadas**. Ler AGENTS.md, specs obrigatórias, os dois prompts originais e `docs/analises/2026-12-01-revisao-jogos-filtros-consumo.md` integralmente. Usar árvore local atual como baseline; preservar Lote B e correções já validadas. Sem executor concorrente nos mesmos arquivos.

## Prioridade: cinco correções de jogos
1. **J1:** nova versão deve nascer sem `avaliacao.colunaPorTurma` herdada. Preservar associação/resultados/notas da origem; nova associação somente pelo fluxo deliberado. Testar prévia e sincronização real da nova aplicação, incluindo nota anterior existente, sem sobrescrever histórico. Não remover proteção409.
2. **J2:** editor precisa permitir avaliação completa: bimestre, ano letivo, valor máximo e demais requisitos do contrato. Converter revisão→avaliativa por UI deve materializar atividade por turma corretamente. Não resolver com campos falsos apenas na fixture, defaults acadêmicos arbitrários ou backend sem validação. Testar componente/DTO/HTTP/serviço juntos.
3. **J3:** garantir consistência atômica ao alternar ao vivo→remota→ao vivo antes da participação. Atualizar/reconstruir/invalidar projeções de forma explícita e segura; não desativar checksum, versionamento, snapshot readOnly ou autorização. Testar fluxo e GET após cada transição, com rollback em falha e sem publicação parcial.
4. **J4:** no retorno de foco do Revisar sozinho, preservar `anoEscolar` e `busca` e revalidar escolhas contra catálogo autorizado usando todos os filtros. Não deixar campos uncontrolled, aparência antiga com conjunto novo ou origem de outra série. Se conteúdo for retirado, invalidar escolha explicitamente sem trocar sua identidade.
5. **J5:** permitir remover questão já selecionada mesmo se ficou incompatível/não revisada; bloquear somente sua nova inclusão. Continuar validando servidor e seleção final. Testar troca Quiz→Memória com substituição completa das questões.

Reproduções: `docs/evidencias/2026-12-01-revisao-consumo-filtros/reproduzir-edicao-v2.mjs` e os dois testes JSX com config Vitest isolada na mesma pasta. Comandos no relatório. Não alterar scripts/assertions para esconder falhas; depois da correção as duas reproduções de UI devem passar. Criar testes novos oficiais de regressão.

## Consumo: três correções e completar aceite
6. **C1:** aluno real só possui tipo/loginKey na autenticação. Resolver professor responsável a partir do vínculo/sala autorizado, preservando contexto por requisição concorrente e ator opaco. Não confiar no corpo, caminho não autorizado ou perfil inventado. Testar ator real do autenticador, aluno com dois professores e callback tardio; filtro por UID do professor deve incluir apenas operações legitimamente atribuídas.
7. **C2:** datas reais; intervalo efetivo limitado inclusive com só um extremo; início/fim no dia Pacífico com DST. Rejeitar datas impossíveis, períodos invertidos e excesso antes da chamada externa. Testar limites inclusivos, data inicial isolada de 2020 e dia de transição DST; totais Monitoring permanecem separados.
8. **C3:** descarte por capacidade também precisa gerar aviso de cobertura incompleta. Testar 501 identidades, 500 enviadas, 1 descartada, sem falha de envio, no painel real. Não transformar perda em zero ou saúde local em garantia global.

Completar filtros de período e todos os módulos válidos na UI; manter estimativa filtrada distinguível dos totais/tabela globais. Ao trocar conta, apagar imediatamente capacidade visual antiga do Dashboard, abortar respostas em voo e manter API exclusiva do proprietário. Não expor allowlist nem consultar perfis para enriquecer tabela.

Entregar inventário nominal de módulos/IA com contexto real e pontos não atribuídos, testes por caminho e limite de cobertura. Não afirmar acompanhamento completo com apenas dois handlers instrumentados. Atualizar especificações/API/regras/testes/tarefas com estado efetivo e política de dados mínima; retenção/IAM/billing não serão alterados neste lote.

## Verificação e restrições
Nenhuma alteração de teste existente autorizada. Novos testes Red/Green, preservando todas as validações de notas/matrícula/sessão/cota. Sem dependências, migrações, dados reais, billing, IAM, commit, push ou deploy.

Executar: reproduções independentes; dirigidos de Diário/jogos/revisão autônoma/consumo; emulador SDK/rules; suíte completa; lint e build. Demonstrar interface390px e comportamento com rede lenta em ambiente de teste, sem alegar que jsdom prova homologação real. Guardar hashes, logs e relatório de conclusão com arquivos/cobertura/limitações. Devolver para nova revisão independente; não autoaprovar.
