# Apresentações — PDF, série e sugestões

## Ajustes entregues

O anexo já existia dentro de um painel recolhível; após selecionar, o input era limpo para permitir repetir o mesmo arquivo, e o nome desaparecia. O formulário agora apresenta uma seção de upload sempre visível, botão destacado, nome persistente e estado de extração. PDF textual, DOCX e TXT continuam sendo processados localmente, com limites de 15 MB/24 mil caracteres. Falha limpa material anterior; PDFs escaneados precisam de transcrição manual.

Série/ano escolar agora oferece Educação Infantil, 1º–9º EF, 1º–3º EM, EJA, Técnico, Superior e opção personalizada. Disciplina e série são preenchidas ao selecionar um planejamento. Sugestões locais usam o tema e a etapa escolar; o professor escolhe quais adicionar, pode editar tudo e não perde objetivos já escritos. Não há chamada IA nem geração de códigos BNCC nessa operação.

## Gemini

O print anterior não preservava o HTTP do provedor: a implementação agrupava 400/404/5xx em “modelo indisponível”. Não é possível afirmar a causa daquele pedido com essa evidência. Agora a mensagem distingue pedido rejeitado, modelo ausente, acesso, quota e indisponibilidade, sem expor resposta bruta, material ou chave.

A interface permite escolher manualmente Gemini 3.8 Flash ou Gemini 3.1 Flash-Lite. O servidor valida uma lista fechada e usa exatamente o modelo escolhido. Não há retries nem fallback automático. Voz continua no modelo TTS específico. As duas opções textuais têm Free Tier listado na [tabela oficial de preços](https://ai.google.dev/gemini-api/docs/pricing/), verificada em 26/11/2026; a chave do usuário precisa pertencer a projeto Free. Disponibilidade real varia por projeto e não foi testada com chave real nesta entrega.

## Validação

- Dez testes novos de formulário, sugestões, escolha de modelo e erros HTTP; testes anteriores preservados.
- Suíte completa: 2.270 aprovados, 10 ignorados preexistentes; nenhuma falha.
- Lint dos arquivos alterados: zero erros/avisos. Build de produção aprovado, sem fixture de validação.
- Navegador real, desktop 1440 px e celular 390 px: PDF sintético processado pelo PDF.js real, texto revisável, nome/status visíveis, série selecionada e objetivo anterior preservado após adicionar sugestão. Zero chamadas Gemini, exceções JavaScript ou overflow horizontal.
- Revisão independente: nenhuma pendência material nos ajustes examinados.
- Evidências e logs em [`../evidencias/2026-11-26-apresentacoes-formulario/`](../evidencias/2026-11-26-apresentacoes-formulario/). Fixture temporária removida antes do build final.

Sem commit/push, publicação, migração, alteração de notas, ativação de Storage ou serviços pagos.
