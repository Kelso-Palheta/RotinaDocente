# Assistência universal de IA — proposta para aprovação

Data: 26/11/2026. **Base e piloto aprovados pelo usuário; expansão e chamada real sujeitas aos gates.** Não substitui RULES, PRD, TESTS_SPEC ou contratos atuais.

## Problema e recorte

Assistência de IA hoje varia por módulo, com configurações, tentativas e políticas diferentes. Criar uma camada compartilhada que proponha melhorias nos rascunhos, sem duplicar o planejamento nem escrever dados oficiais automaticamente.

Primeira fatia proposta: planejamento regular de conteúdo; objetivo, orientação de uma etapa existente e avaliação. Campos, condições e testes AU-01 a AU-12 estão definidos no relatório. Demais módulos requerem descritores e testes próprios antes de habilitação.

## Invariantes propostos

1. Contexto recuperado de dados próprios autorizados; recorte anual e sua revisão preservados.
2. Credenciais, dados pessoais/sensíveis e registros individuais não entram no contexto gratuito.
3. Identidade/turma/data oficial vêm de fontes reais; modelo não inventa cadastro, nota, frequência ou código curricular certificado.
4. Saída é patch permitido e validado; prévia, aceite seletivo e salvamento separado.
5. Preenchimento parcial atua somente em campos vazios selecionados e não travados. Revisão não sobrescreve campo sem aceite.
6. Resposta de conta/contexto/revisão antiga é descartada. Revisão do serviço existente continua autoritativa no salvamento.
7. Uma tentativa por gesto, sem reparo/retry/fallback oculto ou ativação de serviço pago; manual funciona sem IA.
8. Conteúdo anexado é dado não confiável; não altera instruções de sistema, permissões ou ferramentas.
9. Logs/metadados não contêm chave ou texto pessoal. Estimativa não é quota/custo confirmado.
10. Nenhuma capacidade de jogo, laboratório ou 3D é executável apenas porque o modelo a descreveu.

## Gates de implementação

Aprovar diagnóstico e recorte; resolver IA-01/02/03/04 do roadmap; validar política de credenciais, público e dados; cadastrar campos do piloto; acrescentar cenários aprovados ao TESTS_SPEC e criar testes antes de código. Nenhum teste existente está autorizado a mudar por este documento.

## Referências

- `docs/analises/2026-11-26-ia-universal/README.md`
- `docs/analises/2026-11-26-ia-universal/architecture.md`
- `docs/analises/2026-11-26-ia-universal/ROADMAP_E_PENDENCIAS.md`
- `specs/PRESENTATION_STUDIO_SPEC.md`
- `specs/SEGURANCA_V3_SPEC.md`
