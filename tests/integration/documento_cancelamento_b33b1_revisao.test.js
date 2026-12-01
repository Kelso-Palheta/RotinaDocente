import { afterEach, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ extrair: vi.fn() }));
vi.mock('@/infraestrutura/ai/acessoDocenteIA', () => ({
 autenticarDocenteIA: async () => ({ autenticado: true, uid: 'prof-ficticio' }),
 respostaJsonPrivadaIA: (data, status=200) => Response.json(data, { status, headers: { 'cache-control': 'private, no-store' } }),
}));
vi.mock('@/utils/atividades/documentExtractor', () => ({ extractTextFromDocument: mocks.extrair }));
import { POST } from '@/app/api/adaptacoes/extrair-documento/route';
afterEach(() => { vi.restoreAllMocks(); vi.clearAllMocks(); });
it('upload cancelado durante parsing multipart não inicia extração e retorna cancelamento', async () => {
 const controller = new AbortController();
 const fd = new FormData(); fd.append('file', new File(['Texto ficticio'], 'ficticio.txt', { type: 'text/plain' }));
 const req = new Request('http://localhost/api/adaptacoes/extrair-documento', { method: 'POST', body: fd, signal: controller.signal });
 const formDataOriginal = Request.prototype.formData;
 vi.spyOn(Request.prototype, 'formData').mockImplementation(async function() {
   const parsed = await formDataOriginal.call(this);
   controller.abort();
   return parsed;
 });
 mocks.extrair.mockResolvedValue({ texto: 'Texto ficticio', tipo: 'txt' });
 const response = await POST(req);
 expect(mocks.extrair).not.toHaveBeenCalled();
 expect(response.status).toBe(499);
});
