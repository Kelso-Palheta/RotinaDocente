import {it,expect,vi,beforeEach,afterEach} from 'vitest';
const m=vi.hoisted(()=>({conta:'firebase:A',epoch:1,headers:vi.fn()}));
vi.mock('@/utils/aiHeaders',()=>({obterHeadersAutenticadosIA:m.headers}));
vi.mock('@/infraestrutura/ai/sessaoClienteIA',()=>({obterContaAtualIA:()=>m.conta,obterVersaoSessaoIA:()=>m.epoch}));
import {executarOperacaoCofreIA} from '../../frontend/src/infraestrutura/ai/transporteClienteCofre';
beforeEach(()=>{m.conta='firebase:A';m.epoch=1;m.headers.mockResolvedValue({authorization:'Bearer sintético','x-user-ai-auth-provider':'firebase','x-user-ai-key':'nao-propagar','x-user-ai-vault-version':'nao-propagar'});});
afterEach(()=>vi.unstubAllGlobals());
it('controle de cofre envia só autenticação e corpo explícito, nunca chave antiga em headers',async()=>{
 const fetchMock=vi.fn(async()=>Response.json({config:null}));vi.stubGlobal('fetch',fetchMock);expect(await executarOperacaoCofreIA('firebase:A',{operacao:'consultar'})).toEqual({config:null});
 const [url,op]=fetchMock.mock.calls[0];expect(url).toBe('/api/ai/cofre');expect(op.headers).not.toHaveProperty('x-user-ai-key');expect(op.headers).not.toHaveProperty('x-user-ai-vault-version');expect(JSON.parse(op.body)).toEqual({operacao:'consultar'});
});
it('não retorna resposta tardia de sessão encerrada nem mensagem externa contendo segredo',async()=>{
 let fim;const f=vi.fn(()=>new Promise(r=>fim=r));vi.stubGlobal('fetch',f);const p=executarOperacaoCofreIA('firebase:A',{operacao:'consultar'});await vi.waitFor(()=>expect(f).toHaveBeenCalled());m.epoch++;fim(Response.json({config:null}));await expect(p).rejects.toThrow(/sessão docente mudou/);
 m.epoch++;vi.stubGlobal('fetch',vi.fn(async()=>Response.json({error:'segredo-proibido'},{status:503})));await expect(executarOperacaoCofreIA('firebase:A',{operacao:'consultar'})).rejects.toThrow('Não foi possível acessar o cofre');
});
