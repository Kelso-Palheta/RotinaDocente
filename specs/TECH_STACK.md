# ⚙️ Tech Stack & Dependências Travadas — Rotina Docente

## 1. Runtime & Frameworks
- **Runtime:** Node.js `>= 18.x`
- **Framework Web:** Next.js `14.x` (App Router)
- **Biblioteca de UI:** React `18.x`
- **Estilização:** TailwindCSS `3.x` + CSS Variables (Design Tokens `simuladoapp.com.br`)
- **Ícones:** Lucide React
- **Animações:** Framer Motion

---

## 2. Backend, Autenticação e Banco de Dados
- **BaaS (Backend as a Service):** Firebase
- **Autenticação:** Firebase Auth (Google OAuth + Email/Password)
- **Banco de Dados:** Cloud Firestore (NoSQL em tempo real)

---

## 3. Inteligência Artificial & LLMs
- **Provedor Principal:** Maritaca AI / Gemini API
- **Modelo Oficial Obrigatório:** `sabiazinho-4`
- **Protocolo:** Integração via `fetch` nativo com streaming e structured output (JSON).

---

## 4. Manipulação de Arquivos e Documentos
- **Extração de Texto:** `pdfjs-dist` (PDF), `mammoth` (DOCX), Tesseract.js (OCR de imagem com **texto impresso**), modelo de visão via rota `POST /api/extrair` (**redação manuscrita**: imagem e PDF escaneado — RN-47).
- **Geração de Relatórios:** `jspdf` + `jspdf-autotable`.
- **Datas & Calendário:** `date-fns` com `pt-BR`.

## Runtime Vercel e Firebase Admin Auth (05/11/2026)

O projeto usa Node 24.x na Vercel. Firebase Admin 14.4.0 depende de jwks-rsa 4.1.0/jose 6.2.10; o carregamento CommonJS do SDK exige `require(esm)`. A Vercel desabilita esse suporte por padrão, inclusive em Node 24. Configurar `NODE_OPTIONS=--experimental-require-module` em Production e Preview, conforme a documentação oficial, e criar novo deploy. Preservar opções existentes se essa variável já estiver configurada. Não substituir verificação/revogação do SDK, não fazer downgrade de segurança e não tornar a API pública para esconder falha de inicialização.

Fonte: https://vercel.com/docs/functions/runtimes/node-js/advanced-node-configuration#experimental-nodejs-require-of-es-module . Problema upstream: https://github.com/firebase/firebase-admin-node/issues/3181 . Regressão real de carregamento: `tests/contract/revisao_runtime_sdk.test.js`.
# Estúdio Pedagógico — pacote incorporado (26/11/2026)

Implementação atual usa Next 16.4.6 e React 19.2.4 do lockfile de segurança (as referências históricas abaixo não descrevem essas versões). Editor `@excalidraw/excalidraw` fixado em 0.18.1, somente client-side e sob demanda. Fontes locais e avisos em `frontend/public/excalidraw/`. Overrides de segurança registrados no package.json/lockfile: nanoid 3.3.18, nanoid 5.1.16 no conversor Mermaid, lodash-es 4.18.1 e KaTeX 0.18.2 no conversor. Sem uso de IA/Mermaid no MVP. Persistência privada via Firebase Admin/Storage com Sharp na validação de imagens; sem dependência do serviço hospedado Excalidraw.com.
## Estúdio de Apresentações — expansão local (26/11/2026)

- Reutiliza Next/React, Motion, autenticação/BYOK e jsPDF existentes.
- Novas dependências fixadas: `three@0.187.0`, `pptxgenjs@4.0.1`, `docx@9.16.0`, `jszip@3.10.1`. Exportadores e WebGL carregados sob demanda.
- Testes IndexedDB: `fake-indexeddb@6.2.8`, somente desenvolvimento.
- Override restrito `pptxgenjs → image-size@2.1.0`; auditoria e avisos em `docs/licencas/apresentacoes/`.
- Gemini nativo sem SDK adicional/fallback: texto `gemini-3.1-flash-lite` por padrão (`gemini-3.8-flash` opcional), voz `gemini-2.5-flash-preview-tts`. Confirmar disponibilidade e projeto Free no AI Studio; API key não comprova faturamento.
- Persistência desta expansão: IndexedDB local por UID. Nenhum bucket, serviço pago ou publicação ativado.


## Segurança V3 (26/11/2026)
Versões resolvidas após correção: Next/eslint-config-next16.4.6, Firebase12.19.0, Firebase Admin14.5.1, PDF.js6.5.438, DOMPurify3.5.0, Tiptap3.35.0, Sharp0.35.5, Zod4.6.7, gRPC1.14.7, PostCSS8.5.23, Vitest4.1.12. SheetJS0.20.3 vem do tarball oficial com integridade no lockfile; happy-dom removido porque o runner usa jsdom. Preservados React19.2.4 e overrides anteriores necessários.

Registro de alunos usa BFF Next/Firebase Admin existente, sem novo serviço. Índice privado por UID, transações, páginas200 e hashes de identidade existentes. Nenhuma migração em massa ou ativação de billing/Storage. Regras locais incluem exclusão do índice server-only da permissão recursiva de escrita do proprietário. Java portátil em /tmp é ferramenta local de validação do emulador, não dependência/runtime do produto.
