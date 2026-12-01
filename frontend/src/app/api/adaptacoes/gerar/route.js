import { criarHandlerAdaptacoesGerar } from '@/infraestrutura/ai/handlersGeracaoRevisadaIA';

// Contrato B2.1 ativado: POST /api/adaptacoes/gerar opera exclusivamente sobre campos textuais e apoios B1,
// exigindo declaração de revisão vinculada ao snapshot canônico antes de qualquer chamada externa.
export const POST = criarHandlerAdaptacoesGerar({ exigirRevisaoConteudo: true });
