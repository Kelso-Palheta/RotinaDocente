import { it, expect, vi, beforeEach } from 'vitest';
const f=vi.hoisted(()=>({leituras:[],privado:null,legado:null,falhar:false,vinculo:true}));
vi.mock('@/lib/aluno/session',()=>({getSessionFromRequest:()=>({loginKey:'lk',nome:'Ana'})}));
vi.mock('@/lib/firebase-admin',()=>({getAdminDb:()=>({
 doc:path=>({get:async()=>{
  f.leituras.push(path);
  if(path.includes('/vinculos/'))return{exists:f.vinculo,data:()=>({professorUid:'p',turmaId:'t',alunoId:'a'})};
  if(path.startsWith('professores/p/notasAluno/')){if(f.falhar)throw Error('indisponível');return{exists:!!f.privado,data:()=>f.privado};}
  if(path==='notasAluno/p_t_a')return{exists:!!f.legado,data:()=>f.legado};
  return{exists:false};
 }}),
 collection:()=>({where(){return this;},get:async()=>({docs:[]})}),
})}));
import { GET } from '@/app/api/aluno/boletim/route';
beforeEach(()=>Object.assign(f,{leituras:[],privado:null,legado:null,falhar:false,vinculo:true}));
const req=()=>new Request('http://localhost/api/aluno/boletim?professorUid=p&turmaId=t&alunoId=a');
it('privado parcial prevalece sobre legado sem perder outro período',async()=>{
 f.privado={bimestres:{1:{notas:{a:{x:0}}}}};f.legado={bimestres:{1:{notas:{a:{x:8},b:{x:9}}},2:{notas:{a:{x:7}}}}};
 const r=await GET(req());const d=await r.json();
 expect(d.notas.bimestres).toEqual({1:{notas:{a:{x:0}}},2:{notas:{a:{x:7}}}});
 expect(f.leituras[1]).toMatch(/^professores\/p\/notasAluno\//);
});
it('privado anual completo dispensa leitura legada',async()=>{
 f.privado={publicacaoCompleta:true,bimestres:{},recuperacao:{}};
 expect((await(await GET(req())).json()).notas.bimestres).toEqual({});
 expect(f.leituras).not.toContain('notasAluno/p_t_a');
});
it('erro privado não libera resposta legada silenciosa',async()=>{
 f.falhar=true;f.legado={bimestres:{1:{notas:{a:{x:9}}}}};vi.spyOn(console,'warn').mockImplementation(()=>{});
 const d=await(await GET(req())).json();expect(d.falhas.notas).toBe(true);expect(d.notas).toEqual({});
 expect(f.leituras).not.toContain('notasAluno/p_t_a');vi.restoreAllMocks();
});
it('vínculo inválido bloqueia ambas as coleções de notas',async()=>{
 f.vinculo=false;expect((await GET(req())).status).toBe(403);expect(f.leituras).toEqual(['alunoLogin/lk/vinculos/p']);
});
