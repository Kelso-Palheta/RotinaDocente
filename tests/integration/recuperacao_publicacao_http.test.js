import { beforeEach, expect, it, vi } from 'vitest';
const m=vi.hoisted(()=>({verify:vi.fn(),executar:vi.fn()}));
vi.mock('firebase-admin/auth',()=>({getAuth:()=>({verifyIdToken:m.verify})}));
vi.mock('../../frontend/node_modules/firebase-admin/lib/esm/auth/index.js',()=>({getAuth:()=>({verifyIdToken:m.verify})}));
vi.mock('@/lib/firebase-admin',()=>({getAdminApp:()=>({})}));
vi.mock('@/infraestrutura/diario/publicacaoRecuperacaoServidor',()=>({criarPublicacaoRecuperacaoServidor:()=>({executar:m.executar})}));
import { POST } from '@/app/api/recuperacao/publicacao/route';
const req=(headers={},body={acao:'previa',conjuntoId:'c'})=>new Request('https://app.test/api/recuperacao/publicacao',{method:'POST',headers:{origin:'https://app.test','content-type':'application/json',...headers},body:JSON.stringify(body)});
beforeEach(()=>{vi.clearAllMocks();m.verify.mockResolvedValue({uid:'p'});m.executar.mockResolvedValue({alunos:[],hash:'h'});});
it('exige Bearer e origem e verifica revogação; aluno cookie não autoriza',async()=>{
 expect((await POST(req())).status).toBe(401);expect(m.executar).not.toHaveBeenCalled();
 expect((await POST(req({authorization:'Bearer token',origin:'https://outro.test'}))).status).toBe(403);
 m.verify.mockRejectedValueOnce(Error('revogado'));expect((await POST(req({authorization:'Bearer token'}))).status).toBe(401);
});
it('UID verificado é a identidade e corpo não escolhe outra conta',async()=>{const r=await POST(req({authorization:'Bearer token'},{acao:'previa',conjuntoId:'c',uid:'outro'}));expect(r.status).toBe(200);expect(m.verify).toHaveBeenCalledWith('token',true);expect(m.executar).toHaveBeenCalledWith('p',expect.objectContaining({conjuntoId:'c'}));expect(r.headers.get('Cache-Control')).toContain('no-store');});
it('corpo excessivo e falha de infraestrutura não publicam',async()=>{expect((await POST(req({authorization:'Bearer token','content-length':'50000'}))).status).toBe(413);expect(m.executar).not.toHaveBeenCalled();m.executar.mockRejectedValue(Error('segredo interno'));const r=await POST(req({authorization:'Bearer token'}));expect(r.status).toBe(500);expect(await r.text()).not.toContain('segredo interno');});
it('conflito mantém status para exigir nova prévia',async()=>{m.executar.mockRejectedValue(Object.assign(Error('Confira de novo'),{status:409}));expect((await POST(req({authorization:'Bearer token'}))).status).toBe(409);});
