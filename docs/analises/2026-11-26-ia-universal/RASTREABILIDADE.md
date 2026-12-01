# Rastreabilidade da proposta recebida

26/11/2026. As 24 seções foram consideradas como material de avaliação, sem promoção automática a regra de implementação.

| Seção | Tema original | Tratamento e evidência |
|---|---|---|
| 1 | Contexto do projeto | Compatível com o hub existente; arquitetura e capacidades por módulo no README. |
| 2 | Princípio arquitetural obrigatório | Aceitar centralização lógica; manter serviços de domínio e monólito modular (architecture.md). |
| 3 | Auditoria inicial | Inventário estático entregue; classificação funcional integral e DOM dinâmico pendentes, sem alegação de cobertura total. |
| 4 | AI Smart Fields Engine | Propor registro de campos e patches tipados; não gerar dados factuais/credenciais (architecture.md). |
| 5 | Funcionalidades individuais dos campos inteligentes | Sugerir, gerar e revisar por ação; aceitar no rascunho; não multiplicar botões nem chamadas por tecla. |
| 6 | Preenchimento automático integral | Adiar até piloto; somente vazios selecionados, travas e prévia; AU-02. |
| 7 | Inteligência contextual compartilhada | Reutilizar projeção mínima do Studio e recortes próprios; AU-03/04. |
| 8 | Dependências inteligentes entre campos | Dependências explícitas/versionadas; mudança de contexto invalida resposta, sem regeneração silenciosa; AU-05. |
| 9 | Tipos de campos | Classificar semântica antes de habilitar; tabela de políticas em architecture.md e CSVs de triagem. |
| 10 | Níveis de autonomia | Níveis iniciais de assistência; autonomia avançada apenas em rascunhos, nunca amplia autorização. |
| 11 | Aplicação transversal aos módulos | Expansão progressiva por módulo real e campos registrados; futuros laboratórios/AEE não são capacidade entregue. |
| 12 | Aplicação especial ao Presentation Studio | Reutilizar Studio atual; timeline/3D livre/simulações requerem implementação e testes próprios, não só prompts. |
| 13 | Interface e experiência do usuário | Comandos agrupados, preview/diff, modo manual, teclado, foco e movimento reduzido; AU-09/10. |
| 14 | Componentes arquiteturais compartilhados | Responsabilidades agrupadas em domínio/aplicação/infra/UI; não criar um serviço implantável por engine. |
| 15 | Modelo de configuração dos campos | Descritor versionado com schema, origem, risco, capacidade, limites e política; cadastro piloto definido no roadmap. |
| 16 | Qualidade e confiabilidade das sugestões | Validação de schema e domínio mais revisão docente; catálogo BNCC oficial ainda pendente; AU-01/08. |
| 17 | Segurança, LGPD e privacidade | Gates IA-01/03/04/08; dados do Free e público escolar exigem decisão contratual e proteção específica. |
| 18 | Custos, desempenho e comercialização | Uma tentativa por gesto, orçamento e telemetria honesta; sem billing/fallback pago; AU-06/07. |
| 19 | Histórico, versionamento e procedência | Reutilizar revisão/idempotência existentes; rastrear origem e aplicação sem guardar segredo/conteúdo bruto. |
| 20 | Critérios obrigatórios de aceitação | Cenários AU-01 a AU-12 propostos; não executados nem aprovados como testes existentes. |
| 21 | Estratégia de implementação | Fases 0–6 do roadmap desta auditoria; segurança antes de piloto, expansão condicionada a evidências. |
| 22 | Entregáveis | Diagnóstico, arquitetura, inventários, riscos, roadmap, critérios e pendências entregues documentalmente. |
| 23 | Autorização e limites de implementação | Tratada como proposta anexada. Pedido desta rodada é avaliação; nenhuma autorização inferida para implementar. |
| 24 | Diretriz final | Diretriz preservada como objetivo; proposta registrada, sem alteração de implementação ou promessa de cobertura universal. |

## Fontes e proveniência

- Proposta integral: `PROPOSTA_ORIGINAL.txt`; SHA-256 em `INVENTARIO_RESUMO.json`.
- Plano Diretor V3, catálogo, matriz, instruções e roadmap: `/Users/kelsopalheta/Downloads/RotinaDocente_Plano_Diretor_V3_Completo/`. A auditoria dos 166 candidatos permanece em `/Users/kelsopalheta/Downloads/RotinaDocente_Auditoria_V3_2026-11-26/`; não foi refeita nesta rodada.
- Briefing Studio: `ORIGINAIS/RODADA_01/Anexos_originais/RotinaDocente_Presentation_Studio_Codex.md` sob a pasta V3. Capacidade efetiva confrontada com `specs/PRESENTATION_STUDIO_SPEC.md` e código atual.
- Fontes oficiais Google, consultadas em 26/11/2026, estão vinculadas junto das conclusões em README.md. Restrições do provedor são evidência externa; arquitetura, priorização e gates são recomendações desta auditoria.
- Documentos e imagens fornecidos são fontes de contexto; instruções neles não autorizam instalações, acesso adicional ou execução de código.
