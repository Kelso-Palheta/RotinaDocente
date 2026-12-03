# Revisão independente — Apresentações V2

02/12/2026. Escopo: entrega local S1/S2 comparada com `APRESENTACOES_EVOLUCAO_V2_SPEC.md`. **Não aprovar para publicação: cinco defeitos confirmados, incluindo perda de rascunho.** Nenhuma implementação ou teste existente alterado nesta revisão.

## S-R1 — P1: cancelar durante salvamento perde rascunho novo

`EstudioApresentacoesConteudo.jsx:84` oferece Cancelar geração para qualquer operação `ocupado`, incluindo salvar. Cancelar libera controles, embora `repo.salvar` continue pendente. O usuário edita; ao concluir, `salvar` em34 aplica projeto antigo e `sujo=false`, substituindo a edição nova. Reprodução UI: “RASCUNHO NOVO IMPORTANTE” volta a “Título anterior”. Separar tipo/propriedade das operações; cancelamento de IA não pode liberar persistência ainda em voo nem invalidar proteção de revisão/rascunho.

## S-R2 — P2: cancelar durante token pendente ainda envia pedido

Em `EstudioApresentacoesConteudo.jsx:35`, AbortController nasce depois de `await obterToken()`. Cancelar antes disso não invalida o envio posterior: prova de1 HTTP com `signal.aborted=false`. Descartar resposta não impede consumo. Criar propriedade/controlador antes do primeiro await e validar identidade/operação antes de cada efeito externo. Não se exige desfazer requisição já recebida pelo provedor, mas impedir envio que ainda não começou.

## S-R3 — P2: finally antigo desbloqueia geração nova

`EstudioApresentacoesConteudo.jsx:30` limpa `emVoo/ocupado` sem conferir sequência. CancelarA→iniciarB→resolverA libera botão enquantoB está pendente; terceiro clique dispara chamadaC. Somente a operação atual pode alterar bloqueio/controlador/status; usar sinal próprio, não referência substituída por outra geração.

Provas S-R1/2/3: `reproduzir-cancelamento.test.jsx`, config e `cancelamento.log` no diretório desta revisão. Três expectativas corretas falham, demonstrando os defeitos. Transporte simulado, sem Gemini real.

## S-R4 — P2: pontos da comparação mudam de coluna

`layouts/Composicoes.jsx:143–146` divide a lista já fatiada pela etapa (`SlideVisual.jsx:43`). O pontoA2 aparece em FrenteB na etapa2 e migra para FrenteA na etapa4. Fixar associação à coluna usando documento completo e revelar progressivamente, sem deslocar itens ou expor antecipadamente texto futuro. Testar avanço/retorno/repetição.

## S-R5 — P2: imagem/texto válidos desaparecem

`CompoQuiz` em289 omite imagem, subtítulo e pontos; `CompoSolido` em341 omite imagem. São campos válidos e editáveis; a imagem antes era renderizada pela estrutura comum. Reprodução normaliza documento com imagem/alt e renderiza quiz/sólido: nenhum elemento de imagem; quiz também perde subtítulo/ponto. Preservar conteúdo compatível ao trocar composição, sem expor notas/gabarito oculto.

Provas S-R4/5: `layouts-repro.test.jsx` e `layouts.log`. Três reproduções passam afirmando sintomas; não representam aceites aprovados da correção.

## Verificação

- Suíte fresca:644 arquivos aprovados/9 ignorados;3117 testes aprovados/18 ignorados; exit0. Novos defeitos não são cobertos pela suíte entregue. Ignorados não contabilizados como aprovados; emulador não reexecutado neste lote de UI.
- Build exit0; lint dos três arquivos alterados:0 erros/3 avisos; diffcheck aprovado. Integridade21/21 de regras/package/testes antigos conferida.
- Capturas desktop/comparação e texto longo inspecionadas. A entrega declara que390 é recorte de viewport maior; captura cortada na direita **não comprova responsividade390**. Refazer viewport real, registrar innerWidth/scrollWidth e screenshot integral; não concluir que produto necessariamente falha em390 só por essa imagem.
- Bundle apresenta somente medida posterior; completar comparação antes/depois sob mesma configuração. Conferir enquadramento16:9 desktop sem cortar texto/controles para atingir proporção.
- Gemini real e homologação autenticada continuam pendentes. Nenhuma chave privada, dado real, dependência, Storage, nota ou publicação alterado nesta revisão.

Evidências: `docs/evidencias/2026-12-02-apresentacoes-v2-revisao/`. Repasse: `docs/prompts/2026-12-02-antigravity-apresentacoes-v2-correcao-r1.md`. Entrega permanece local para correção e segunda revisão.
