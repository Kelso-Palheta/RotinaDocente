# Domínio público e conexão IA entre abas

## Aceite
- Links compartilháveis do Portal e atividades usam https://rotinadocente.com.br. Rotas internas de formulários permanecem relativas, preservando IDs, login e contexto.
- Uma nova aba autenticada na mesma conta e origem recupera a conexão de outra aba conectada. Nenhuma transferência entre origens, contas Firebase/Django distintas ou sessões anônimas.
- Segredo continua em sessionStorage por aba. Nunca gravar chave em localStorage, Firestore, URL ou logs. Canal entre abas transporta somente configuração cifrada com ECDH P-256/AES-GCM e nonce de solicitação; chaves efêmeras em memória.
- A identidade provém exclusivamente do contexto autenticado existente. Revalidar identidade, ciclo de vida e revisão de revogação depois de cada operação assíncrona. Canal de mesma origem não protege contra scripts maliciosos executados nessa origem (XSS).
- localStorage guarda somente revisão aleatória por conta, para invalidar também abas suspensas após desconectar/sair. Revisão removida também invalida configurações versionadas. Indisponibilidade de canal/criptografia não expõe segredo nem quebra conexão manual da aba. Se o armazenamento dos metadados de revogação estiver bloqueado, negar salvamento com mensagem fixa, sem gravar uma chave que escaparia da revogação. Configurações antigas sem revisão exigem reconexão explícita.
- Desconectar/sair revoga conexão nas demais abas; respostas em voo não restauram configuração revogada. Troca de conta encerra ponte anterior. Atualização de configuração avisa abas para recuperar versão atual, sem transmitir segredo em eventos.
- Ao fechar todas as abas, reconexão manual permanece necessária. Não importar automaticamente configurações globais/remotas nem dados de outro domínio.

## Verificação
Novos testes de ponte com WebCrypto real/canal simulado: mesma conta, conta distinta/anônima, mensagem cifrada, resposta tardia após logout/revogação, indisponibilidade e adulteração. Regressão de geração de links e cópia individual/lote. Preservar testes existentes; suíte completa e build antes de publicar.

Se o navegador permitir leitura dos metadados, mas bloquear tanto escrita quanto remoção, remover a chave local e apresentar instrução para fechar as outras abas. Não declarar desconexão global bem-sucedida; manter logout funcional. O modal captura a falha e o estado da conexão reflete a remoção local mesmo nesse caso.

## Bloqueio de validação descoberto no ambiente remoto
A suíte revelou no leitor Word RN-40 que File.arrayBuffer de tamanho incompatível com File.size pode incluir um DOCX anterior em um buffer compartilhado. Antes do parser, rejeitar esse desacordo com a mensagem amigável existente. Buffer/Uint8Array/ArrayBuffer diretos preservam comportamento e DOCX válido com tamanho correto continua aceito. Novo teste determinístico; preservar teste de integração existente.

## Evidências de validação — 2026-12-08
- Suíte completa: 723 arquivos aprovados, 17 ignorados; 3.328 testes aprovados, 28 ignorados, zero falhas (379,20 s). Nenhuma asserção ou limite de tempo enfraquecido.
- Vercel: testes com NODE_ENV=test em cópia temporária chamada RotinaDocente, para preservar o contrato antigo que exige esse nome; mesmas fontes, testes e dependências. Build executado no diretório original da Vercel, pelo comando npm run build (webpack); 57/57 páginas geradas, deployment Ready.
- Prévia validada: https://rotinadocente-rg0xgfs3s-kelso-palhetas-projects.vercel.app (dpl_4pfJAAfD3fH5v6TTqMGqUNUDZvaU). Auxiliar temporário removido; configuração global de produção preservada (master, framework Next.js, buildCommand padrão).
- Lint completo: zero erros e 27 avisos existentes. Lint final dos arquivos alterados: zero erros e um aviso anterior do modal.
- Chrome com código real e dados sintéticos: segunda aba recuperou conexão; namespace Django não recebeu chave Firebase; desconectar invalidou as duas abas. Zero chamadas reais a provedores de IA, zero alterações em dados de produção.
- Revisão independente aprovada após reforçar leitura síncrona dos headers, revogação com storage bloqueado, aviso de remoção parcial e integridade do buffer Word.
- Única alteração de teste existente: movimentação da limpeza de armazenamento explicitamente autorizada pelo usuário; cenários e asserções preservados.
