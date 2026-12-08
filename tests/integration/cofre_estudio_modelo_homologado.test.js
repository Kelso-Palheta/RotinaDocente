import {it,expect,vi,beforeEach} from 'vitest';
const m=vi.hoisted(()=>({resolver:vi.fn()}));
vi.mock('@/infraestrutura/ai/cofre/resolverConfiguracaoCofreIA',()=>({resolverConfiguracaoCofreIA:m.resolver}));
import {criarHandlerApresentacoes} from '../../frontend/src/infraestrutura/apresentacoes/http';
const cfg={provider:'gemini',apiKey:'sintetica-do-servidor',model:'gemini-3.6-flash'};
const req=model=>new Request('https://rotinadocente.com.br/api/apresentacoes/gerar',{method:'POST',headers:{origin:'https://rotinadocente.com.br','x-user-ai-vault-version':'8c8bb848-a4fb-4f31-8013-4f4db05e21b0','x-user-ai-model':model},body:'{}'});
beforeEach(()=>{vi.clearAllMocks();m.resolver.mockResolvedValue(cfg);});
it('aplica modelo gratuito homologado sem mudar credencial ou registro do cofre',async()=>{
 const gerar=vi.fn(async()=>({slides:[]}));const r=await criarHandlerApresentacoes({autenticar:async()=>({tipo:'professor',uid:'A'}),service:{gerar}})(req('gemini-3.1-flash-lite'));
 expect(r.status).toBe(200);expect(gerar.mock.calls[0][2]).toEqual({...cfg,model:'gemini-3.1-flash-lite'});expect(cfg.model).toBe('gemini-3.6-flash');
});
it('rejeita modelo fora do catálogo do Estúdio sem chamar gateway',async()=>{
 const gerar=vi.fn();const r=await criarHandlerApresentacoes({autenticar:async()=>({tipo:'professor',uid:'A'}),service:{gerar}})(req('gemini-1.5-pro'));
 expect(r.status).toBe(422);expect(gerar).not.toHaveBeenCalled();
});
