# Estúdio Pedagógico — validação do MVP

## Entrega
Entrada em Planejamento → Estúdio Pedagógico. Uso docente privado; sem salas/alunos. Quadro livre, mapa conceitual, sequência didática e fluxograma com cartões e setas editáveis. Vínculo opcional com planejamento próprio; criar, reabrir, duplicar, excluir, importar editável e exportar PNG/SVG/editável. Salvamento explícito com proteção de rascunho. Sem alterações em notas ou jogos.

## Evidências
- Testes novos foram executados em RED antes da implementação. Cobrem domínio, arquivos, HTTP, interface, propriedade, concorrência, idempotência, retorno incerto de transação e IDs reservados.
- Revisão independente somente leitura encontrou falhas de leitura concorrente, idempotência, validação estrutural e chave `__proto__`; corrigidas com regressões novas. Testes antigos preservados.
- Navegador Chrome real com dados sintéticos e API simulada: renderização do editor oficial, salvar/reabrir, exportações PNG/SVG/editável, fontes locais sem requisições ao CDN do Excalidraw, desktop 1440px e celular 390px, sem overflow horizontal e sem exceções de runtime registradas. Capturas desta pasta. A prévia temporária foi removida do código antes do build final.
- A simulação de API NÃO comprova acesso real ao Firestore/Storage ou persistência após reiniciar a aplicação. Não houve teste em iPhone físico.
- Primeira suíte paralela teve um timeout no teste antigo de leitura de imagem do acervo. O mesmo teste passou isoladamente; suíte completa com três workers passou (2212 aprovados, 10 ignorados). Não foram alterados testes/timeouts para contornar a falha.
- Dependências novas: Excalidraw 0.18.1 com overrides de nanoid/lodash-es/KaTeX; auditoria posterior sem alertas nos pacotes novos citados. A auditoria global ainda aponta dependências anteriores fora deste escopo; não foi feito `npm audit fix --force` nem atualização ampla.

## Pendência de infraestrutura
O bucket configurado retornou 404. Os nomes padrão derivados do projeto também não existem. A tentativa de armazenamento de prova não confirmou upload. Nenhuma chave ou credencial foi registrada no relatório. Não declarar armazenamento em produção validado.

Para ativar: disponibilizar bucket privado, configurar `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` no ambiente que executa a aplicação e conceder à conta de serviço acesso aos objetos necessários. Não criar URLs públicas ou tokens de download. As regras existentes negam acesso cliente a estes novos caminhos; a API Admin autentica docente e valida propriedade. Confirmar upload/leitura/exclusão com objeto sintético antes de liberar.

## Operação e rollback
- `ESTUDIO_PEDAGOGICO_DESATIVADO=1` desabilita página e API sem apagar quadros.
- Até 100 quadros por conta, 1000 elementos/cena, 20 imagens estáticas, JSON de 2,4 MB; requisição limitada por bytes. Metadados em Firestore; cena com imagens em objeto privado imutável do Storage.
- Falhas de armazenamento mantêm rascunho aberto; salvamento nunca é confirmado antecipadamente. Sob falha ambígua de transação, preservar objeto novo para evitar apagar cena já confirmada. Objetos órfãos podem exigir limpeza operacional posterior; não há job automático de reconciliação nesta versão.
- Reversão do commit remove interface/adaptadores, preservando dados. Sem migração ou alteração dos planejamentos existentes.

## Decisão do usuário
Manter a implementação somente local por enquanto. Não fazer push nem ativar cobrança/Storage automaticamente. Retomar criação/ativação do bucket e teste real antes de publicar. Lembrete solicitado para retomada após algumas das próximas implementações; registrado no backlog, sem data fixa ou automação agendada.

## Resultado final
- Suíte completa: 473 arquivos aprovados, 4 ignorados; 2217 testes aprovados, 10 ignorados.
- Módulo: 53 testes novos aprovados em 12 arquivos.
- Lint: exit 0; build de produção: exit 0.
- Revisão independente final: último caso de ID reservado reproduzido e bloqueado com 422; sem bloqueadores adicionais identificados.
- Storage real pendente por bucket inexistente; mantido local por decisão explícita do usuário. Sem push.
