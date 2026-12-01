import { expect, it, beforeEach } from 'vitest';
import { RegistroAcessoAlunoService } from '@/aplicacao/alunos/RegistroAcessoAlunoService';
import { gerarLoginKey } from '@/utils/diario/loginAluno';
let docs,leituras,service;
beforeEach(()=>{
 docs=new Map([['professores/p/turmas/data',{turmas:[{id:'t',nome:'301',alunos:[{id:'a',nome:'Ana Exemplo',dataNascimento:'1503'}]}]}],['professores/p',{nome:'Docente'}]]);leituras=[];
 service=new RegistroAcessoAlunoService({transaction:async fn=>{
  const writes=[];const r=await fn({get:async p=>{leituras.push(p);return docs.get(p)||null;},set:(p,d)=>writes.push([p,d])});
  for(const [p,d]of writes)docs.set(p,d);return r;
 }});
});
it('só acessa candidatos globais após comprovar aluno no Diário privado',async()=>{
 await expect(service.resolver('p',{turmaId:'t',alunoId:'outro'})).rejects.toMatchObject({status:404});
 expect(leituras.some(p=>p.startsWith('alunoLogin/'))).toBe(false);expect(docs.size).toBe(2);
});
it('ignora identidade enviada no corpo, resolve e registra a identidade canônica sem alterar o Diário',async()=>{
 const antes=JSON.stringify(docs.get('professores/p/turmas/data'));
 const r=await service.registrar('p',{turmaId:'t',alunoId:'a',nome:'Nome Forjado',dataNascimento:'0000'});
 expect(r.login).toBe('ana1503');expect(r.loginKey).toBe(await gerarLoginKey('ana1503'));
 expect(docs.get(`alunoLogin/${r.loginKey}`)).toEqual({nome:'Ana Exemplo',login:'ana1503'});
 expect(docs.get(`alunoLogin/${r.loginKey}/vinculos/p`)).toMatchObject({professorUid:'p',turmaId:'t',alunoId:'a'});
 expect(JSON.stringify(docs.get('professores/p/turmas/data'))).toBe(antes);
});
it('não sobrescreve nem expõe identidade alheia, usando candidato alternativo',async()=>{
 const k=await gerarLoginKey('ana1503');docs.set(`alunoLogin/${k}`,{nome:'Ana Pessoa Privada',login:'ana1503'});
 const r=await service.registrar('p',{turmaId:'t',alunoId:'a'});
 expect(r.login).toBe('anaexemplo1503');expect(JSON.stringify(r)).not.toContain('Pessoa Privada');
 expect(docs.get(`alunoLogin/${k}`).nome).toBe('Ana Pessoa Privada');
});
it('dois candidatos ocupados falham sem gravar nem revelar nomes',async()=>{
 for(const login of ['ana1503','anaexemplo1503'])docs.set(`alunoLogin/${await gerarLoginKey(login)}`,{nome:'Identidade Privada',login});
 const antes=JSON.stringify([...docs]);
 await expect(service.registrar('p',{turmaId:'t',alunoId:'a'})).rejects.toMatchObject({status:409});
 expect(JSON.stringify([...docs])).toBe(antes);
});
it('identidade existente é imutável e preserva dados de vínculo já correto',async()=>{
 const r=await service.registrar('p',{turmaId:'t',alunoId:'a'});const base=`alunoLogin/${r.loginKey}`;
 docs.set(base,{...docs.get(base),legado:'preservado'});docs.set(`${base}/vinculos/p`,{...docs.get(`${base}/vinculos/p`),outroDado:'preservado'});
 await service.registrar('p',{turmaId:'t',alunoId:'a',preservarContexto:true,modulo:'redacao'});
 expect(docs.get(base).legado).toBe('preservado');expect(docs.get(`${base}/vinculos/p`).outroDado).toBe('preservado');
});
it('redação não transfere vínculo de contexto diferente',async()=>{
 const r=await service.registrar('p',{turmaId:'t',alunoId:'a'});const p=`alunoLogin/${r.loginKey}/vinculos/p`;
 docs.set(p,{professorUid:'p',turmaId:'outra',alunoId:'a'});
 await expect(service.registrar('p',{turmaId:'t',alunoId:'a',preservarContexto:true})).rejects.toMatchObject({status:409});
 expect(docs.get(p).turmaId).toBe('outra');
});
it.each(['','p/outro','../p'])('recusa UID inválido %s antes do store',async uid=>{
 await expect(service.resolver(uid,{turmaId:'t',alunoId:'a'})).rejects.toMatchObject({status:400});expect(leituras).toEqual([]);
});
