import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST as postExtrairPadrao } from '../../frontend/src/app/api/extrair/route';
import { criarHandlerExtrair } from '../../frontend/src/infraestrutura/ai/handlerExtrairOCR';
import { enviarPaginasRevisadasParaOCR } from '../../frontend/src/aplicacao/ai/orquestradorOCRRevisado';
import {
  construirPedidoOCRRevisado,
  criarSessaoRevisaoArquivo,
  definirConfirmacaoPagina,
} from '../../frontend/src/dominio/ai/revisaoArquivoIA';

const mocks = vi.hoisted(() => ({
  autenticarDocenteIA: vi.fn(),
  extractTextOnly: vi.fn(),
  extractUserAIConfigFromHeaders: vi.fn(),
}));

vi.mock('@/infraestrutura/ai/acessoDocenteIA', async () => {
  const { NextResponse } = await import('next/server');
  return {
    autenticarDocenteIA: mocks.autenticarDocenteIA,
    respostaJsonPrivadaIA: (data, status = 200) =>
      NextResponse.json(data, {
        status,
        headers: {
          'Cache-Control': 'private, no-store',
          'X-Content-Type-Options': 'nosniff',
        },
      }),
  };
});

vi.mock('@/lib/redacao/ai-provider', () => ({
  extractTextOnly: mocks.extractTextOnly,
}));

vi.mock('@/lib/ai-provider-central', () => ({
  extractUserAIConfigFromHeaders: mocks.extractUserAIConfigFromHeaders,
}));

function criarRequisicaoJSON(body) {
  return new Request('http://localhost/api/extrair', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-AI-Provider': 'gemini',
      'X-AI-Key': 'fake-key-test',
    },
    body: JSON.stringify(body),
  });
}


it('texto motivador revisado mantém transcrição de documento, não a de redação manuscrita', async () => {
 const executarOCR=vi.fn(async()=> 'Texto motivador');
 const handler=criarHandlerExtrair({
   exigirRevisaoArquivo:true,
   autenticarDocente:async()=>({autenticado:true}),
   extrairConfigUsuario:()=>({provider:'gemini',apiKey:'ficticia'}),
   executarOCR,
 });
 const pedido=construirPedidoOCRRevisado({imageBase64:'QklUTUFQ',mediaType:'image/jpeg',finalidade:'motivador',numeroPagina:1,totalPaginasVisao:1,quantidadeCoberturas:0,confirmadoPeloDocente:true});
 const response=await handler(criarRequisicaoJSON(pedido));
 expect(response.status).toBe(200);
 expect(executarOCR).toHaveBeenCalledWith(pedido.imageBase64,'image/jpeg',{provider:'gemini',apiKey:'ficticia'},{finalidade:'documento'});
});
