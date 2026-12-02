# Apresentações V2 — retomada: geração confiável e composição visual

Data:02/12/2026. Continuação autorizada pelo usuário após conferir o estado da integração de repositórios. Complementa `PRESENTATION_STUDIO_SPEC.md`; não declara integração de todo o catálogo nem altera jogos/notas.

## Objetivo e decisões

Melhorar primeiro a criação de apresentações com os componentes já integrados e a política Gemini Free. Três abordagens consideradas: (A) evoluir editor/player atual, recomendada por preservar projetos e evitar outro motor; (B) integrar um editor completo de terceiros agora, exigindo migração/licença e duplicando persistência; (C) começar por cinema/GLB/renderização de vídeo, aumentando infraestrutura antes de validar criação básica. Adotar A nesta etapa; B/C ficam registradas para futuras lacunas comprovadas.

Entrega em duas fatias revisáveis: **S1 — geração/recuperação** e **S2 — composição/player**. Antigravity implementa localmente; este chat revisa. Não publicar automaticamente a implementação recebida. A preferência de commit/push desta preparação documental não autoriza publicar mudanças de produto ainda não revisadas.

## S1 — geração e recuperação

1. Exercitar UI real→rota HTTP→serviço→gateway com transporte Gemini simulado, para tema, PDF textual e recorte de planejamento próprio. Determinar defeitos por reprodução antes de editar; não presumir que antigos prints provem falha atual.
2. Preservar configuração BYOK da conta, autenticação docente e limite por ação. Uma geração é uma chamada; sem reparo JSON, retry ou fallback automático. Cota esgotada ou modelo indisponível mantém criação manual e rascunho.
3. Modelo textual escolhido deve chegar exatamente ao gateway. Conferir documentação oficial de modelos/Free Tier/saída estruturada; não confundir modelos disponíveis no Antigravity com acesso à API. Não atualizar modelo pelo número da versão nem ativar outro provedor/pagamento.
4. Estados visíveis: validando entrada, aguardando geração, pronto para revisão, falha/cancelamento. Não inventar percentual de progresso. Impedir duplo envio; resultado de ação cancelada ou conta desmontada não pode substituir o projeto atual.
5. Erros reconhecíveis e sanitizados para400/schema,401/403,404,429,5xx, timeout, resposta vazia/truncada/JSON inválido. Não expor texto bruto do provedor, headers, API key, documento ou dados pessoais. Preservar diagnóstico existente que já corrige complexidade do schema e validação independente de domínio.
6. Material mantém extração local e partes revisáveis, série e sugestões de aprendizagem. Só o trecho selecionado/revisado pode entrar no pedido. Nada de visão automática, leitura integral oculta, currículo inventado ou envio de dados identificáveis de alunos.
7. Salvar/reabrir IndexedDB por UID, JSON portátil e conflitos entre abas continuam corretos. Falha de geração não descarta o projeto anterior. Não afirmar autosave/recuperação após fechar navegador se isso não foi implementado e testado.
8. Chamada real não é requisito para rodar testes: não buscar chave em arquivos privados, variáveis locais ou navegador. Entregar roteiro mínimo sintético, de3 slides, para o proprietário testar pela interface com projeto Free confirmado. Registrar claramente “simulado” versus “Gemini real”; TTS exige ação separada por slide. Não declarar homologação real por testes com mocks.

## S2 — composição pedagógica com o motor existente

1. Reutilizar os sete layouts, três temas, Motion e Three.js. Preservar schema1 e importação de projetos antigos; preferir melhoria determinística de renderização sem ampliar o schema enviado ao Gemini.
2. Composições distinguíveis: capa com pergunta/título dominante; conteúdo com ideia principal e evidências; comparação em colunas paralelas; sequência com passos conectados e revelação progressiva; gráfico priorizando dados e fonte; quiz com enunciado e alternativas legíveis; sólido com área3D e explicação. Não renderizar tudo como uma lista visualmente idêntica de cartões numerados.
3. Sem inventar relações, transformar texto arbitrário em números, fabricar fontes ou gerar imagens/3D por código livre da IA. Se o dado não existe, manter apresentação textual editável; gráficos ilustrativos rotulados.
4. Enquadramento de apresentação16:9 em tela larga, adaptado a telas menores sem cortar texto/controles. Texto legado nos limites atuais deve continuar acessível e editável. Não truncar silenciosamente, apagar pontos ou diminuir fonte até ficar ilegível. Mostrar orientação editorial se a composição exigir dividir conteúdo, sem alterar texto automaticamente.
5. Transições leves com Motion entre slides e revelação por etapas. Respeitar `prefers-reduced-motion`, pausa, repetição, teclado e foco em inputs/botões. Nada de autoplay de voz/vídeo ou nova geração ao mudar tema/layout/slide.
6. Editor/preview/player usam o mesmo renderizador; mudanças aparecem sem chamadas extras à IA. Não trocar tema visual global de outros módulos. Preservar fallback3D, limpeza de WebGL e parada de mídia ao sair.
7. Exportação JSON mantém conteúdo/metadados; PPTX/DOCX continuam editáveis; PDF/PNG estáticos continuam declarando limitações. Não prometer equivalência cinematográfica em exportações. Notas privadas e gabarito oculto não entram em arquivos públicos indevidamente.

## Aceite e testes

- Novos testes S1 integrados cobrindo sucesso, falha, cancelamento, duplo clique, resposta tardia e recorte autorizado; verificar contagem real de chamadas e preservação do rascunho, sem somente testar mocks isolados.
- Novos testes S2 de composição dos sete layouts, temas, conteúdo longo, teclado/reduced-motion, troca de mídia e retorno ao editor. Testes devem verificar comportamento, não copiar cada classe CSS.
- Rodar testes existentes de apresentações e exportações, dirigidos novos, suíte geral, lint dos arquivos alterados, build e diffcheck. Não editar testes antigos sem autorização específica; registrar conflito e continuar somente partes independentes.
- Evidência visual sintética: sete layouts no tema principal desktop; amostras dos outros dois temas;390px e768px, texto longo e fallback sem WebGL. Conferir overflow, legibilidade, contraste e controles. Medir bundle/carregamento antes/depois sem afirmar performance por impressão visual.
- Sem dependências novas, Storage, banco real, IA real automática, migração, salas discentes, notas ou publicação. Arquivos locais continuam locais; manter aviso/backup JSON.

## Fontes verificadas em02/12/2026

- [Preços oficiais Gemini](https://aistudio.google.com/docs/pricing#gemini-3.1-flash-lite) e [3.8 Flash](https://aistudio.google.com/docs/pricing#gemini-3.8-flash): acesso Free textual listado para ambos na consulta, sujeito a cotas/disponibilidade. API key não comprova plano de faturamento.
- [Saída estruturada](https://aistudio.google.com/docs/structured-output): usar contrato documentado e continuar validando semanticamente a resposta no domínio. Não ampliar complexidade de schema sem provar compatibilidade.

Pendências futuras preservadas: biblioteca licenciada de mídia/GLB, simulações por disciplina, timeline avançada, colaboração, renderização MP4, ativação do Firebase Storage e revisão comercial das integrações adicionais. Nenhuma licença nova foi auditada ou aprovada por esta preparação.
