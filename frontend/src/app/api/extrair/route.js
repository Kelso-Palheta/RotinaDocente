/**
 * Rota HTTP POST /api/extrair
 * Contrato estrito ativo (IA-03 B3.3a): exige `revisaoArquivo` válida (`exigirRevisaoArquivo: true`)
 * antes de acionar `extractTextOnly`. Na transição histórica B2.2 mantinha default false até a conclusão
 * do inventário de consumidores B3; agora recusa qualquer pedido sem declaração criptográfica de página.
 */
import { criarHandlerExtrair } from '@/infraestrutura/ai/handlerExtrairOCR';

export const POST = criarHandlerExtrair({ exigirRevisaoArquivo: true });
