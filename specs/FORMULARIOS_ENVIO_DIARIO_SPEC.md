# Envio opcional de notas de formulários ao Diário

04/12/2026 · Especificação proposta · Implementação pendente.

Autorização desta tarefa: analisar e especificar. Não implementar, migrar, publicar funcionalidade nem lançar notas reais nesta etapa. O comportamento atual dos formulários permanece sem escrita no Diário. Futuro envio será exclusivamente manual, por prévia e confirmação explícita; ativar cálculo, receber resposta ou alterar máximo nunca dispara lançamento.

## 1. Diagnóstico do código atual

| Recurso | Contrato observado | Referência |
|---|---|---|
| Atividade existente | Coluna `{id,nome,max}` do bimestre; nota em `notas[alunoId][atividadeId]` | `hooks/diario/useNotas.js` |
| Nova atividade | Cria uma coluna no Diário; máximo entre 0,01 e 100, validado pelo domínio atual | `useNotas.addAtividade` |
| Simulado | Campo único `notas[alunoId].simulado` por bimestre | `useNotas.setNota` |
| Escala do simulado | `simuladoMaxLanca` é a escala de entrada; `simuladoMaxFinal` é a contribuição máxima ao total | `utils/diario/calculos.js`, `dominio/diario/criterios.js` |
| Atividades | Soma das notas individuais, limitada por `atividadesMaxFinal`; não há média ou redistribuição proporcional entre atividades | `calcTotal`, `components/diario/TabelaNotas.jsx` |
| Persistência | Documento canônico `professores/{uid}/turmas/data`, revisão e comparação de conteúdo em transação; fila local preserva rascunhos em conflito | `DiarioRepository`, `FilaPersistenciaDiario` |
| Sincronização com prévia | Jogos avaliativos já têm prévia, revisão do Diário, conflito e confirmação de substituição; atualmente exigem escala igual na coluna | `AulaGamificadaService.sincronizarDiario` |
| Portal | Lançar/salvar e publicar notas são ações distintas; boletim depende da publicação explícita | RN-68, `PublicarNotasModal` |

Correção de leitura da documentação: a descrição inicial da RN-01 menciona proporcionalização de atividades, mas o código e a explicação atual da interface usam soma limitada ao teto. Esta proposta preserva o comportamento executável atual. A ideia de redistribuir pesos entre todas as atividades foi cancelada pelo usuário e está fora deste escopo.

Não reaproveitar a rota legada `/api/integracao/simulado`: ela utiliza token compartilhado e associação por dados nominais, inadequados ao novo fluxo que já possui IDs e identidade docente autenticada. Reutilizar padrões seguros, não copiar integralmente serviços de outros módulos.

## 2. Destinos permitidos

| Destino | Escolha do professor | Máximo usado na conversão |
|---|---|---|
| Atividade existente | Ano, turma de origem, bimestre 1–4 e ID da coluna | Máximo atual da coluna; não alterá-lo no envio |
| Nova atividade | Ano, turma de origem, bimestre, nome e máximo | Máximo informado, dentro dos limites atuais de criação |
| Simulado | Ano, turma de origem e bimestre | `simuladoMaxLanca` atual; mostrar também o peso final |

Somente a turma de origem da aplicação, pertencente ao mesmo professor, com IDs estáveis e matrícula atual. Nome serve para exibição, nunca para associação ou escolha de identidade. Não enviar para outra turma de mesmo nome ou para uma cópia de outro ano. Turma arquivada, ano ausente/inconsistente, IDs duplicados ou Diário legado não migrado exigem regularização explícita no fluxo existente; não migrar silenciosamente no envio. Ano/bimestre não são inferidos de data atual ou data de resposta. O professor escolhe bimestre; ano deve corresponder ao cadastro atual da turma e é confirmado na prévia.

Não são destinos nesta versão: total bimestral/anual, aprovação, frequência, ocorrências e recuperação semestral (`rec1`/`rec2`, com regras próprias). A origem é a nota final calculada do formulário, não a nota declarada isoladamente pelo aluno.

Criar nova atividade significa criar coluna no Diário: não criar outra tarefa no módulo Atividades, não emitir tokens e não duplicar o formulário no Portal. Uma atividade vinculada a outra integração exibe aviso de origem e deve ser bloqueada até comprovar compatibilidade; não misturar sincronizadores concorrentes silenciosamente.

## 3. Fluxo de interface

1. No acompanhamento, botão **Enviar notas ao Diário**, separado de Carregar notas/Ativar cálculo. Exige cálculo ativo e pelo menos uma resposta elegível.
2. Escolher destino, ano/bimestre e, se necessário, atividade/nome/máximo. Contexto da turma de origem fixo e visível.
3. **Gerar prévia**. Nenhuma nota ou coluna é gravada. O sistema pode persistir um plano privado imutável e temporário de confirmação, sem efeito acadêmico.
4. Mostrar tabela: aluno, situação da resposta, nota/máximo da origem, aproveitamento, destino, nota atual, nota proposta e ação. Seleção por aluno; seleção global limitada aos aptos visíveis/explicitamente selecionados, sem incluir páginas ocultas silenciosamente. Exibir contagens totais e selecionadas.
5. Padrão **Preencher apenas notas vazias**. Valores existentes, inclusive zero, ficam preservados. Notas iguais são Sem alteração, sem regravar a célula. Para substituir valores diferentes, professor marca quais conflitos serão substituídos e confirma essa escolha em controle separado.
6. Resumo final: turma/ano/bimestre/destino, escala, quantidade de novos lançamentos e substituições, advertência de teto, seleção e texto **Confirmar lançamento de N notas**. Alterar qualquer opção/seleção invalida a confirmação e exige nova prévia.
7. Confirmar, aguardar commit e só então mostrar recibo. Falha preserva seleção/rascunho; nunca exibir sucesso otimista. Repetir após resposta perdida consulta/reutiliza a mesma operação, sem criar coluna ou lançar novamente.
8. Exibir resultado Lançado/Sem alteração/Ignorado/Bloqueado com motivo por aluno. Oferecer Abrir Diário e, separadamente, acesso ao fluxo já existente de publicação do boletim; não publicar automaticamente.

Aplicação aberta pode enviar apenas respostas já submetidas; novos envios posteriores exigem outra prévia e confirmação. Aplicação encerrada também é permitida. Nunca fechar o formulário ou revogar alunos como efeito lateral do lançamento.

## 4. Conversão e impacto no total

Definir aproveitamento `p` pela fórmula aprovada `jogos_v1`, calculada das respostas originais e sem arredondamento intermediário. Nota no destino = arredondar2(`p × máximoDestino`). A nota da origem continua exibida na escala configurada no formulário. Não alterar o máximo do formulário para adaptar ao Diário.

Extrair o aproveitamento em helper puro comum à fórmula já aprovada, preservando contratos e testes. Validar o máximo de destino pelo contrato do Diário, não por `configurarNota` do formulário: `validarCriterios` aceita escalas de simulado com mais de duas casas decimais. Não dividir a nota já arredondada da origem para recalcular a nota de destino: isso pode introduzir arredondamento duplo. Mostrar aproveitamento e nota final na prévia de forma verificável.

Escala de destino fracionária é preservada exatamente: não arredondar `simuladoMaxLanca` nem alterar critérios. Na versão inicial, a nota proposta é arredondada em duas casas e deve continuar dentro do máximo real. Se esse arredondamento ultrapassar o teto (por exemplo,100% em escala10,005 resultaria10,01), bloquear a linha com motivo explícito e oferecer revisão da escala no próprio Diário ou escolha de outro destino. Não cortar a nota ou alterar a escala automaticamente. Testar tanto conversões válidas nessa escala quanto o limite não representável com duas casas; a restrição é do envio, não uma declaração de Diário inválido.

Exemplos (aproveitamento72%):
- Formulário valendo10: nota exibida7,20. Destino atividade valendo2: lançar1,44.
- Simulado com escala de lançamento10 e peso final4: lançar7,20 no campo simulado; contribuição ao total2,88. Não lançar2,88 nesse campo, pois o Diário aplicaria a conversão novamente.
- Simulado com escala de lançamento4 e peso final4: lançar2,88; contribuição final2,88.

A prévia deve mostrar total bimestral antes/depois usando `calcTotal`, sem alterar essa função. Manter ausência de nota distinta de zero. Se soma dos máximos das atividades ultrapassar `atividadesMaxFinal`, apresentar alerta RN-04 e exigir reconhecimento específico antes de confirmar. Não bloquear toda configuração válida apenas por esse alerta; não aumentar o teto, normalizar pesos ou cortar a nota da célula silenciosamente. Mostrar quando parte do incremento será absorvida pelo teto.

## 5. Elegibilidade e substituição

Apto: proprietário docente autenticado, destinatário vinculado à aplicação, matrícula atual na turma, não revogado, submissão canônica da versão publicada e cálculo válido. Rascunho, Não enviado, Aguardando revisão, NA sem base suficiente, nota inválida ou aluno removido não geram zero, exclusão ou substituição de nota antiga.

Resultado zero calculado explicitamente é válido. Nota atual zero no destino é nota existente. Não somar, tirar média, escolher maior ou substituir automaticamente entre comissão e formulário de estudantes: são fontes distintas; apontar colisão se escolherem a mesma célula. Cada aplicação pode ter vários envios/destinos com histórico, mas nenhum vínculo estabelece sincronização contínua.

Após lançamento, mudança de máximo/critério ou resposta elegível na origem não altera o Diário. Mostrar Origem alterada desde o envio e oferecer nova prévia. Edição manual no Diário prevalece até confirmação explícita de nova substituição.

## 6. Arquitetura e contrato propostos

Rotas futuras, todas privadas, com autenticação canônica docente (Firebase/Django pelo adaptador existente), origem em mutações, corpo limitado e `Cache-Control: private, no-store`:
- GET `/api/formularios/aplicacoes/[id]/diario/destinos`: contexto de destino autorizado, colunas/máximos e revisões; nenhuma gravação.
- POST `.../diario/previa`: destino, ano/bimestre e seleção/políticas; gerar plano imutável privado, expiração de 30 minutos. Validar tudo no servidor. Não aceitar notas prontas, ownerUid ou identidades arbitrárias como autoridade no body.
- POST `.../diario/confirmar`: `planoId`, hash/versão do plano, `requestId` e reconhecimento explícito dos conflitos/alertas previstos; não aceitar mudança de seleção ou escala nessa chamada.
- GET `.../diario/envios`: histórico paginado do proprietário, sem expor respostas reflexivas ou informações clínicas.

Plano em `professores/{uid}/previasFormulariosDiario/{planoId}`, registro final em `professores/{uid}/enviosFormulariosDiario/{requestId}`. Acesso de escrita somente pelo backend; Rules e testes devem impedir SDK cliente, mesmo do proprietário. Não guardar credenciais, respostas textuais completas, dados clínicos nem cópia integral do Diário nessas coleções. Guardar IDs, hashes, revisões e valores numéricos necessários à auditabilidade. Expiração é validada pelo servidor mesmo sem remoção física imediata.

Domínio proposto: `dominio/formularios/envioDiario.js` (destino, conversão, seleção e patch puro). Aplicação: `aplicacao/formularios/EnvioNotasDiarioService.js` (prévia, confirmação, histórico). Infraestrutura: repositório Admin transacional próprio que respeita o contrato de revisão do Diário; não chamar hooks do cliente no servidor e não lançar nota por nota em loops de salvamento independentes.

Plano deve vincular: UID canônico, aplicação/turma/ano/bimestre, versão/hash do snapshot, revisão da configuração de nota, hashes das submissões selecionadas, destinatários/elegibilidade, destino/máximo, revisão/hash do Diário e valores anteriores das células, seleção, políticas de substituição e reconhecimentos. Hash produzido pelo servidor; plano não editável pelo cliente.

## 7. Concorrência, atomicidade e repetição

Na confirmação, transação revalida sessão/proprietário, plano não expirado, fonte, cálculo, destinatários/matrículas, respostas selecionadas, configuração/destino e revisão + hash de conteúdo do Diário. Ler todos os documentos necessários antes de escrever. Alteração desde a prévia ⇒409 e nova prévia, sem aplicação parcial ou replanejamento silencioso durante retry transacional.

Se todas as células selecionadas forem Sem alteração, não regravar o Diário nem incrementar sua revision; pode persistir apenas recibo/consumo do plano para reconhecer a repetição.

Commit atômico: patch somente das células/coluna selecionadas no documento canônico, incremento de revision/lastUpdated compatível com `DiarioRepository`, trilha de auditoria e recibo/idempotência. Preservar outras turmas, bimestres, colunas, notas, configurações, frequência, recuperação e snapshots publicados. Respostas/snapshot/cálculo do formulário não são reescritos.

Nova atividade recebe ID reservado no plano, reutilizado no retry; não procurar/criar por nome e não duplicar a coluna. RequestId já concluído com mesmo plano retorna o mesmo recibo sem escrever novamente, mesmo após expiração; revalidar propriedade atual antes de retornar. RequestId reaproveitado com outro plano/conteúdo ⇒409. Confirmações concorrentes do mesmo plano têm um único efeito, mesmo usando IDs de requisição diferentes; marcar consumo do plano na mesma transação. Plano de outro usuário nunca é consultável.

Limites conservadores propostos: até 100 alunos selecionados por confirmação e orçamento serializado seguro de 5 MiB entre dados envolvidos/patch/plano, além dos limites reais do Firestore/documento do Diário. Medir e validar antes de tentar gravar; erro413 instrui reduzir seleção. Não criar lotes automáticos parcialmente lançados. Para turmas maiores, novas prévias e confirmações explícitas de lotes reutilizam o vínculo de coluna criado; não criar uma atividade nova por lote. Números de orçamento serão confirmados por teste real local, não tratados como garantia sem medição.

## 8. Diário aberto, auditoria e desfazer

Não escrever direto por `setNota` repetidas vezes. A integração deve respeitar a fila/revisão da nuvem: se o mesmo cliente tem rascunho ou salvamento pendente, pedir concluir/resolver antes da prévia. Após commit, revalidar/recarregar o Diário apenas se não houver rascunho pendente; caso contrário, preservar o rascunho e apresentar conflito. Em outros dispositivos, a revisão nova precisa provocar o conflito já previsto, sem descartar edição local. Não prometer detectar rascunhos ainda não enviados de outros dispositivos.

Histórico: autor, data do servidor, origem aplicação/resposta/configuração/fórmula, destino, valores anterior/novo e recibo. Não criar publicação no Portal como parte desse commit. Desfazer exige prévia e confirmação; restaurar apenas células ainda iguais ao que esta operação gravou. Concorrência/edição posterior ⇒409; não restaurar dados antigos sobre edições novas. Coluna criada só pode ser removida se comprovadamente intocada e sem outros vínculos/notas; caso contrário preservar coluna e informar limite do desfazer. Registrar evento reverso, não apagar histórico.

## 9. Matriz de aceite para implementação futura

| ID | Cenário | Resultado obrigatório |
|---|---|---|
| ED-01 | Destinos reais | Atividade existente/nova/simulado; ano/bimestre explícitos, IDs canônicos, sem recuperação/total calculado |
| ED-02 | Conversão |72%→1,44/2; simulado escala10/peso4 recebe7,20 e contribui2,88; testar arredondamento duplo e escala10,005 sem alterar máximo |
| ED-03 | Ausências | Pendentes/NA/revisão/removidos/revogados não lançam nem zeram; zero legítimo é permitido |
| ED-04 | Prévia | Nenhuma escrita em Diário/coluna/Portal; seleção exata e contagens por página; plano ligado à sessão |
| ED-05 | Notas existentes | Zero protegido; iguais sem alteração; diferentes somente com seleção e confirmação específicas |
| ED-06 | Concorrência | Edição de nota, aluno, coluna, máximo, ano ou fonte após prévia409; rascunhos locais preservados |
| ED-07 | Idempotência | Retry após timeout0writes; dois requestIds do mesmo plano só1efeito/coluna; plano diferente409 |
| ED-08 | Atomicidade | Falha no commit não lança parcialmente; logs/recibo/nota coerentes no emulador real |
| ED-09 | Isolamento | Outra conta/aluno/origem externa/corpo excessivo/SDK cliente negados; sem segredo compartilhado |
| ED-10 | Limites | Orçamento/seleção excessiva413; teto de atividades informado e reconhecido; sem normalização automática |
| ED-11 | Persistência | revision incrementa, outros dados imutáveis, publicação do Portal separada; duas abas conflitam corretamente |
| ED-12 | Pós-envio | Origem alterada não ressincroniza; histórico reconstrutível; desfazer não apaga edição posterior |
| ED-13 | Interface | Teclado,390px, sem overflow externo; duplo clique, navegação/troca de conta e resposta tardia seguros |

Novos testes previstos: `tests/unit/formularios_envio_diario.test.js`, `tests/integration/formularios_envio_diario.test.js`, `tests/integration/formularios_envio_diario_emulador.test.js`, `tests/unit/components/EnvioNotasDiario.test.jsx`. Criar RED antes da implementação, preservar testes atuais; suíte completa, lint, build e revisão independente das regras de notas/isolamento/persistência. Homologar em ambiente sintético antes de qualquer lançamento real. Não executar implementação nem lançamentos como parte desta especificação.
