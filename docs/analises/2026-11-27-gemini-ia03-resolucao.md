# IA-03 — resolução do uso de Gemini no RotinaDocente

27/11/2026. Estado: pesquisa atualizada e consulta concreta preparadas; adequação contratual ainda não concluída. Nenhuma ativação de API, nova assinatura, mudança de provedor ou alteração de código nesta rodada.

## O que é fato e o que foi decisão do projeto

A restrição de idade consta dos termos do provedor. O HTTP 503 atual, entretanto, é uma trava interna nossa; não houve recusa do Google ao RotinaDocente. Os termos não descrevem um procedimento obrigatório de “aprovação prévia” para esta aplicação. Exigir esclarecimento antes de habilitar foi um critério de prudência adotado no projeto. A pendência pode ser esclarecida por análise contratual qualificada da arquitetura efetiva e/ou orientação aplicável do provedor; não apresentar “autorização Google” como certificação padronizada existente.

## Fontes verificadas nesta rodada

| Fonte oficial | Constatação | Consequência para a decisão |
|---|---|---|
| [Gemini Developer API — termos](https://ai.google.dev/gemini-api/terms), Age Requirements e Unpaid Services | Restrição de clientes direcionados/provavelmente acessados por menores; na modalidade gratuita, não enviar informações pessoais, sensíveis ou confidenciais | A aplicação ao produto com portal do aluno precisa ser esclarecida; BYOK e checkbox não substituem esse exame |
| [Google Cloud — termos específicos](https://cloud.google.com/terms/service-terms), Generative AI Services, Age Restrictions | Também contém restrição etária para aplicações acessadas por menores | Não recomendar migração paga como solução automática |
| [Workspace — termos específicos](https://workspace.google.com/terms/service-terms/), seção 12.6 | Há disposições específicas para Gemini for Education em determinadas edições Workspace for Education | Esses termos tratam serviços nomeados; não demonstram permissão automática para integrar Developer API em SaaS próprio |
| [Fórum oficial — consulta semelhante](https://discuss.ai.google.dev/t/gemini-api-18-clause-can-an-education-app-for-students-use-it-where-to-get-a-written-answer/187078) | Resposta do fórum não fornece interpretação jurídica individual e remete aos termos | Pergunta pública não garante autorização ou resolução; buscar canal competente/avaliação contratual, sem anunciar resposta inexistente |

A publicação/monetização deve considerar também licenças dos materiais e obrigações de dados do produto, sem alegar conformidade LGPD apenas por usar API paga ou remover nomes.

## Arquitetura candidata a avaliar

- Autoria assistida destinada a docentes adultos autenticados, com finalidade profissional.
- Contexto de geração restrito a disciplina, série, conteúdo e campos pedagógicos selecionados; não encaminhar cadastro, notas, frequência, diagnósticos, anexos brutos ou identidade de alunos.
- Docente revisa e aprova o resultado antes de disponibilizar material.
- Player discente consome conteúdo já produzido, sem chave, acesso ao endpoint de geração ou consulta automática disparada por ações do aluno.
- Considerar separação real de serviço de autoria, implantação e autorização somente se necessária e comprovada; não declarar conformidade por apenas mudar subdomínio, esconder botão ou colocar aviso 18+.

Esta é uma proposta técnica para análise, não autorização contratual. O produto atual contém outros fluxos legados de IA; não foi comprovado que todos atendem a essas condições. O novo piloto está bloqueado, mas outros módulos preexistentes não foram automaticamente desligados ou certificados.

## Ações concretas

1. Consulta pronta em `docs/prompts/2026-11-27-consulta-google-gemini-educacao.md`, descrevendo o cenário atual e a arquitetura pretendida sem omitir o portal discente. Não foi enviada a terceiros.
2. Registrar resposta/parecer com produto, termos/data, cenário permitido, condições e responsável pela conclusão. Se o canal não fornecer interpretação, manter isso como ausência de resposta, sem transformar silêncio em aprovação.
3. Confirmar tecnicamente fronteiras reais entre autoria e player, permissões e dados. Há roteiro delegado em `docs/prompts/2026-11-27-antigravity-ia03-fronteiras.md`; nenhum envio automático ao aplicativo nesta rodada.
4. Somente após a decisão documentada, alterar a especificação de habilitação e a composição da rota em mudança separada, com testes de professor autorizado, acesso discente negado, contexto mínimo e ausência de fallback/cobrança involuntária.
5. Se o cenário não puder ser enquadrado, comparar outra oferta/contrato permitidos, respeitando a preferência gratuita. Não ativar plano pago ou modelo alternativo sem decisão explícita. Uso manual/local e simulações podem continuar enquanto isso, mas não serão apresentados como IA integrada funcionando.

## Critério para encerrar IA-03

É necessário resolver tanto o enquadramento do serviço/público quanto as condições de tratamento dos dados efetivamente enviados. Arquitetura e testes devem corresponder ao cenário analisado. Não basta escolher professor no frontend, declarar idade, aceitar termos genéricos ou remover `habilitado:false`.

Resultado desta rodada: investigação concluída, opções descartadas/condicionadas identificadas, consulta e roteiro prontos. Pendência externa/contratual continua aberta; nenhum compromisso, assinatura ou divulgação feita em nome do usuário.
