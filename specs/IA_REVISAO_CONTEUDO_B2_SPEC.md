# IA-03 B2 — Revisão do conteúdo enviado à IA

28/11/2026. Continuidade autorizada após validação de B1. Implementação incremental pelo Antigravity, revisão independente no chat. Não habilitar IA-03 nem declarar conformidade contratual.

## Decisão e alternativas

Adotar revisão docente explícita de uma cópia do conteúdo externo, separada da fonte original. Filtros locais podem oferecer alertas, mas não garantem anonimização; enviar conteúdo bruto a outro modelo para detectar dados pessoais já exporia os dados. Não adicionar esse serviço externo.

Dois lotes: **B2.1, texto revisado**; **B2.2, arquivos antes de OCR/visão**. O primeiro não encerra B2: atualmente importar uma imagem/PDF escaneado em redação pode chamar `/api/extrair` antes de qualquer revisão textual. A segunda etapa precisa interromper esse automatismo com pré-visualização local dos pixels e revisão anterior ao envio. Demais consumidores continuam mapeados em B3.

## B2.1 — Escopo executável

Somente correção de redação (`/redacao`, `/api/corrigir`) e geração de adaptações (`/adaptacoes`, `/api/adaptacoes/gerar`). Acrescentar preparação/revisão dos campos textuais efetivamente enviados, sem alterar banco, notas, histórico, perfis, autenticação ou demais módulos.

### Experiência e preservação da fonte

1. A ação de IA abre uma prévia editável e delimitada do contexto externo. Abrir/revisar/cancelar não chama IA, OCR ou outro serviço externo. A ação manual de correção permanece independente.
2. Redação: apresentar cópia de redação, tema e texto motivador; adaptações: conteúdo-base ou tema segundo modo, disciplina, ano/série e habilidade BNCC. Mostrar também os apoios funcionais B1 e opções pedagógicas relevantes, sem revelar nome/perfil clínico na prévia externa.
3. O professor pode retirar identificação da cópia. A fonte original permanece intacta; não sobrescrever o texto original do aluno com a cópia preparada. Orientar: preservar erros, argumentos e critérios da atividade; se retirar dados pessoais alterar o sentido, utilizar correção manual. Não promover esta revisão a consentimento que autoriza envio de dados pessoais ao Gemini Free.
4. Confirmação de revisão começa desmarcada. Editar qualquer campo do contexto externo ou qualquer opção da geração invalida a confirmação. Trocar conta, aluno/turma, documento, modo ou recuperar rascunho invalida e fecha a prévia. Antes de enviar, capturar snapshot imutável e verificar que conta/contexto ainda correspondem.
5. Uma ação final explícita envia apenas a cópia revisada. Bloquear duplicidade, descarte/aplicação concorrentes e resultado obsoleto. Falha mantém fonte e cópia editável; nova tentativa depende de ação docente. Não repetir ou trocar modelo automaticamente.
6. Cópia/estado de confirmação ficam em memória nesta etapa; não criar persistência adicional de dados pessoais, revisão ou histórico em localStorage/Firestore. Se precisar rastrear a versão revisada para explicar a avaliação, mostrar no resultado em memória a cópia usada; preservar registros existentes e não inventar relação entre trechos modificados e texto original.

### Contrato e fronteira

Criar DTO puro com lista fechada dos campos revisáveis, opções de geração e identidade local da operação. Separar identidade usada localmente dos campos externos. O pedido efetivo ao provedor deve conter a cópia revisada, nunca o texto bruto em campo alternativo, system prompt, mensagens, logs, exceções ou credenciais. Preservar projeção B1 e associação local canônica.

Nas duas rotas de geração, exigir declaração estruturada de revisão com versão de contrato e correspondência ao snapshot textual/opções enviado. Uma impressão digital determinística, se usada, deve ter serialização canônica compartilhada e comparação no servidor. Ela comprova somente correspondência da declaração ao conteúdo, **não anonimato, titularidade ou consentimento legal**. Autenticação continua obrigatória e independente; não usar declaração como autorização de acesso. Ausência/divergência deve rejeitar antes de `callAI`, sem expor conteúdo na mensagem de erro.

Chamadas com imagem direta em `/api/corrigir` não possuem uma cópia textual revisada: não acrescentar um bypass para esse caminho. Mapear conflito com contrato legado e tratar explicitamente como pendência de B2.2; não remover silenciosamente OCR/compatibilidade nem alegar cobertura desse caminho por B2.1. Se for impossível tornar o contrato novo obrigatório sem resolver esse caminho, entregar a parte preparatória testada e documentar o bloqueio para decisão, sem ativação parcial disfarçada de proteção completa.

### Critérios de teste

- Abrir/cancelar prévia: zero chamadas externas, fonte intacta, confirmação desmarcada.
- Editar campo/opção/contexto: invalida confirmação; troca de conta limpa cópia e descarta respostas antigas.
- Sentinela na fonte removida da cópia: ausente de todo o pedido externo, fonte local preservada.
- Confirmar snapshot A e enviar B: rejeição pré-provedor. Sem sessão: rejeição preservada. Sem revisão: rejeição pré-provedor no contrato ativado.
- Duplo clique: uma chamada. Falha: cópia/fonte preservadas, sem repetição automática.
- Correção manual, competências completas/parciais, anulação, gabaritos, associação local e histórico mantêm contratos anteriores.
- Testar declaração sem inferir proteção contra dados pessoais: docente pode deixar dados no conteúdo; confirmação não comprova anonimato.

Testes novos primeiro. Não alterar testes existentes sem autorização específica; mapear os conflitos exatos após implementação e manter relatório honesto. Não afrouxar contrato produtivo para evitar solicitar adaptação dos testes.

## B2.2 — Pendente; não executar no primeiro lote

Inventariar fluxo de upload até o primeiro fetch externo. Prévia de imagens e páginas escaneadas deve ocorrer localmente; remoção visual deve alterar efetivamente pixels enviados (cobertura opaca aplicada ao arquivo exportado), não apenas sobrepor CSS. PDF misto precisa preservar texto digital/ordem e revisar cada página que seguirá para visão. Preservar transcrição fiel, fontes originais e limites existentes; não substituir visão manuscrita por OCR impresso sem validação de qualidade. Prever cancelamento, contas, arquivos, metadados e descarte de buffers. Especificação detalhada e novos testes antes de implementação.

## Fora do lote

Importações de listas/notas e demais consumidores (B3), mudanças contratuais/habilitação (C), instalação de dependências, migrações, billing/Storage e publicação. Gate novo de assistência permanece fechado. Nenhuma chamada real de IA durante testes.
