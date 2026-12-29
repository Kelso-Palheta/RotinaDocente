# Planejamento anual — correções e homologação (28/12/2026)

## Estado da entrega

Implementação publicada em produção; criação manual e leitura de arquivos confirmadas no site. **Homologação de geração com IA ainda bloqueada:** Gemini 3.6 Flash retornou HTTP 503 em duas tentativas nativas de criação livre e em uma tentativa de organização pela interface compatível. O teste da conexão existente respondeu, mas isso não comprova geração anual completa. Não declarar os dois percursos de IA aprovados nem o teste pessoal do professor concluído.

Código: commits `57ac95e` e `84f127f`. Produção atual: `dpl_FxZdjaS71jRk22pDK3EStHSTdome`, status Ready, URL https://rotinadocente-kcb8xld1t-kelso-palhetas-projects.vercel.app e aliases `rotinadocente.com.br`, `www.rotinadocente.com.br` e `rotinadocente.vercel.app` confirmados. Primeiro deploy: `dpl_GPtmDWhXjc29YAY9GA7WQvUunDuK`.

## Alterações implementadas

- DOCX: entidades XML decodificadas uma vez como texto, quebras/tabulações e separação de parágrafos preservadas. Sem executar marcação ou resolver entidades externas; TXT/PDF/DOC legado mantidos.
- Abertura: falha identificável, nova tentativa e retorno à lista; não libera editor vazio salvável após a falha.
- Estrutura: prévia/confirmar antes de substituir períodos; cancelamento e restauração da última estrutura em memória, mantendo título/contexto. Não é histórico permanente: salvar encerra a possibilidade de restaurar.
- Edição: ano/tipo contam como pendência na importação; descarte restaura base inicial; salvar/descartar elimina aviso de saída já resolvido.
- IA: entradas distintas para organizar currículo literal e criar proposta por disciplina/série/objetivos. Ambos geram rascunho revisável e exigem salvar explicitamente. Proposta não tem validação oficial/científica; instruções orientam não inventar BNCC/fontes e UI exige revisão docente.
- Transporte anual: uma chamada por gesto, mesmo provedor/modelo/chave configurados, incluindo cofre, limites de tamanho/tempo e cancelamento. Gemini 3 seleciona a mesma interface OpenAI-compatible usada pela conexão existente antes de enviar, sem fallback; Gemini anteriores preservam transporte nativo. HTTP de erro não mapeado informa somente o código, nunca corpo/credencial. Demais consumidores do gateway antigo intactos.

Sem migração, reescrita de planos existentes, mudança de notas, Diário ou vínculos de turmas. Geração não grava no banco. Nenhum teste existente alterado.

## Validação concluída

- TDD dos defeitos e novos caminhos: 51 testes novos em 11 arquivos de domínio, HTTP, transporte, DOCX e componentes, com reprodução RED antes da implementação.
- Suíte final: **795 arquivos / 3.628 testes aprovados; 18 arquivos / 31 testes ignorados; zero falhas; exit 0**, em 214,57 s (`npm --prefix frontend test -- --maxWorkers=4`).
- Build final aprovado. Lint final: zero erros, mesmos 29 avisos existentes. Sem alterações de código após essas verificações.
- Primeira execução coincidiu com build/lint e registrou timeout de 5 s em `RevisaoConteudoB2Concorrencia.test.jsx`. O teste passou isoladamente (2/2), sem alterações; as duas suítes completas posteriores passaram.
- Revisões independentes dos dois diffs sem bloqueador concreto. Revisor executou 34 testes iniciais; principal executou os complementares, os 22 de transporte e as suítes completas. Revisão não substitui homologação de IA real.
- Extrator real: TXT/DOCX preservaram `Arte & Cultura <comparação> — revisão de cores e formas.` e DOCX preservou a quebra entre dois conteúdos. Script histórico da auditoria não alterado; aviso de HMR não impediu a execução.

## Testes reais no site

- Criado `AUDITORIA — ANUAL MANUAL — 28-12-2026`, sem turmas, com quatro conteúdos/objetivos sintéticos. Cancelar a substituição preservou dados; aplicar/restaurar recuperou os quatro períodos. Salvo na nuvem, objetivo do segundo período editado, aviso de saída conferido, salvo novamente e reaberto após recarga: edição e quarto período mantidos, aviso anterior resolvido.
- Upload e leitura de TXT, PDF digital e DOCX anuais mostraram os quatro conteúdos. DOCX adicional preservou literalmente os caracteres especiais. Upload funcionou no Chrome reconectado sem alterar permissões da extensão. A tentativa de abrir configurações foi bloqueada e não foi contornada; nenhuma permissão precisou ser restaurada por ação nossa.
- IA 3.6: conexão confirmou chave salva no cofre; modelo identificado apenas pela seleção visível, sem alterar a configuração. Conteúdo da chave não consultado, alterado ou excluído. Gerações retornaram erro e conservaram o material. A última importação mantém 201 caracteres e os quatro bimestres na aba de teste. Não houve salvamento de rascunho de IA nem chamada em sequência para forçar aprovação.
- Anual sintético da auditoria anterior preservado: `AUDITORIA ANUAL — 28-12-2026 — teste de percurso`. Nenhum planejamento real do professor foi operado.

## Próximo passo e limites

Retomar os dois modos de IA quando o modelo responder, ou mediante escolha explícita do professor por outro modelo. O aplicativo atual exige informar novamente a chave para alterar a conexão salva; não extrair credencial do cofre nem pedir que seja enviada no chat. Confirmar prévia, edição, salvamento e recarga/reabertura dos dois resultados antes de marcar a homologação completa.

O professor também fará pessoalmente os três percursos: [guia de teste real](../../../guias/2026-12-28-planejamento-anual-teste-real.md). Não avançar a outros motores antes dessa etapa. Expansão do quadro permanece adiada. Importação literal não prova cobertura ou distribuição pedagógica correta; referências e currículo devem ser revisados pelo docente.

Referências técnicas consultadas: [compatibilidade OpenAI do Gemini](https://aistudio.google.com/docs/openai), [migração Gemini 3.6](https://aistudio.google.com/docs/whats-new-gemini-3.6) e [parâmetros/erros](https://aistudio.google.com/docs/troubleshooting). Sem instalar skills externas ou alterar outros módulos por instrução dessas páginas.
