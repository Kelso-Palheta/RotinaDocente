# Central de Avaliações — terceira revisão independente (R2)

03/12/2026. **Entrega ainda não aprovada para publicação.** Conferidos conclusão R2, código, aceites anteriores e novos cenários no fluxo real de componentes/página. Não alterados fonte produtiva, testes existentes, dependências, dados de produção ou notas. Multijogo e apresentações preservados.

## Avanços confirmados

As cinco reproduções da segunda revisão passaram no conjunto dirigido, juntamente aos aceites R2. Editor bloqueia publicação de alterações não salvas e limpa formulário/turmas ao mudar identidade/recurso. Links explícitos de retorno passaram a pedir confirmação de descarte. Componente de acompanhamento aceita headers completos; porém a página que o chama ainda descarta o provider (abaixo). Listagem agora consulta por professor com escopo de consumo e alcança itens depois de21 revogados em um vínculo. Esses avanços não concluem os cenários de identidade e paginação geral.

## Achados remanescentes

| ID | Prioridade | Evidência / reprodução | Aceite |
|---|---|---|---|
| C-R13 reaberto | P2 | `frontend/src/app/avaliacoes/aplicacoes/[id]/page.js:15–17,30` ainda transforma headers completos em token e passa somente obterToken. O componente corrigido cai no fallback Bearer e omite provider Django. Teste novo importa a página real e confirma header nulo na API. O teste anterior fornecia obterHeaders diretamente ao componente e não cobria a conexão da página. | Página passa headers completos do adaptador em todas as ações; fluxo Django página→componente→HTTP verificado. |
| C-R11 parcial | P1 | `AcompanhamentoAplicacao.jsx:11,19–24` reinicia dados apenas quando aplicacaoId muda. Trocar conta mantendo a URL/recurso deixa título/destinatários/respostas antigos visíveis enquanto o GET novo aguarda. Reprodução nova com resolverHeaders A→B, GET B pendente, mantém “Aplicação privada A”. A página não fornece key/identidade para remontagem. | Mudança de conta/recurso limpa dados privados imediatamente, antes de rede; operações antigas não atualizam conta nova. Provar também resolver headers/corpo JSON tardios, criação/cópia e paginação; invalidar na desmontagem. |
| C-R14 | P1 | `AcompanhamentoAplicacao.jsx:129,133,159,163`: encerrar/revogar aguardam carregar(), que incrementa seqRef. O finally da mutação então ignora setOcupado(false). Depois de revogar com sucesso, clicar “Ver resposta” não envia requisição porque ocupado fica true. Reprodução nova confirma trava; mesma construção em encerrar. | Separar identidade/contexto da sequência de refresh e propriedade da mutação; liberar somente operação dona, inclusive após refresh. Provar revogar→ler resposta→nova ação e encerrar→ler resposta, sem recarregar página. |

| C-R5 reaberto | P2 | `RespostasAlunoService.listarCards:125–160` escolhe cursor do último bruto da união dos professores. Se A tem21 revogados recentes e uma ativa na posição22, e B tem uma ativa muito mais antiga, o cursor avança até B e salta a ativa não consultada de A. Reprodução nova devolve somente ativa-B, omitindo ativa-A. | Merge paginado sem saltar a fronteira não consumida de cada origem; cursores por vínculo ou fronteira global segura. Provar páginas com poucos ativos, empates e revogados em várias origens, sem duplicação/varredura ilimitada. Ao atingir orçamento de rodadas, manter continuação quando houver itens não examinados. |

## Evidências desta revisão

- Dirigidos Central antes de acrescentar reproduções: **19 arquivos aprovados,1 falhou,1 ignorado;40 testes aprovados,1 falhou,2 ignorados**. Falha conhecida é o store simulado antigo sem cursor em `central_formularios_revisao_paginacao.test.js`, cuja adaptação segue sem autorização.
- Novo `tests/unit/components/CentralFormulariosTerceiraRevisao.test.jsx`: **3 RED** confirmam os três achados acima. Nenhum teste antigo foi modificado. Logs `docs/evidencias/2026-12-03-central-avaliacoes-terceira-revisao/ui.log` e `dirigidos.log`.
- Novo `central_formularios_terceira_revisao_paginacao.test.js`:1 RED, reproduz perda de atividade entre dois professores. As novas reproduções desta revisão totalizam4 RED. Log `paginacao.log`.
- Baseline SHA-256 conferido independentemente: **9/9**; `git diff --check` aprovado.
- Build/lint/emulador/suíte completa da R2 são resultados declarados pelo autor. Não repetidos após confirmar bloqueios; não alegar validação independente completa ou suíte aprovada. Quatro fixtures antigas do Portal e uma de paginação seguem pendentes de autorização; falhas multijogo estão em escopo separado.

## Encaminhamento

Repasse `docs/prompts/2026-12-03-antigravity-central-avaliacoes-correcao-r3.md`. Corrigir implementação sem enfraquecer aceites; homologação autenticada, implantação dos índices e aceite final ainda pendentes. Nenhum commit/push/deploy desta entrega. Avaliação pedagógica e autoavaliação0–10 preservadas; sem nota oficial/escrita no Diário.
