# Auditoria do percurso — Planejamento anual

Data: 28/12/2026. Código examinado: `412255d` (implementação funcional herdada de `31c06cf`). Escopo autorizado: criar/importar, editar, salvar e reabrir o anual. Não avançar para as demais ferramentas nem implementar correções nesta tarefa.

## Resultado

**Criação manual, edição, salvamento e reabertura funcionaram no site autenticado, com dados sintéticos.** O anual foi salvo, a página recarregada e os quatro períodos reapareceram íntegros. Uma edição posterior também foi salva e recuperada. Há defeitos de fidelidade em DOCX e lacunas de recuperação/proteção que devem ser tratadas antes de ampliar o percurso.

Importação possui revisão do texto, prévia dos quatro bimestres e salvamento separado, comprovados pelos testes existentes com geração simulada. **Não está homologada ponta a ponta com IA real nesta auditoria.** O upload pelo navegador foi bloqueado pela permissão de arquivos da extensão, antes de entregar o arquivo ao site; isso é limite do ambiente de auditoria, não defeito comprovado da aplicação.

## 1. O que foi exercitado

| Etapa | Evidência | Resultado e limite |
|---|---|---|
| Acesso ao Planejamento | Navegador autenticado em `https://rotinadocente.com.br/planejamento` | Carregou a entrada e a biblioteca privada |
| Criar anual regular | Botão “Criar planejamento anual” | Abriu anual com quatro bimestres, campos de contexto e currículo por período |
| Preencher | Conteúdo sintético, acentos, travessões, quatro conteúdos e quatro objetivos | Campos editáveis; nenhuma turma selecionada |
| Navegar com rascunho | Clique em “Meus planejamentos” antes de salvar | Bloqueou a troca e pediu salvar/descartar |
| Salvar | Botão “Salvar planejamento” | Exibiu “Planejamento salvo na nuvem” e liberou impressão |
| Reabrir após recarga | Recarregar página → Meus planejamentos → Abrir | Título, contexto, objetivo e quatro conteúdos/objetivos mantidos |
| Editar anual salvo | Objetivo geral e recurso do primeiro período | Salvou; reabertura posterior preservou a revisão e os demais períodos |
| Reaplicar estrutura | Somente no anual sintético, sem salvar o resultado | Limpou currículo dos períodos imediatamente; descarte restaurou o snapshot salvo |
| Importar por texto | Texto sintético colado na interface | Botão de IA bloqueado até conferir o texto; liberou após confirmação; não foi acionada geração real |
| Importar arquivos no site | Seletor de TXT sintético | Bloqueio da extensão em `setFiles`; TXT/PDF/DOCX não foram homologados pelo upload real |
| Leitura local TXT/DOCX | Arquivos reais gerados localmente, usando o extrator de produção | TXT preservado; DOCX apresentou as falhas descritas abaixo |
| Revisão/normalização/segurança | Testes existentes de UI, domínio, serviço, HTTP e extração | 170 testes aprovados, com dependências externas simuladas conforme cada teste |

Registro criado na conta durante o teste: **`AUDITORIA ANUAL — 28-12-2026 — teste de percurso`**, disciplina **`Auditoria pedagógica — teste`**, série **`Série de teste`**, ano 2026. Um único plano sintético, sem vínculo com turmas, questões, respostas ou notas. Ficou salvo e identificado para conferência; não foi excluído nem usado como currículo real. Nenhum plano preexistente foi alterado.

## 2. Achados comprovados e prioridades

### AN-01 — Alta: DOCX altera caracteres e pode unir conteúdos

Local: `frontend/src/utils/atividades/documentExtractor.js:78–101`.

Reprodução usando DOCX gerado com a biblioteca `docx`, sem mock do extrator:

| Texto no documento | Texto extraído |
|---|---|
| `Arte & Cultura <comparação> — revisão de cores e formas.` | `Arte &amp; Cultura &lt;comparação&gt; — revisão de cores e formas.` |
| `Primeiro conteúdo` + quebra de linha + `Segundo conteúdo` dentro de um parágrafo | `Primeiro conteúdoSegundo conteúdo` |

A extração coleta os textos XML sem decodificar entidades. As substituições de quebras/tabulações ficam fora das capturas `<w:t>` e acabam descartadas ao juntar os trechos. O mesmo texto em TXT foi preservado corretamente. Não afirmar que todo DOCX falha: são casos válidos e reproduzíveis de perda de fidelidade.

Impacto: o professor pode revisar texto deformado e a organização por IA receber outra representação do currículo. O extrator é compartilhado: qualquer correção futura precisa preservar os demais consumidores, sem alterar testes existentes.

Aceite sugerido: entidades XML viram caracteres literais; quebras e separadores são preservados sem unir palavras; documento continua sendo texto não executável; testes novos com arquivos reais, estilos/runs, parágrafos, tabelas e caracteres especiais, além da regressão dos consumidores.

### AN-02 — Média: falha de abertura deixa formulário vazio e sem repetição direta

Local: `frontend/src/components/aula-gamificada/PlanejarAula.jsx:50–55`.

Simular erro em `obterPlano` ao abrir anual da biblioteca. O editor mostra a mensagem de erro, mas libera o formulário inicial vazio e o botão “Salvar planejamento”; não oferece “Tentar novamente” para essa abertura. Os campos obrigatórios ainda impedem salvar um formulário vazio; **não foi comprovada sobrescrita do plano original**.

Impacto: o professor pode interpretar a tela vazia como perda do plano e tentar reconstruí-lo. O botão global de repetição no carregamento da biblioteca não cobre essa falha do editor.

Aceite sugerido: distinguir “falha ao abrir” de “novo plano”; oferecer repetição e retorno à lista, sem edição/salvamento como se a leitura tivesse funcionado. Preservar qualquer rascunho anterior de forma explícita.

### AN-03 — Média: estrutura sugerida substitui currículo sem confirmação ou prévia

Local: `PlanejarAula.jsx:116`.

No site e na reprodução automatizada, clicar “Aplicar estrutura sugerida para o período” substitui todas as etapas por períodos vazios, incluindo conteúdos/objetivos/recursos existentes. Há texto informando que as etapas serão substituídas, mas não há prévia ou confirmação. O resultado só vai à nuvem se o professor salvar. No teste com plano já salvo, “Descartar alterações locais” restaurou corretamente os campos.

Classificação: risco de usabilidade/proteção, não perda automática de dados na nuvem. Em um rascunho novo ainda não salvo, o descarte volta à base inicial, não a uma versão imediatamente anterior à aplicação da estrutura.

Aceite sugerido: confirmar substituição quando houver conteúdo autoral, mostrar o que será removido e permitir restaurar a estrutura anterior no rascunho. Não substituir o currículo ao apenas sugerir etapas.

### AN-04 — Baixa: mudanças apenas no ano/tipo da importação não marcam edição

Local: `frontend/src/components/planejamento/ImportarPlanoAnual.jsx:68–90`.

O cálculo e as dependências de `onEstadoEdicao` não incluem `anoLetivo` e `tipo`. Alterar somente esses dois campos mantém a sinalização de edição como falsa. Disciplina/texto/arquivo preenchidos já ativam a proteção; o achado não significa que todo currículo importado seja descartado sem aviso.

Aceite sugerido: comparar todos os campos relevantes com a base inicial; navegação/descarte coerentes, sem alerta quando a configuração não mudou.

### AN-05 — Baixa: aviso de saída permanece após salvar

Local: `frontend/src/components/planejamento/ModuloPlanejamento.jsx:29` e callback `onPlanoSalvo` da renderização do editor.

Na navegação real: tentar sair com alterações exibe “Salve ou descarte…”. Salvar depois exibe “Planejamento salvo na nuvem”, mas o aviso anterior do módulo permanece até outra troca de área. Não bloqueou o salvamento; deixa mensagens contraditórias na tela.

Aceite sugerido: limpar aviso que já foi resolvido pelo salvamento/descarte, sem esconder novos erros.

## 3. Limitações funcionais confirmadas — não confundir com defeitos

- A importação organiza **quatro bimestres**, não trimestres ou outro calendário. Esse é o contrato atual.
- O domínio valida que os conteúdos aparecem literalmente no material e não se repetem além das ocorrências. Isso **não comprova que ficaram no bimestre correto**. Uma resposta simulada que inverte conteúdos entre os quatro períodos passou na normalização. A instrução de respeitar os períodos está no prompt e a revisão docente é necessária. Não houve prova de que a IA real tenha feito essa troca.
- O resultado não garante cobertura integral do material; os avisos já orientam conferir distribuição/cobertura. BNCC, calendário e carga horária não são inventados automaticamente.
- Os currículos dos períodos podem ficar incompletos em um rascunho salvo, conforme o fluxo atual. Não há distinção editorial forte entre anual em elaboração e anual conferido/pronto para derivação. A proteção do recorte anual exige conteúdo selecionável, mas não certifica qualidade pedagógica.
- Falhas de salvamento e versões conflitantes têm tratamento no código/testes. Esta execução não provocou queda real de conexão durante uma gravação produtiva nem editou a mesma fonte em outra conta/aba.
- Existe aviso de saída para edição pendente; não há rascunho persistente ou restauração de versões pela interface que assegure recuperação após queda do navegador. Não foi simulado fechamento forçado.
- “Meus planejamentos” filtra tipo/abrangência/duração. Não oferece busca por texto/ano/disciplina/série nessa tela, embora a seleção de anual nos derivados tenha sua própria busca. Isso pode dificultar localizar anuais antigos.
- A impressão foi identificada e ficou habilitada após salvar; PDF impresso e sua paginação não foram homologados nesta tarefa, cujo recorte pedido foi criação/importação/edição/salvamento/reabertura.

## 4. Validação e reproduções

### Testes existentes, intactos

Execuções em `frontend/`:

```text
npm test -- --maxWorkers=2 ../tests/unit/components/planejamento ../tests/unit/dominio/planejamento_anual_integrado.test.js ../tests/integration/planejamento_anual_vinculo.test.js ../tests/integration/planejamento_aula_game.test.js ../tests/integration/importacao_anual_http.test.js ../tests/unit/importacao_anual_ia.test.js
```

25 arquivos, **110 testes aprovados**. Observação: o último filtro do comando inicial não é o caminho real do teste de importação de domínio; esse teste foi executado no complemento abaixo.

```text
npm test -- --maxWorkers=2 ../tests/unit/dominio/importacao_anual_ia.test.js ../tests/integration/planejamento_abrangencia_duracao.test.js ../tests/integration/planejamento_revisao_abrangencia.test.js ../tests/integration/modulo_planejamento_regular.test.js
```

4 arquivos, **38 testes aprovados**.

```text
npm test -- --maxWorkers=2 ../tests/integration/documento_extracao.test.js ../tests/integration/ia_arquivos_preparacao_b2_2.test.js ../tests/integration/documento_finalidade.test.js ../tests/unit/pdf_extracao_ciclo_vida.test.js
```

4 arquivos, **22 testes aprovados**. Total: **33 arquivos / 170 testes existentes**, sem falhas. Isso não elimina os achados novos.

### Provas adicionais

`evidencias/probes.test.jsx`: quatro verificações do comportamento atual (AN-02/03/04 e inversão de bimestres). São provas de observação, **não critérios de aceite que legitimem os problemas**. Ficaram fora de `tests/` e da suíte normal. Execução com configuração temporária: 4/4 passaram, demonstrando as lacunas.

Para repetir essas provas, copie `probes.test.jsx` para `/private/tmp/auditoria-anual-2026-12-28/` e `vitest-config-reproducao.cjs.txt` para `vitest.config.cjs` nessa mesma pasta. Execute em `frontend/`: `npm test -- --config /private/tmp/auditoria-anual-2026-12-28/vitest.config.cjs`. A configuração aponta para o checkout local examinado. A leitura real pode ser repetida com `node docs/analises/2026-12-28-planejamento-anual/evidencias/conferir-leitura.mjs` a partir da raiz.

`evidencias/conferir-leitura.mjs`: geração de DOCX sintético e leitura pelo extrator real, mais TXT de controle. `evidencias/leitura.jsonl` contém os resultados; dois casos DOCX não preservam o esperado. O ambiente emitiu aviso de WebSocket/HMR ao iniciar Vite para importar os módulos, mas o script terminou com exit 0 e a leitura foi concluída. Isso não foi tratado como falha do extrator.

Saídas originais dos testes em `evidencias/`. Nenhum teste existente ou código de produção alterado. Não foi rodada suíte completa/build porque a tarefa foi de auditoria, sem correção implementada. Não foram consultados conteúdo/chave do cofre, provocados erros do provedor ou feitas chamadas reais de geração/OCR.

## 5. Próxima entrega recomendada

Permanecer no Planejamento anual. Primeiro corrigir fidelidade do DOCX e estados de falha ao abrir, acrescentando testes de reprodução antes da implementação. No mesmo recorte, proteger reaplicação da estrutura e alinhar sinalização de rascunho/avisos. Depois homologar arquivo → leitura → organização por IA → prévia → editor → salvar → recarregar/reabrir, com arquivo sintético e provedor autorizado.

Quando esse caminho estiver confirmado, revisar qualidade/estado de prontidão e localização dos anuais. Só então seguir para o plano de aula derivado. A expansão do quadro e os demais motores permanecem fora desta auditoria.
