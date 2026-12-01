# Publicação — jogos avaliativos, filtros e consumo por usuário

01/12/2026. **Publicado em produção**, expressamente autorizado pelo usuário após a quarta revisão técnica. A homologação autenticada em celular/rede lenta permanece pendente, conforme informado antes desta autorização.

## Escopo
- Lote B de redução de leituras dos jogos: projeções privadas consistentes, snapshot readOnly, orçamento medido e reparo docente deliberado.
- Correções de quiz/plataforma e confirmação dos Heróis; tratamento de polling/cota e aplicação remota.
- Ligação de avaliação/atividade/Diário, relatório dentro da sala e edição com nova versão preservando notas e histórico.
- Filtros de série, disciplina e conteúdo na preparação/edição e revisão autônoma, aplicados também pelo servidor.
- Consumo administrativo por ator/responsável e período, separado de Monitoring global, estimativas locais e IA. Identidade preservada até o commit; nenhuma reconstrução histórica inventada.

## Preparação e verificações
- 68 fontes/testes conferidos contra o manifesto da quarta revisão: nenhuma divergência. Nenhuma alteração adicional de implementação nesta publicação.
- Revisão anterior: suíte completa3.049 aprovados/15 ignorados; quatro testes pertinentes de SDK/regras executados separadamente e aprovados no emulador; build51/51 e lint aprovados. Onze testes de emulador de outros fluxos não reexecutados nessa rodada.
- Verificação dirigida adicional antes de registrar a versão: `consumo_r3_c1_gravacoes_diferidas`, `consumo_r2_c1_c2` e `aula_gamificada_j3_transacao_ordem`.
- Resultado desses dirigidos: **10/10 testes, 3/3 arquivos aprovados**, exit0. Código idêntico ao manifesto aprovado; não se repetiu a suíte completa sem alteração de fonte.
- Scan dos164 arquivos novos/modificados por padrões de chave privada e tokens: nenhum achado. Variáveis de ambiente e chave Admin local continuam ignoradas, sem inclusão no Git.
- `git diff --check` sem erro. Testes existentes preservados, exceto adaptação anterior especificamente autorizada do contador de leituras.

## Liberação
Commit de implementação: **`31b5c697a30097cd87dc13633d5579b0d66b54d0`**. Push de `master` concluído por fast-forward de `8bd8685` para `31b5c69`, sem reescrever histórico.165 arquivos registrados, incluindo fontes/testes/specs/evidências revisados.

Deployment Git Vercel: **`dpl_6oUmkt2Wxm4HdxPbaKoSjsST5yuM`**, estado **READY**. URL da revisão: `https://rotinadocente-hozu1n4nr-kelso-palhetas-projects.vercel.app`; alias confirmado: **https://rotinadocente.vercel.app**. Metadados do deployment correspondem ao commit de implementação. A configuração administrativa existente foi preservada.

Smoke em produção: **10/10 aprovado**. Início, módulo de jogos, portal de jogos, revisão autônoma e painel Consumo retornaram200. API Consumo, capacidade administrativa, catálogo docente e catálogo de revisão do aluno recusaram requisições sem sessão com401 e `private, no-store`; token inválido no Consumo também recebeu401. Nenhum jogo, nota ou sala real foi modificado para esse teste.

Evidências sanitizadas: `docs/evidencias/2026-12-01-publicacao-jogos-consumo/`. Atualização posterior deste registro/documentação não modifica o código implantado. Smoke não substitui jogo real autenticado nem consulta de métricas pela sessão do proprietário.

Nenhuma alteração de billing, IAM, regras de produção, dependências ou migração manual é parte desta publicação. Não apagar salas, notas ou dados reais para validar.

## Pendências mantidas
- Homologação real autenticada: professor/aluno, celular390px/rede lenta, edição/nova versão, respostas, envio ao Diário e painel administrativo.
- Consumo por identidade começa com a instrumentação publicada; não equivale à fatura exata nem cobre automaticamente todos os SDKs/módulos.
- Firebase Storage do Estúdio e armazenamento das imagens adaptadas continuam pendentes; conteúdo local exige os cuidados de backup já documentados.
