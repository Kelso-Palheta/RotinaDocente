# Antigravity — corrigir primeira revisão de Apresentações V2

Continuar árvore local `/Users/kelsopalheta/Developer/RotinaDocente`. Ler AGENTS.md, specs obrigatórias, `APRESENTACOES_EVOLUCAO_V2_SPEC.md` e `docs/analises/2026-12-02-apresentacoes-v2-revisao.md`. Não publicar entrega atual.

Corrigir com testes novos RED/GREEN:

1. **S-R1 P1:** Cancelar geração aparece durante salvar, libera edição e o save antigo substitui rascunho novo. Separar tipo da operação e identidade/revisão. Cancelamento IA não pode cancelar ficticiamente save/import/export nem liberar sua proteção. Teste save deferred e edição nova; conclusão antiga não pode apagar edição/limpar sujo indevidamente.
2. **S-R2 P2:** cancelar durante obterToken pendente ainda permite fetch posterior. Controlador/identidade antes do primeiro await; revalidar cancelamento/UID/seq antes do envio. Testar zero HTTP ao cancelar antes de iniciar transporte e descarte após desmontagem/troca de conta. Não usar credencial real.
3. **S-R3 P2:** finallyA não pode desbloquearB. CancelarA→iniciarB→resolver/rejeitarA deve manterB bloqueada; terceiro clique não enviaC. Usar controller/sinal próprio; apenas operação proprietária altera busy/status. Sem retry/fallback.
4. **S-R4 P2:** comparação deve ter grupos estáveis baseados no documento completo, não nos pontos já revelados. Testar etapas1..4, retorno/repetir e ausência de revelação futura. Mesmo texto não pode migrar entre FrenteA/B.
5. **S-R5 P2:** preservar imagem/alt nos layouts quiz/sólido e subtítulo/pontos do quiz. Verificar edição→preview→player e troca/reabertura de composição, projetos antigos e exportações, mantendo notas/gabarito privados.

Reproduções em `docs/evidencias/2026-12-02-apresentacoes-v2-revisao/`: cancelamento tem3 expectativas corretas falhando; layouts afirmam sintomas. Preservar evidência e escrever testes novos de aceite em tests/, sem alterar testes antigos sem autorização específica.

Completar captura em viewport **real390**, também768/desktop, registrando innerWidth/document.scrollWidth/medidas do palco. Recorte de imagem maior não vale como teste responsivo. Conferir16:9 para conteúdo curto desktop sem cortar conteúdo longo/controles/mídia ou reduzir fonte até ficar ilegível. Registrar bundle antes/depois na mesma configuração; somente medida posterior não prova delta.

Rodar novos/dirigidos/antigos, suíte completa, build, lint dos alterados e diffcheck. Manter baseline21/21 de testes/regras/package intacto. Não alterar dependências, jogos, notas, Storage ou outros módulos; sem chave privada, API real automática, banco de produção, commit/push/deploy. Atualizar specs, TASKS, conclusão e evidências com contagens/capturas/limitações e roteiro real Gemini separado. Entregar localmente para segunda revisão independente.
