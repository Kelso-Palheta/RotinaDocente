import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { api } from '@/lib/api-client';
import { registrarContaDjangoIA, encerrarContaIA } from '@/infraestrutura/ai/sessaoClienteIA';
import { AIConfigContaRepository } from '@/infraestrutura/ai/AIConfigContaRepository';
import { AIConfig } from '@/dominio/ai/AIConfig';
vi.mock('@/utils/atividades/documentExtractor', () => ({ extractTextFromDocument: vi.fn(async () => ({texto:'ANA SILVA\nJOAO SOUZA'})) }));
import { extractTextFromDocument } from '@/utils/atividades/documentExtractor';
import { importarViaIA } from '@/utils/diario/importIA';
beforeEach(() => {
 const mem = new Map();
 vi.stubGlobal('sessionStorage', { getItem: k => mem.get(k) || null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) });
 vi.spyOn(api, 'getTokens').mockReturnValue({ access: 'token-docente-teste', refresh: null });
 registrarContaDjangoIA('prof-import-pdf', 'token-docente-teste');
 new AIConfigContaRepository().salvarLocal(new AIConfig({ provider: 'gemini', apiKey: 'chave-sintetica', model: 'gemini-teste' }), 'django:prof-import-pdf');
});
afterEach(() => { encerrarContaIA(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
it('importa alunos usando texto extraído do PDF, sem enviar binário base64 como texto', async () => {
 const file = {name:'lista.pdf',arrayBuffer:vi.fn(async () => new ArrayBuffer(5))};
 const fetch = vi.fn(async () => new Response(JSON.stringify({choices:[{message:{content:'{"alunos":["ANA SILVA","JOAO SOUZA"]}'}}]})));
 vi.stubGlobal('fetch',fetch);
 expect(await importarViaIA(file)).toEqual(['ANA SILVA','JOAO SOUZA']);
 expect(extractTextFromDocument).toHaveBeenCalledWith(file);
 const payload = JSON.parse(fetch.mock.calls[0][1].body);
 expect(JSON.stringify(payload.messages)).toContain('ANA SILVA');
 expect(JSON.stringify(payload.messages)).not.toMatch(/Decodifique mentalmente|Base64:/);
 expect(payload.model).toBeUndefined();
 expect(payload.response_format).toEqual({type:'json_object'});
});
