# Histórico de aplicações arquivadas — validação final

- DTO de leitura acrescenta arquivamento; aba Histórico separada das três categorias correntes. Data/hora de criação em America/Belem, sem inventar datas ausentes. Participação e resultado publicado permanecem acessíveis.
- Sem gravações, exclusões, migrações, alterações de autorização, respostas ou notas.
- Compilação de produção usa Webpack. Plugin exclusivamente cliente respeita browser:false do PptxGenJS para node:fs/node:https; escopo restrito à dependência. Servidor preservado.
- Novo teste real compila o módulo cliente, executa sem Node e gera PPTX com texto editável. Reproduziu os imports inválidos antes da correção. Os testes existentes permaneceram intactos.
- Suíte final isolada: 706 arquivos aprovados, 16 ignorados; 3297 testes aprovados, 27 ignorados; zero falhas (138,90 s). A execução concorrente anterior teve três timeouts em outras telas; não houve alteração de testes ou limites para resolver.
- Build completo aprovado: 57 páginas geradas. Aviso de topLevelAwait preexistente no Firebase.
- Lint: zero erros; 27 avisos em outros arquivos.
- Chrome real usando build de produção local, com APIs interceptadas e dados fictícios: celular 390×844 e desktop 1280×900 aprovados; sem overflow horizontal no celular. Capturas anexas.

Publicação autorizada pelo usuário; estado remoto registrado separadamente após conclusão.
