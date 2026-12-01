import {describe,it,expect} from 'vitest';
import {RecursosVisuaisService} from '@/aplicacao/recursos-visuais/RecursosVisuaisService';
const ator={tipo:'professor',uid:'p1'},outro={tipo:'professor',uid:'p2'};
const cena={elements:[{id:'t1',type:'text',text:'Água',x:0,y:0,width:100,height:30}],appState:{},files:{}};
function fixture(){
 const docs=new Map(),objetos=new Map();let n=0;const copy=v=>v===undefined?null:structuredClone(v);
 const store={get:async p=>copy(docs.get(p)),transaction:async fn=>{const writes=[];let escrita=false;const result=await fn({get:async p=>{if(escrita)throw Error('Leitura após escrita');return copy(docs.get(p));},set:(p,v)=>{escrita=true;writes.push(()=>docs.set(p,copy(v)));},delete:p=>{escrita=true;writes.push(()=>docs.delete(p));}});writes.forEach(f=>f());return result;}};
 const arquivos={salvar:async(uid,id,c)=>{const p=`${uid}/${id}/${++n}`;objetos.set(p,copy(c));return p;},ler:async p=>{if(!objetos.has(p))throw Error('Storage indisponível');return copy(objetos.get(p));},excluir:async p=>objetos.delete(p)};
 const service=new RecursosVisuaisService({store,arquivos,agora:()=>1000});
 return {docs,objetos,arquivos,service};
}
const entrada=(extra={})=>({id:'r1',titulo:'Meu mapa',planoId:'',cena,expectedRevision:0,requestId:'req1',...extra});
describe('Recursos visuais: persistência e propriedade',()=>{
 it('salva e reabre cena; Firestore não contém binários nem elementos',async()=>{
  const{service,docs}=fixture();const r=await service.salvar(ator,entrada());expect(r.revision).toBe(1);expect((await service.obter(ator,'r1')).cena).toEqual({...cena,versao:1});expect(JSON.stringify([...docs.values()])).not.toContain('elements');expect(await service.listar(ator)).toHaveLength(1);
 });
 it('reabre imagem junto aos elementos',async()=>{
  const{service}=fixture(),imagem={id:'a',mimeType:'image/png',dataURL:'data:image/png;base64,iVBORw0KGgo=',created:1};
  const comImagem={elements:[{id:'i1',type:'image',fileId:'a',x:0,y:0,width:20,height:20}],files:{a:imagem}};
  await service.salvar(ator,entrada({cena:comImagem}));expect((await service.obter(ator,'r1')).cena.files.a).toEqual(imagem);
 });
 it('outra conta não lê, lista ou exclui recurso',async()=>{
  const{service}=fixture();await service.salvar(ator,entrada());expect(await service.listar(outro)).toEqual([]);await expect(service.obter(outro,'r1')).rejects.toMatchObject({status:404});await expect(service.excluir(outro,{id:'r1',expectedRevision:1})).rejects.toMatchObject({status:404});
 });
 it('aluno não acessa nenhuma operação',async()=>{
  const{service}=fixture(),aluno={tipo:'aluno',uid:'p1'};
  for(const executar of [()=>service.listar(aluno),()=>service.obter(aluno,'r1'),()=>service.salvar(aluno,entrada()),()=>service.excluir(aluno,{id:'r1'})])await expect(executar()).rejects.toMatchObject({status:403});
 });
 it('valida vínculo do plano e impede cruzar contas',async()=>{
  const{service,docs}=fixture();docs.set('aulaGamificadaDocentes/p1/planos/anual',{id:'anual',titulo:'Ciências'});
  await service.salvar(ator,entrada({planoId:'anual'}));await expect(service.salvar(outro,entrada({planoId:'anual'}))).rejects.toMatchObject({status:404});
 });
 it('conflito não sobrescreve; repetição não duplica versão',async()=>{
  const{service,objetos}=fixture();const a=await service.salvar(ator,entrada());expect(await service.salvar(ator,entrada())).toEqual(a);expect(objetos.size).toBe(1);
  await expect(service.salvar(ator,entrada({requestId:'req2'}))).rejects.toMatchObject({status:409});
  const b=await service.salvar(ator,entrada({requestId:'req2',expectedRevision:1,titulo:'Editado'}));expect(b.revision).toBe(2);expect(objetos.size).toBe(1);
 });
 it('falha no upload não cria metadados nem sucesso falso',async()=>{
  const{service,arquivos,docs}=fixture();arquivos.salvar=async()=>{throw Error('Sem Storage');};await expect(service.salvar(ator,entrada())).rejects.toThrow();expect(docs.size).toBe(0);
 });
 it('cópia independente e exclusão não apagam original',async()=>{
  const{service,objetos}=fixture();await service.salvar(ator,entrada());const original=await service.obter(ator,'r1');await service.salvar(ator,entrada({id:'r2',requestId:'copia',cena:original.cena,titulo:'Cópia'}));await service.excluir(ator,{id:'r2',expectedRevision:1});expect(await service.listar(ator)).toHaveLength(1);expect((await service.obter(ator,'r1')).titulo).toBe('Meu mapa');expect(objetos.size).toBe(1);
 });
 it('remoção exige revisão atual',async()=>{const{service}=fixture();await service.salvar(ator,entrada());await expect(service.excluir(ator,{id:'r1',expectedRevision:0})).rejects.toMatchObject({status:409});});
 it('falha ao ler Storage é explícita',async()=>{const{service,objetos}=fixture();await service.salvar(ator,entrada());objetos.clear();await expect(service.obter(ator,'r1')).rejects.toThrow('Storage');});
});
