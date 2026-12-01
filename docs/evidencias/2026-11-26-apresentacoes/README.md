# Evidências — Estúdio de Apresentações

26/11/2026. Dados sintéticos, sem chamada real Gemini ou Storage.

- UI desktop/celular: capturas PNG nesta pasta; `navegador.json` registra resultado.
- Exportações reais do navegador: pasta `exportacoes/`; PDF renderizado e inspecionado em `previa-pdf.png`.
- Suíte geral: 2.259 aprovados, 10 ignorados preexistentes; regressões novas e ajuste final de mídia: 43 aprovados. Logs distintos preservam o momento de cada execução.
- Lint: zero erros, avisos documentados; build final aprovado.
- Autenticação real sem sessão: HTTP 401. Contexto da captura usou fixture docente sintética, removida antes do build final.
- Auditoria npm: 63 entradas preexistentes; nenhum novo pacote assinalado após override de image-size.

Relatório: `../../analises/2026-11-26-presentation-studio-entrega.md`. Sem commit/push/publicação.
