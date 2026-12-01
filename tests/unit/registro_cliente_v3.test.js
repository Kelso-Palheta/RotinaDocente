import { it, expect, vi, beforeEach, afterEach } from 'vitest';
const f=vi.hoisted(()=>({auth:{currentUser:null}}));
vi.mock('@/lib/firebase',()=>({auth:f.auth}));
import { resolverAcessoAluno } from '@/infraestrutura/alunos/registroCliente';
beforeEach(()=>{f.auth.currentUser={uid:'p',getIdToken:async()=> 'token'};});
afterEach(()=>vi.unstubAllGlobals());
it('usa somente Bearer atual e contexto, sem nome/nascimento no corpo',async()=>{
 const fetchMock=vi.fn(async()=>({ok:true,json:async()=>({login:'ana1503',loginKey:'hash'})}));vi.stubGlobal('fetch',fetchMock);
 expect(await resolverAcessoAluno('p',{turmaId:'t',alunoId:'a'})).toMatchObject({login:'ana1503'});
 const [url,options]=fetchMock.mock.calls[0];expect(url).toBe('/api/alunos/acessos');
 expect(options.headers.Authorization).toBe('Bearer token');expect(JSON.parse(options.body)).toEqual({acao:'resolver',turmaId:'t',alunoId:'a'});
});
it('não permite chamar outro UID nem devolve resposta tardia após trocar de conta',async()=>{
 const fetchMock=vi.fn(async()=>{f.auth.currentUser={uid:'outra'};return{ok:true,json:async()=>({login:'privado'})};});vi.stubGlobal('fetch',fetchMock);
 await expect(resolverAcessoAluno('outra',{turmaId:'t',alunoId:'a'})).rejects.toThrow(/sessão|conta/i);expect(fetchMock).not.toHaveBeenCalled();
 await expect(resolverAcessoAluno('p',{turmaId:'t',alunoId:'a'})).rejects.toThrow(/sessão|conta/i);
});
