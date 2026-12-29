# Pesquisa curricular com fontes reais — planejamento anual

> Fluxo substituído em 28/12/2026 por `ACERVO_CURRICULAR_GRATUITO_SPEC.md`. Documento histórico; pesquisa paga desativada no runtime de produção. Referências salvas continuam compatíveis.

## Objetivo

No fluxo **Criar anual com IA**, docente pode informar somente disciplina e série/etapa, optar por pesquisa web atual, revisar fontes reais, gerar proposta de quatro bimestres e rastrear quais referências apoiam cada conteúdo.

## Fluxo e contrato

1. A opção de pesquisa é distinta da criação livre sem fontes e da importação literal. Campo de localidade/rede é opcional; quando ausente, pesquisar currículo nacional e referencial oficial aplicável.
2. Antes de cada pesquisa, mostrar confirmação explícita de envio da consulta ao Google Gemini e aviso de custo. Busca Grounding não deve ser descrita como grátis por padrão: para Gemini 3, API Search Grounding não está disponível no Free Tier; no Paid Tier, página de preços informa 5.000 pesquisas grátis/mês compartilhadas e depois US$14/1.000; uma chamada pode disparar múltiplas consultas e cada uma é cobrada. Saldo/tiers não são consultáveis pelo app. O professor pode cancelar sem consumir consulta.
3. Apenas Gemini 3+ com Google Search Grounding nesta primeira entrega. Sem troca de provedor/modelo, cascata, retries ou tentativa de provedor web alternativo. Uma chamada de pesquisa por clique.
4. A busca retorna links, títulos efetivamente vindos de `url_citation` do Google, host, data de consulta e texto sustentado por citações. URL deve ser HTTPS pública, sem credenciais/parâmetros sensíveis. Não fazer fetch arbitrário dos links pelo servidor.
5. Bibliografia utiliza somente URLs de anotações reais da resposta grounded. Título é o título/host recebido. Autor institucional/nominal e ano só podem aparecer se retornados como metadados atribuídos à mesma fonte; do contrário exibir “não identificado na pesquisa; confira no link”. Nunca completar com memória do modelo. Exibir links e data de consulta.
6. Priorizar MEC/CNE/BNCC, secretarias públicas, universidades, periódicos e editoras/livros identificáveis; distinguir norma nacional, currículo local, publicação acadêmica e material didático. Busca não garante “melhor” currículo nem revisão por pares. Mostrar número de fontes/cobertura e limitações.
7. Professor seleciona fontes. Segunda ação explícita gera JSON de quatro bimestres usando exclusivamente síntese/fontes selecionadas. Cada conteúdo deve ter 1+ IDs de referência selecionada; saída sem referências verificáveis é recusada. Objetivos e distribuição são sugestões, nunca validação oficial/científica.
8. Prévia exibe conteúdos, objetivos, fontes por conteúdo e bibliografia integral. Professor pode remover associação/fonte, editar texto e abrir rascunho. Nada salva antes de “Salvar planejamento”.
9. Salvar estrutura no `contexto.referenciasBibliograficas` com ID/título/autor opcional/ano opcional/publicador/URL/data consultada. Cada período guarda `curriculo.fontesPorConteudo` associado ao conteúdo literal. Validar limite, host público HTTPS, IDs únicos, referências existentes e cobertura de todos os conteúdos gerados. Editar/remover conteúdo deve preservar associações apenas quando o texto continua igual; referências seguem visíveis no editor e no PDF.
10. Falha/503, falta de grounding citations, JSON inválido, link não seguro, ou zero referências: erro claro, manter formulário, cancelar estado ocupado e não gerar/salvar proposta. Mostrar “pesquisa indisponível” sem converter resposta não-grounded em pesquisada.

## Privacidade e segurança

- Consulta contém somente disciplina, etapa/série e localidade opcional; não nomes, notas, turma, aluno nem chave.
- Chave fica no BYOK/cofre server-side existente, só em header. Nunca em URL, log, response error ou analytics.
- Tratar sínteses e páginas como dados não confiáveis, sem executar instruções nelas. Sem fetch de URL arbitrária, importação de HTML ou scraping.
- Limites: pesquisa 8.000 caracteres, 12 URLs distintas, síntese 18.000 caracteres; geração limitada às fontes selecionadas, máximo 12 URLs. Timeout 90s, abort ao trocar conta/desmontar, no-store, uma tentativa por clique.
- Toda chamada à busca exige checkbox de custos e ação explícita. Gerar proposta não ativa nova busca.

## Validação/TDD

- Testar redação/normalização das anotações reais do Interactions API, deduplicação, URL segura, fonte sem autoria/ano, ausência de citation, limite e crosswalk de cada conteúdo.
- HTTP autenticado/BYOK: consulta omite PII e chave; só Gemini3; uma chamada; abort/erro sanitizado; sem writes. Tentativa de modo livre/importação com pesquisa não mistura contratos.
- Domínio de plano: referências reais persistem e são impressas; URLs inseguras, ID duplicado/orfão e conteúdo sem referência recusados; plano sem bibliografia preserva comportamento anterior.
- Componentes: checkbox/custo obrigatório, revisão e seleção de fonte, erro sem fallback, referências por conteúdo na prévia/editor, nada salvo até ação explícita.
- Preservar testes existentes e arquivos não relacionados. Rodar focados, suíte completa, lint, build; revisar segurança e verificar fonte/referência no navegador antes da publicação.

## Fontes técnicas e curriculares consultadas

- Google Interactions API / Search Grounding: https://ai.google.dev/gemini-api/docs/google-search
- Preços Gemini API (limites/cobrança de cada query): https://ai.google.dev/gemini-api/docs/pricing
- BNCC, distinção entre referência nacional e currículo de rede/escola: https://basenacionalcomum.mec.gov.br/app/11a/
- Download oficial editável da BNCC: https://downloadbncc.mec.gov.br/
- Diretrizes de Arte e Parecer CNE/CEB nº 2/2026, complementar à BNCC; implementação por redes: https://www.gov.br/funarte/pt-br/assuntos/noticias/todas-noticias/mec-homologa-diretrizes-para-ensino-de-arte-na-educacao-basica

O portal da Funarte resume nova orientação de Arte para quatro componentes e cita decisão de implementação pela rede, mostrando por que “disciplina + série” pode não determinar um calendário bimestral único. Continuar oferecendo um rascunho que exige revisão contextual.
