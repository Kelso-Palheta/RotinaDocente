# Filtros de jogos — série e conteúdo

01/12/2026. Solicitação expressa do usuário; implementação aprovada tecnicamente na quarta revisão local. **Não publicado.** J4/J5, R2-J3 e R3-C1 encerrados nos cenários revisados; SDK/regras pertinentes aprovados em emulador. Homologação autenticada390px/rede lenta permanece pendente antes da publicação conjunta. Ver `docs/analises/2026-12-01-quarta-revisao-jogos-consumo.md`; achados anteriores preservados como histórico.

## Abrangência

Preparar sala avaliativa ou avulsa, originada de planejamento ou do zero, em todas as modalidades/experiências compatíveis e formatos. Incluir seleção de questões na edição quando esse seletor for corrigido. Aluno também filtra conteúdos autorizados no Revisar sozinho em todos os modos/experiências, sem sair da matrícula.

## Professor

- Série/ano escolar usa `questao.anoEscolar`; disciplina usa `disciplina`; conteúdo usa `conteudo`, preenchidos na extração/criação. Opções deduplicadas e ordenadas; padrão “Todas as séries/Todos os conteúdos”. Não confundir1ºano EF e1ºano EM nem inventar série ausente.
- Busca por nome de conteúdo parcial, sem distinguir maiúsculas/acentos, com rótulo claro. Aproveitar lógica de `BancoQuestoes.jsx` e extrair utilitário/componente quando útil; não copiar implementação divergente para cada jogo.
- Combinar série+disciplina+conteúdo/busca com compatibilidade da modalidade, revisão e permissões existentes. Filtro não libera questão incompatível, não revisada ou de outra conta.
- Filtrar dados já carregados: zero chamadas de rede/Firestore por digitação ou mudança de filtro. Exibir quantidade visível, mensagem sem resultados e “Limpar filtros”.
- Alterar/limpar filtros não remove questões selecionadas. Exibir selecionadas fora do filtro e permitir revisão explícita; ações de selecionar tudo afetam somente os resultados visíveis elegíveis. Troca de modalidade mantém a validação de incompatibilidade existente, sem confundi-la com filtro.
- Itens legados sem metadado aparecem em “Sem série informada”/“Sem conteúdo informado” ou ao listar todos; não desaparecem silenciosamente nem recebem classificação presumida.

## Aluno / servidor

- `RevisaoAutonomaService.catalogo` deve preservar `anoEscolar` nos agrupamentos de conteúdos/jogos. Mesmo tema/nome em séries diferentes não pode virar único grupo com contagem misturada.
- UI `RevisaoAutonoma.jsx` oferece série e busca de conteúdo junto aos filtros atuais. Mostrar somente metadados de questões efetivamente liberadas/revisadas e autorizadas para a matrícula/turma atual. Não enviar banco docente ou gabarito ao cliente para filtrar.
- A série escolhida deve seguir no pedido e ser aplicada à seleção de questões pelo servidor. Incluir na identidade da opção e na assinatura idempotente quando fornecida. Filtro visual sem efeito no conjunto sorteado não atende ao aceite.
- Preservar sessões em andamento, retomada/histórico/repetir erros e pedidos legados sem série, inclusive assinaturas antigas. Resposta/progresso de uma sessão não muda ao filtrar o catálogo. Não alterar pontuação/dificuldade ou liberar turmas por filtro.
- Não recarregar catálogo por tecla; filtrar metadados autorizados já obtidos e conservar limites do fluxo atual.

## Testes e aceite

Novos testes de domínio/UI/contrato/serviço: série EF≠EM, tema igual em duas séries, acentos/case, filtros combinados, vazio/limpar, itens sem metadado, seleção preservada, ações só sobre visíveis, zero requests por filtro, modalidades/experiências/formas de sala, isolamento de conta/matrícula, catálogo sem gabarito e sessão realmente restrita à série escolhida. Testar DTO real, não fixtures enriquecidas artificialmente. Compatibilidade de pedidos/sessões legados e retry deve permanecer verde.

Nenhuma autorização adicional para editar testes antigos, instalar dependências ou migrar dados. Atualizar docs e devolver para revisão independente; publicação separada após aprovação da correção crítica do Diário.
