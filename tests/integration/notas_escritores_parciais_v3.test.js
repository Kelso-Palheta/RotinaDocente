import { it, expect, vi, beforeEach, afterEach } from 'vitest';
const f=vi.hoisted(()=>({gravacoes:[],diario:null}));
vi.mock('@/lib/firebase',()=>({db:{}}));
vi.mock('../../frontend/node_modules/firebase/firestore/dist/index.mjs',()=>({
 doc:(_db,...p)=>p.join('/'),collection:vi.fn(),query:vi.fn(),where:vi.fn(),getDocs:vi.fn(),deleteDoc:vi.fn(),runTransaction:vi.fn(),writeBatch:vi.fn(),
 serverTimestamp:()=> 'agora',
 getDoc:async path=>({exists:()=>path==='professores/p/turmas/data',data:()=>f.diario}),
 setDoc:async(path,dados,opcoes)=>{f.gravacoes.push({path,dados,opcoes});},
}));
import { syncSingleNotasAluno } from '@/lib/firebase-atividades';
import { POST } from '@/app/api/integracao/simulado/route';
beforeEach(()=>{f.gravacoes=[];f.diario={turmas:[{id:'t',nome:'301',alunos:[{id:'a',nome:'Ana'}],bimestres:{1:{atividades:[{id:'x',nome:'Pesquisa',max:5}],config:{simuladoMaxLanca:5},notas:{a:{x:7},colega:{x:9}}},2:{notas:{a:{x:8}}}}}]};});
afterEach(()=>vi.unstubAllEnvs());
it('sincronização individual substitui só o período enviado, preservando outros privados e legado',async()=>{
 await syncSingleNotasAluno('p','t','a',{1:{atividades:[],notas:{a:{x:0},colega:{x:9}}}});
 const {path,dados,opcoes}=f.gravacoes[0];
 expect(path).toMatch(/^professores\/p\/notasAluno\/v2_/);
 expect(opcoes.mergeFields).toContain('bimestres.1');expect(opcoes.mergeFields).not.toContain('bimestres');
 expect(dados).not.toHaveProperty('bimestresCompletos');expect(dados.bimestres[1].notas).toEqual({a:{x:0}});
 // Aplicação da máscara no estado remoto mantém o período que não foi enviado.
 const remoto={bimestres:{1:{notas:{a:{x:4}}},2:{notas:{a:{x:8}}}}};
 for(const campo of opcoes.mergeFields){const [raiz,chave]=campo.split('.');if(chave)remoto[raiz][chave]=dados[raiz][chave];else remoto[raiz]=dados[raiz];}
 expect(remoto.bimestres[2].notas.a.x).toBe(8);
});
it('primeiro simulado usa bimestre canônico completo, preserva atividades/config/notas e não escreve global',async()=>{
 vi.stubEnv('DIARIO_INTEGRATION_TOKEN','teste');
 const r=await POST(new Request('http://localhost/api/integracao/simulado',{method:'POST',headers:{authorization:'Bearer teste','content-type':'application/json'},body:JSON.stringify({professor_uid:'p',aluno_nome:'Ana',bimestre:1,pontuacao_porcentagem:0})}));
 expect(r.status).toBe(200);
 const nota=f.gravacoes.find(x=>x.path.includes('/notasAluno/'));expect(nota).toBeTruthy();
 expect(nota.dados.bimestres[1]).toEqual({atividades:[{id:'x',nome:'Pesquisa',max:5}],config:{simuladoMaxLanca:5},notas:{a:{x:7,simulado:0}}});
 expect(nota.opcoes.mergeFields).toContain('bimestres.1');expect(nota.opcoes.mergeFields).not.toContain('bimestres');
 expect(f.gravacoes.some(x=>x.path.startsWith('notasAluno/'))).toBe(false);
});
