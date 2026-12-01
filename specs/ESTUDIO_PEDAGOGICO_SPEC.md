# Estúdio Pedagógico — MVP docente

## Escopo aprovado em 26/11/2026
Entrada em Planejamento → Recursos visuais. Editor oficial Excalidraw 0.18.1 carregado somente no cliente e sob demanda; português e identidade do RotinaDocente. Professor cria, lista, edita, salva, reabre, duplica e exclui quadros privados, em branco ou modelos (mapa conceitual, sequência e fluxograma). Vínculo opcional com planejamento próprio. Exporta PNG, SVG e cena editável. Não cria salas nem acesso discente; sem IA, colaboração ou mudanças em notas/jogos.

## Contratos e invariantes
- Firebase Bearer docente verificado no servidor; aluno negado. UID vem da sessão. Recursos em `recursosVisuaisDocentes/{uid}/recursos/{id}`; índice privado máximo 100 resumos.
- Elementos, estado persistível e imagens são uma cena JSON em objeto privado do Firebase Storage, sob `professores/{uid}/recursos-visuais/`. Firestore guarda somente metadados e ponteiro. Sem URLs públicas, dados binários no banco ou fallback que finja salvamento.
- Imagens PNG/JPEG/WebP verificadas por decodificador; SVG importado, embeds, links e customData não são aceitos na cena persistida. Até 1000 elementos, 20 imagens, JSON até 2.4 MB; HTTP até 2.6 MB com leitura limitada por bytes. Informar limites na interface.
- Cena com versão 1. Estado persistível restrito a fundo, zoom e posição. Validar tipos, números finitos, profundidade, referências de imagens; nunca renderizar HTML fornecido.
- Salvamento explícito; indicador de alterações pendentes e bloqueio de troca de documento/saída sem confirmação. Preservar edição durante salvamento; alteração posterior à captura continua pendente. Falhas não limpam rascunho. RequestId identifica repetição da mesma gravação, com SHA-256 do conteúdo normalizado; reutilização divergente é rejeitada. expectedRevision impede sobrescrita concorrente (409). Abertura repete leitura se o ponteiro mudar durante limpeza da versão anterior. Identificadores reservados são recusados.
- Upload imutável precede transação dos metadados; falha não substitui cena anterior. Remoção de objetos não referenciados em melhor esforço. Falhas de limpeza registradas para operação; não afetam cena atual. Sem garantia de trabalho offline entre dispositivos.
- Vínculo de planejamento validado no servidor dentro da transação; duplicação preserva original, cria recurso independente.
- Feature flag servidor `ESTUDIO_PEDAGOGICO_DESATIVADO=1` desabilita API e página sem apagar dados. Fontes do editor hospedadas localmente, avisos de licença preservados.

## Validação
Novos testes: domínio (limites/importação/estado/imagens/modelos), serviço (round-trip, isolamento, vínculos, concorrência, repetição, duplicação, remoção e falhas Storage), HTTP (autenticação, origem, limites, erros privados), interface (entrada, salvamento/rascunho, troca de conta e erro). Testes existentes preservados; suíte completa, lint, build. Verificação visual desktop/celular quando possível; não presumir teste em iPhone físico.
