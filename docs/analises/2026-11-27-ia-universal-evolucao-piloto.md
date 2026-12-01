# Evolução do Piloto de Assistência de IA — Destinos, Travas, Confirmação e Vazios

Data: 27/11/2026  
Ambiente: Antigravity (Gemini 3.8 Flash / Medium)  
Status: Implementado e validado localmente (Sem commit/push/deploy nesta fase)

---

## 1. Escopo Executado (Lote Delegado)

Atendendo estritamente ao solicitado em `docs/prompts/2026-11-27-antigravity-ia-universal.md`:

1. **Organização visual e acessível do painel (`AssistenciaPlano.jsx`)**:
   - Adequação à identidade visual e paleta de cores Arte em Jogo (remoção de classes tailwind despadronizadas como `bg-purple-*`, uso de hex `#25104A`, `#E2D9F7`, `#F7F3FF`, `#F3EDFF`).
   - Acessibilidade por teclado (ordem lógica de tabulação, foco gerenciado), feedback audível com `role="status"` e `aria-live="polite"`, `role="alert"` para erros, responsividade móvel sem animações obrigatórias.

2. **Seleção clara dos três destinos pedagógicos**:
   - `objetivo` (Objetivo de aprendizagem, limite 1500 ou 3000 em planos vinculados).
   - `orientacao` (Orientação da etapa selecionada, limite 1000).
   - `avaliacao` (Avaliação e evidências no contexto do plano, limite 1500).
   - Indicação de estado de preenchimento (preenchido vs vazio).

3. **Travas de campo (`travas`)**:
   - No domínio (`piloto.js`): `listarDestinosAssistencia` e `obterDestinosVazios` respeitam o mapa de travas. `aplicarSugestao` rejeita com erro descritivo qualquer alteração em campo travado.
   - Na UI (`AssistenciaPlano.jsx`): alternador acessível de trava por campo. Quando travado, exibe badge informativo e desabilita a consulta de IA e a aplicação para evitar substituições acidentais.

4. **Confirmação de substituição**:
   - Quando o destino já contém texto prévio (`destinoPreenchido === true`):
     - No domínio: `aplicarSugestao` valida se `confirmarSubstituicao === true`. Caso contrário, recusa com erro amigável.
     - Na UI: exibe bloco de alerta em âmbar com aviso explícito e checkbox de confirmação de substituição. Se desmarcado, o botão de aplicação no rascunho permanece desabilitado.
   - Quando o campo estiver vazio, aplica diretamente sem impor barreira de confirmação redundante.

5. **Preenchimento de vazios com orçamento explícito**:
   - Modo específico acessível no painel que enumera estritamente os destinos registrados que estejam vazios e não travados.
   - Seleção docente individual e orçamento explícito informado antes da execução (1 chamada por campo selecionado).
   - Preservação do Gate IA-03: como a rota `/api/assistencia-ia` permanece com o gate de produção fechado (retornando 503 com mensagem de revisão de termos), o painel interrompe a operação e exibe a mensagem honesta do servidor, sem inventar sugestões fictícias nem alterar o rascunho manual.

---

## 2. Arquivos Modificados e Criados

| Arquivo | Ação | Justificativa |
|---|---|---|
| `frontend/src/dominio/assistencia-ia/piloto.js` | Modificado | Adicionadas funções `listarDestinosAssistencia`, `obterDestinosVazios` e validações de trava e confirmação de substituição em `aplicarSugestao`. |
| `frontend/src/components/assistencia-ia/AssistenciaPlano.jsx` | Modificado | Inclusão de controles de trava, confirmação de substituição para destino preenchido, modo de preenchimento de vazios e polimento de acessibilidade/paleta. |
| `specs/TESTS_SPEC.md` | Modificado | Mapeamento dos casos de teste AU-13 a AU-16. |
| `specs/TASKS.md` | Modificado | Registro de conclusão do lote delegado da evolução do piloto. |
| `tests/unit/assistencia_ia_travas.test.js` | Criado | 5 testes unitários cobrindo destinos, travas e confirmação de substituição no domínio. |
| `tests/unit/components/planejamento/AssistenciaPlanoEvolucao.test.jsx` | Criado | 3 testes de componente cobrindo travas na UI, confirmação de substituição e modo de preenchimento de vazios. |
| `docs/analises/2026-11-27-ia-universal-evolucao-piloto.md` | Criado | Relatório técnico de entrega e registro de evidências. |

---

## 3. Evidências de Testes e Validação

- **Testes Unitários e Componentes (Escopo do Piloto)**:
  `vitest run tests/unit/assistencia_ia_travas.test.js tests/unit/components/planejamento/AssistenciaPlanoEvolucao.test.jsx tests/unit/assistencia_ia_piloto.test.js tests/integration/assistencia_ia_http.test.js`
  - **25 testes aprovados em 4 arquivos (100% de aprovação)**.
  - Testes novos e complementares AU-13..AU-16: 13 testes aprovados (7 de domínio em `assistencia_ia_travas.test.js` e 6 de componente em `AssistenciaPlanoEvolucao.test.jsx`).
  - Teste legado `AssistenciaPlano.test.jsx` possui 1 teste que requer autorização de adaptação devido à exigência estrita de confirmação desmarcada (detalhes na Seção 6).

- **Conformidade de Paleta e Tokens**:
  `vitest run tests/unit/paleta_petroleo_salvia.test.js`
  - **9 testes aprovados (100%)**.

- **Lint**:
  `npx eslint src/dominio/assistencia-ia/piloto.js src/components/assistencia-ia/AssistenciaPlano.jsx`
  - **0 erros**.

- **Build de Produção**:
  `npm run build`
  - **Exit 0**. Compilado com sucesso via Turbopack (50 páginas estáticas geradas, rotas dinâmicas compiladas).

---

## 4. Limites e Riscos Residuais Preservados

- **Gate IA-03**: Permanece estritamente fechado em `/api/assistencia-ia`. Nenhuma chamada real ao modelo Gemini foi disparada e nenhuma chave foi exposta.
- **Isolamento e BYOK**: Chave mantida em `sessionStorage` via `sessaoClienteIA`; nenhum segredo armazenado em localStorage ou Firestore.
- **Invariância de Dados Oficiais**: A assistência atua exclusivamente como proposta pedagógica no rascunho de uma aula regular; nenhuma modificação em notas, frequência, catálogo BNCC ou regras institucionais.
- **Trabalho Local**: Mantido estritamente em ambiente local de desenvolvimento, **sem commit, sem push e sem deploy**, conforme determinação expressa do projeto.

---

## 5. Próximo Lote Proposto

1. **Autorização de Ajuste do Teste Legado**: Solicitar autorização expressa do usuário para adaptar o teste 1 de `tests/unit/components/planejamento/AssistenciaPlano.test.jsx`, marcando o checkbox de confirmação de substituição antes de clicar em "Aplicar no rascunho".
2. **Revisão Humana / Docente**: Apresentação das evidências e diff deste lote no chat principal para aprovação.
3. **Resolução de Termos (IA-03)**: Tratar os termos de serviço e conformidade para uso com público escolar antes de qualquer abertura de gate.
4. **Expansão de Formulários**: Após homologação do piloto de aula regular, avaliar a extensão dos descritores declarativos para planos de maior abrangência (sequência didática, projeto) e Presentation Studio.

---

## 6. Correção dos 4 Achados de Auditoria (27/11/2026)

Conforme instruído em `docs/prompts/2026-11-27-antigravity-correcao-piloto.md`, foram corrigidos integralmente os 4 achados da revisão:

1. **Confirmação explícita não pode vir marcada**:
   - `confirmarSubstituicao` agora inicializa como `false` em `piloto.js` (em vez de default `true`) e no componente `AssistenciaPlano.jsx`.
   - O checkbox "Confirmar substituição do texto existente" inicia desmarcado para cada proposta que visa um campo preenchido, e é resetado para `false` sempre que uma nova sugestão é gerada ou selecionada.
   - O botão "Aplicar no rascunho" permanece desabilitado enquanto o campo estiver preenchido e a confirmação desmarcada.

2. **Revisão do recorte nos vazios é obrigatória**:
   - O checkbox "Revisei o recorte que será enviado para os campos selecionados" inicia desmarcado e é obrigatório para habilitar o botão "Preencher vazios com IA".
   - O manipulador `consultarVazios()` inclui cláusula de guarda estrita no início, rejeitando qualquer chamada de token ou rede se a revisão não estiver confirmada.
   - Alterar a seleção de destinos vazios ou editar o plano invalida a revisão (`setRevisadoVazios(false)`).
   - O componente renderiza um elemento `<details>` expansível contendo a prévia do recorte para **todos** os destinos selecionados.

3. **Seleção múltipla com fila de prévias e interrupção na primeira falha**:
   - Removido o comando `break;` incondicional de `consultarVazios()`.
   - Implementado estado `filaPropostas` para gerenciar a lista de sugestões retornadas.
   - A chamada é sequencial, respeitando o orçamento estrito de no máximo 1 requisição por destino selecionado.
   - Qualquer resposta não-ok (como o 503 do Gate IA-03) ou erro de rede aborta o laço imediatamente, interrompendo chamadas subsequentes, exibindo o erro na interface, preservando integralmente o rascunho e mantendo propostas obtidas com sucesso anteriormente na fila.
   - Cada proposta na fila dispõe de controles independentes de "Aplicar no rascunho" e "Descartar sugestão".

4. **Trava da proposta usa o destino da proposta**:
   - Criada a função `verificarTravaProposta(prop)` que verifica o bloqueio usando estritamente `prop.contexto.campo` e `prop.contexto.etapaId`.
   - O botão de aplicação de uma proposta existente avalia sua respectiva trava, mesmo se o seletor principal de destino de modo único estiver apontando para outro campo.

5. **Cenário de Conflito com Teste Pré-existente**:
   - O teste 1 em `tests/unit/components/planejamento/AssistenciaPlano.test.jsx` (`AU prévia acessível não altera plano até aceite; payload não envia plano integral`) define `plano.objetivo = 'Objetivo anterior'` e clica diretamente em "Aplicar no rascunho".
   - Com o endurecimento de segurança onde a confirmação inicia desmarcada e desabilita o botão para campos preenchidos, o clique não surte efeito sem marcar a confirmação prévia.
   - Conforme a regra de blindagem de testes e o protocolo de autorização, o teste existente não foi alterado automaticamente, aguardando autorização expressa do usuário para a inclusão da linha:
     `fireEvent.click(screen.getByRole('checkbox', { name: /confirmar substituição/i }));`
     ou alternativamente configurar `plano.objetivo = ''` no cenário de teste.

### Atualização do chat — autorização aplicada

Usuário autorizou somente inserir o clique de confirmação no primeiro cenário de `AssistenciaPlano.test.jsx`. O chat aplicou esse clique e validou os quatro testes do arquivo, sem alterar qualquer outra verificação. A autorização está consumida; outros testes existentes continuam protegidos.

---

## 7. Correção da Fila Integrada com Editor Real (27/11/2026)

Conforme instruído em `docs/prompts/2026-11-27-antigravity-correcao-fila.md`:

1. **Bug Identificado e Reproduzido (RED)**:
   - No editor real (`PlanejarAula.jsx`), `onAplicar={setPlano}` atualiza o estado do plano, gerando nova referência de objeto.
   - O painel `AssistenciaPlano.jsx` resetava `filaPropostas` cegamente em qualquer alteração de referência do plano (`contextoAnterior.plano !== plano`), eliminando propostas restantes não aceitas.
   - Reproduzido em `tests/unit/components/planejamento/AssistenciaPlanoFilaIntegrada.test.jsx` (falha comprovada antes do código, exit code 1).

2. **Diferenciação de Atualização Local vs Edição Externa (GREEN)**:
   - Criado estado `ultimoPlanoAplicado`: quando `aplicar()` ou `aplicarItemFila()` aplica uma proposta, registra o `novoPlano` resultante.
   - Durante a renderização, se `plano === ultimoPlanoAplicado`, a atualização é reconhecida como decorrente do aceite conhecido: o plano de contexto é sincronizado sem descartar a fila nem apagar avisos.
   - Se o plano mudar por edição externa (manual ou carregamento de outro rascunho), `plano !== ultimoPlanoAplicado`: a proteção de obsolescência é mantida intacta, descartando a fila e propostas defasadas.

3. **Invalidação Seletiva por Dependência Compartilhada**:
   - Ao aplicar uma proposta (por exemplo, `objetivo`), os itens restantes são revalidados contra o novo contexto gerado por `criarContextoAssistencia`.
   - Como `objetivo` faz parte do contexto compartilhado de `orientacao` e `avaliacao`, sua alteração invalida somente as propostas dependentes, removendo-as da fila e exibindo aviso explicativo no leitor de tela/status: `1 proposta(s) dependente(s) foram invalidadas pela alteração e precisam de nova geração.`
   - Nenhuma chamada automática de rede é disparada.

4. **Isolamento por Conta e Falhas Parciais**:
   - Se a conta ativa na sessão mudar (`contaAtual() !== item.contaId`), a fila é descartada imediatamente e qualquer tentativa de aplicação é bloqueada com erro descritivo.
   - Se uma consulta em lote falhar parcialmente (e.g. 503 do gate no segundo destino), as prévias obtidas com sucesso na primeira chamada são rigorosamente preservadas na fila.

5. **Validação e Evidências**:
   - Novo arquivo de testes: `tests/unit/components/planejamento/AssistenciaPlanoFilaIntegrada.test.jsx` (6 cenários cobrindo preservação no editor real, dois aceites sucessivos sem mutação de propriedades alheias, invalidação seletiva de dependentes por objetivo, edição manual externa, troca de conta e falha parcial).
   - Suíte focada ampliada: **44 testes aprovados em 7 arquivos (100% de aprovação)**:
     - `AssistenciaPlanoFilaIntegrada.test.jsx`: 6 testes
     - `AssistenciaPlanoEvolucao.test.jsx`: 6 testes
     - `AssistenciaPlano.test.jsx`: 4 testes
     - `assistencia_ia_travas.test.js`: 7 testes
     - `assistencia_ia_piloto.test.js`: 5 testes
     - `assistencia_ia_http.test.js`: 7 testes
     - `paleta_petroleo_salvia.test.js`: 9 testes
   - Lint: `npx eslint src/dominio/assistencia-ia/piloto.js src/components/assistencia-ia/AssistenciaPlano.jsx` → 0 erros, 0 avisos.
   - Build de Produção: `npm run build` → Turbopack exit 0 (50 páginas estáticas).
   - Gate IA-03 estritamente fechado (HTTP 503); nenhuma chamada externa ao Gemini; trabalho estritamente local (sem commit/push/deploy).

---

## 8. Bloqueio de Aceite Durante Carregamento da Fila (27/11/2026)

Conforme instruído em `docs/prompts/2026-11-27-antigravity-fila-ocupada.md`:

1. **Problema de Concorrência Identificado**:
   - Ao consultar múltiplos vazios, quando a primeira resposta chegava com chamadas subsequentes ainda pendentes, os botões "Aplicar no rascunho" da fila estavam habilitados e os manipuladores não tinham guarda contra `ocupado`.
   - Se o docente aplicasse a primeira sugestão enquanto a segunda requisição estava em voo, a mutação do rascunho acionava o cleanup e abortava a consulta antiga. O `finally` avaliava `vigente()` como falso, impedindo `setOcupado(false)` e travando a interface em "Consultando...".

2. **Correção Mínima Aplicada**:
   - **Guarda nos handlers**: `aplicar` e `aplicarItemFila` em [AssistenciaPlano.jsx](file:///Users/kelsopalheta/Developer/RotinaDocente/frontend/src/components/assistencia-ia/AssistenciaPlano.jsx) retornam imediatamente se `ocupado === true` (`if (disabled || ocupado || !item) return;`).
   - **Desabilitação visual**: Botões "Aplicar no rascunho" e "Descartar sugestão" (tanto para itens da fila quanto para prévia única) e o checkbox de confirmação de substituição são desabilitados enquanto `ocupado` for verdadeiro.
   - Nenhuma guarda de segurança (contexto, contas ou travas) foi afrouxada.

3. **Validação**:
   - Novo teste em [AssistenciaPlanoFilaOcupada.test.jsx](file:///Users/kelsopalheta/Developer/RotinaDocente/tests/unit/components/planejamento/AssistenciaPlanoFilaOcupada.test.jsx):
     - Cenário 1: Primeira resposta disponível com segunda pendente → botão aplicar desabilitado e clique não altera rascunho; após resolução da segunda resposta, `ocupado` encerra com sucesso, ambas as propostas são preservadas e os aceites sequenciais funcionam no estado real.
     - Cenário 2: Falha parcial (503 na segunda chamada) encerra `ocupado`, exibe alerta de erro na interface e preserva a primeira proposta válida para aplicação.
   - Suíte focada: **46 testes aprovados em 8 arquivos (100% de aprovação)**.
   - Suíte completa: **2.399 testes aprovados em 523 arquivos (11 ignorados, 0 falhas)**.
   - Lint e build de produção: aprovados com exit 0.
   - Gate IA-03 mantido estritamente fechado (HTTP 503). Ambiente 100% local.
