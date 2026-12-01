# 🏗️ Arquitetura do Sistema — SimuladoApp.Edu

## 1. Topologia da Aplicação

```mermaid
graph TD
    Client["Navegador Web (Desktop / Mobile)"]
    NextApp["Next.js App Router (frontend/src/app)"]
    AuthLayer["Firebase Authentication"]
    DataLayer["Cloud Firestore (NoSQL)"]
    LLMService["Maritalk / Gemini API (sabiazinho-4)"]
    PDFEngine["PDF-lib / jsPDF Generator"]

    Client --> NextApp
    NextApp --> AuthLayer
    NextApp --> DataLayer
    NextApp --> LLMService
    NextApp --> PDFEngine
```

---

## 2. Camadas da Aplicação (`frontend/src/`)

- **`app/` (Apresentação & Rotas):**
  - Rotas principais (`/`, `/diario`, `/calendario`, `/redacao`, `/aluno`, `/atividades`).
  - Layouts raiz com injeção de fontes (`Manrope` e `Inter`) e tokens globais.
- **`components/` (Componentes Visuais Modulares):**
  - `landing/`: Landing page de vendas e AuthModal.
  - `diario/`: TabelaNotas, Sidebar, ImportModal, ProfileModal.
  - `calendario/`: CalendarioView, Sidebar, CardAula, Modais.
  - `atividades/`: Formulários e renderizadores de questões.
- **`hooks/` (Lógica de Estado e Orquestração):**
  - `useTurmas`, `useNotas`, `useCalendarioPedagogico`.
- **`lib/` (Infraestrutura & Clientes Externos):**
  - `firebase.js`, `auth-context.js`, `maritalk.js`, geradores de PDF.
- **`utils/` (Regras de Domínio Puras & Cálculos):**
  - `calculos.js` (arredondamento, médias, soma máxima).
  - `pdfExtractor.js`, `docxExtractor.js`.

---

## 3. Padrões de Projeto Adotados
- **Optimistic UI:** Atualizações imediatas na interface com persistência assíncrona em Firestore e `localStorage`.
- **Strategy Pattern para Extração de Documentos:** Suporte polimórfico a PDF, DOCX e TXT.
- **Pure Domain Functions:** Cálculos de notas isolados de dependências de interface para garantir 100% de testabilidade.

## Calendário Pedagógico — evolução segura (RN-66)

- `src/dominio/calendario/evolucao.js`: funções puras de identidade, progresso, capacidade, distribuição, remanejamento, feriados e reconciliação. Resultado inclui pendências/conflitos explícitos; histórico não equivale a vínculo ativo.
- `src/infraestrutura/calendario/CalendarioRepository.js`: snapshot turma/ano, leitura legada compatível, transação com revalidação das leituras e controle de revisão. Lotes acima do limite seguro são recusados antes de qualquer escrita; o professor deve escolher período menor.
- `src/hooks/calendario/useCalendarioPedagogico.js`: orquestra leitura/gravação e descarta respostas de contexto anterior. Dados só entram na tela quando pertencem à turma/ano atuais.
- `src/app/calendario/page.js`: Calendário, Conteúdos e Configurações; filtros explícitos, prévias e confirmação aguardada.
- Importação de arquivo reutiliza `documentExtractor`; revisão precede salvar. Horários usam o conversor estrito e leitura real do repositório Meu Horário. APIs legadas dos conversores permanecem para compatibilidade, sem uso no novo fluxo.

### Diário seguro (RN-68)
- Domínio: `criterios`, `backupTurmas`, `evolucao`, `acompanhamento` e `aprovacao` concentram validação, migração sem redefinição, restauração, patches de desfazer, ano e publicação.
- Aplicação: `FilaPersistenciaDiario` coordena gravação sequencial, rascunho recuperável, revisão, restauração confirmada, repetição e invalidação de carregamentos desmontados. A fila não é cancelada ao sair com gravação em curso.
- Infraestrutura: `DiarioRepository` usa transação no documento canônico e compara revisão + conteúdo; migração legada só quando o canônico inexiste. `ResultadoPublicacaoRepository` mantém resumo local por conta/ano. `ContextoChamadaRepository` consulta Calendário/Meu Horário somente para sugerir.
- Apresentação: hook de persistência guardado por conta, contexto ano/arquivo, visão geral, publicação com prévia/recorte, restauração com cópia e linha do tempo. Identidade de turma e bimestre continua remontando os editores. Novas exportações bimestrais convivem com as anuais.


### Gerador seguro (RN-69)
- Domínio `atividades/acessoAluno`: projeções públicas e validação de respostas.
- Infraestrutura `atividades/acessoAluno`: autorização emitida, sessão legada, vínculo atual, leitura de entrega legada e nova; leitor injetável permite revalidação transacional.
- Infraestrutura Firebase existente: lote de atividade/acessos, retomada por ID, reconciliação de tokens, bloqueio estrutural com registros e arquivamento. Cadastros completos ficam no Diário.
- Página Atividades reutiliza `usePersistenciaDiario` e aguarda a fila antes de sincronizar; recarrega a base depois da transação para manter revisão/conteúdo consistentes.
- Interface usa sincronização explícita com prévia. Compatibilidade dos componentes antigos permanece, mas ambas as entradas da página atual desativam sincronização/publicação automáticas. Similaridade não tem efeito de gravação.
- Relatórios consultam entregas por atividade autorizada e aluno, incluindo arquivadas, em vez de buscar amplamente entregas de outros professores.

## Assistência de IA — base local, 27/11/2026

Camadas `dominio/assistencia-ia` (projeção/validação/patch), `aplicacao/assistencia-ia` (sugestão sem persistência), `infraestrutura/assistencia-ia` (HTTP/transporte) e `components/assistencia-ia` (prévia docente). Integração no editor existente, preservando salvamento e revisão dos planos. Rota produtiva bloqueada até IA-03; não há motor universal completo ou nova infraestrutura paga.

Configuração ativa de IA usa `AIConfigContaRepository` e principal explícito `sessaoClienteIA`; segredo só na sessão por conta Firebase/Django. Repositório global antigo não é consumidor ativo; remoção de segredos históricos e migração dos gateways legados permanecem pendentes. Detalhes e evidências: `docs/analises/2026-11-27-ia-universal-implementacao.md`.


## Jogos avaliativos e ciclo seguro — 30/11/2026
Regras puras em `dominio/aula-gamificada/aplicacaoAtividade.js`; orquestração transacional em `aplicacao/aula-gamificada/CicloAtividadesService.js`, delegada pelo serviço existente. Rotas autenticadas continuam no handler Aula Gamificada. Portal utiliza a resposta única do boletim e o componente AtividadeJogoCard; GerirSalaBotoes confirma reinício/arquivamento no catálogo e painel docente. Remoto utiliza os mesmos jogos, validação/pontuação/relatórios existentes e estado pessoal; não faz polling periódico do aluno após entrada bem-sucedida. Atualiza em ações, retomada/visibilidade e reconexão, preservando contenção de cota. Fluxo de notas mantém revisão/publicação/sincronização explícitas. Nenhuma nova biblioteca ou chamada de IA.

## Observabilidade de consumo — 30/11/2026
Domínio `consumo/metricas`: classificação fixa, alertas e janela diária Pacífico. Aplicação `ConsumoService`: consultas paralelas, cache60s e isolamento por dia. Infraestrutura: REST Monitoring (`document/read_ops_count`, `write_ops_count`, `delete_ops_count`; recurso `firestore.googleapis.com/Database`, banco padrão), Cloud Logging sanitizado, proxy Firebase Admin e adaptador SDK com referências nativas. Camada HTTP verifica administrador antes de carregar serviço.

Backend agrega eventos e grava em Cloud Logging após requisição (`after`), em vez de gerar documentos Firestore por operação. Identidade do cliente é getter local da sessão Firebase; operações em voo de conta antiga não são atribuídas à conta nova. LocalStorage mantém somente contagens numéricas por conta e dia; não é autoridade global e abas concorrentes podem perder incrementos. Eventos não capturados, regras, índices e retries internos permanecem cobertos somente pela referência Google. API cacheia fontes indisponíveis por até60s e não divulga erros brutos.

## Lote B — leitura de jogos ao vivo (01/12/2026)
`EstadoLeituraService` envolve o store injetado na aplicação: cache de leituras apenas durante a transação, buffer de escritas e atualização atômica das três projeções. Sem cache global de autorização. Comandos reaproveitam listas canônicas já necessárias; respostas e entradas preparadas usam deltas/resumos sem reler histórico. O store da Revisão permanece intacto.

`FirestoreStore` específico de Aula Gamificada estende o adaptador compartilhado e acrescenta `readOnly` com opção real `{readOnly:true}` do SDK. GET de sala preparada lê snapshot consistente de sala/autorização/projeção/recibo próprio; relógio/prazo recalculados no retorno. Stores injetados sem método readOnly usam seu contrato transacional de snapshot, sem escrita no escopo de leitura; produção usa obrigatoriamente o adaptador próprio.

Contenção em sala/agregado e regravação de projeções são custos explícitos. Teste de30respostas simultâneas com SDK no emulador preservou30resultados, mas exigiu119tentativas e18,5s; não demonstra latência/capacidade em produção. Jogos remotos individuais não fazem polling periódico e preservam o fluxo anterior, sem materialização comum neste lote.
