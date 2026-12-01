# IA-03 B1 — Minimização de metadados no contexto externo

28/11/2026. Recorte incremental autorizado para implementação pelo Antigravity e revisão independente no chat. Não constitui liberação contratual nem anonimização integral.

## Objetivo e fronteira

Retirar identidade direta e perfil clínico estruturado dos pedidos externos de correção de redação e geração de atividades adaptadas. Preservar associação local do aluno, registros, competências, notas, histórico, acessibilidade e objetivo curricular.

O contexto externo deve ser projetado por uma lista fechada de campos pedagógicos; não serializar o objeto aluno nem reutilizar livremente strings do perfil. Nome, turma identificável, IDs, diagnósticos/códigos, nível clínico de suporte, observações do PEI e hiperfoco livre não pertencem ao contexto deste lote. Ano/série curricular não é a identificação da turma.

## Critérios de aceite

1. Redação: nome/turma/IDs recebidos não aparecem em system prompt, mensagens, exemplos de saída, opções do provedor ou logs. Tema, texto motivador, redação, profundidade e competências continuam com os contratos vigentes. Remover placeholders de identidade, não substituir por identidade real em outra camada.
2. Adaptações: converter localmente necessidades em apoios funcionais genéricos de catálogo fechado. Não repassar categorias clínicas, códigos, nível DSM/CID, sinergias com diagnósticos, observações ou hiperfoco livre. Os rótulos e exemplos JSON também obedecem a esse limite.
3. Apoios preservam linguagem clara, fracionamento, acessibilidade visual/semântica, formas alternativas de resposta e resolução de conflitos. Exemplo: conteúdo destinado a leitor de tela não pode depender somente de imagem/cor. Não reduzir objetivo curricular para compensar minimização.
4. Não usar regex de anonimização como controle principal. Não encaminhar todo o resultado do Harmonizador: ele contém nomes de diagnósticos e texto livre interpolado. Criar projeção pura no domínio e consumir somente seus campos permitidos.
5. A resposta local de adaptação mantém o contrato de identificação necessário à interface, reconstruído a partir do contexto local da requisição autenticada, nunca de identidade/perfil inventado pelo modelo. Isso não substitui verificação de propriedade de registros persistidos, quando aplicável. Metadados extras vindos do provedor não podem sobrescrever a associação local.
6. Não alterar armazenamento original, notas, rubricas, competências parciais, gabaritos, quantidade de questões, histórico nem fluxo de salvamento/publicação. Preservar autenticação Firebase/Django, Origin, BYOK por conta e respostas privadas do Pacote A.
7. Sem chaves reais, chamadas externas, novas dependências, migrações, commit/push/deploy ou abertura do gate IA-03.

## Limites explícitos e pendências

- B2: redações, temas, textos motivadores, materiais, imagens/OCR e outros campos livres podem conter dados pessoais. B1 não os torna anônimos nem declara o fluxo apto a receber dados pessoais no Gemini Free. Revisão/minimização desses conteúdos exige recorte próprio.
- B3: importação de nomes/notas e revisão de demais consumidores externos, incluindo caminhos indiretos de OCR.
- C: adequação contratual, público e decisão de habilitação continuam pendentes. Consulta ao Google permanece rascunho não enviado.
- Não apagar perfis clínicos locais, desativar funções existentes ou introduzir confirmação genérica que simule resolução dessas pendências.

## Validação

Testes novos capturam a fronteira efetiva de `callAI`, com nomes, turma, IDs, diagnóstico, PEI e hiperfoco sentinela. Afirmar ausência dos valores proibidos em todo o pedido, presença dos parâmetros pedagógicos permitidos e integridade do objeto original. Cobrir combinações de apoios e conflitos, exemplos JSON, respostas do modelo com identidade conflitante e associação local preservada. Exercitar erros sem vazamento, autenticação sem sessão e isolamento entre contas. Nenhuma chamada de rede real.

Os testes também devem documentar o limite: conteúdo livre não é automaticamente anonimizado por esta projeção. Não usar esse caso para alegar proteção integral. Testes antigos permanecem intactos; se exigirem contrato clínico externo antigo, apresentar lista, asserções exatas e justificativa para autorização específica antes de editá-los.
