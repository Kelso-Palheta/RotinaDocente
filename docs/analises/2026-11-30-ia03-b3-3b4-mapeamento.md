# IA-03 B3.3b4 — Mapeamento inicial

30/11/2026. Somente inspeção e planejamento; sem código ou testes alterados, sem execução de IA.

| Fronteira atual | Evidência no código | Destino do trabalho |
| --- | --- | --- |
| Gateway genérico | `frontend/src/app/api/maritaca/route.js`: autentica e exige BYOK/orçamento, aceita messages/prompt/contents e encaminha body a callAIRaw sem declaração de revisão | B3.3b4b: contrato de revisão e projeção fechada, inventariando formatos antes de bloquear clientes |
| Correção discursiva/legada | `utils/atividades/correcaoIA.js`: monta prompt de enunciado/rubrica/material/resposta, seleciona/reduz imagens e envia ao gateway | B3.3b4b: cópia textual e pixels efetivos revisados antes do transporte; originais preservados |
| Geração docente | Mesmo utilitário: sugerirRubrica e gerarQuestoesComIA, usados em AtividadeForm | B3.3b4b: revisar entradas e manter rubricas/validação/soma atuais; não deixar um consumidor sem revisão |
| Aplicação da nota | `hooks/atividades/useEntregas.js`: após await corretor, setDoc/callback/catch/finally sem origem versionada | **B3.3b4a primeiro:** proteção do resultado por conta/recorte/entrega |
| Clientes antigos de importação | `utils/diario/importIA.js`, `importarSimuladoIA.js` ainda contêm gateway; importação local substituiu fluxos anteriores | Inventariar referências efetivas antes de alteração; não reativar nem remover automaticamente |

Orçamento atual RN-77 mede caracteres serializados, não bytes: 4000000 total, 1600000 por imagem, 4 imagens, 60000 texto e 20000 resposta. Utilitário ainda recorta material (6000/4000/8000) e resposta; b4b deve preparar a cópia efetiva antes da prévia e impedir cortes posteriores à confirmação. Não importar o limite de 256 KiB dos agentes para multimodal sem avaliar compatibilidade.

Esta inspeção não certifica segurança/LGPD do gateway nem prova incidente no salvamento. B3.3b4a tem spec/plano/repasse próprios; b4b precisa contrato detalhado de texto/imagem, seleção do lote versus chamadas por questão e preservação de notas antes de implementar. B3.3b3b permanece aprovado no seu escopo; gate fechado.
