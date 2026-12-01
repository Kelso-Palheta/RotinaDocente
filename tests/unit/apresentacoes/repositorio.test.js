import {describe,it,expect} from 'vitest';
import {IDBFactory} from '../../../frontend/node_modules/fake-indexeddb';
import {RepositorioApresentacoes} from '@/infraestrutura/apresentacoes/RepositorioApresentacoes';
import {criarApresentacao} from '@/dominio/apresentacoes/modelo';
describe('Projetos locais',()=>{
 const repo=()=>new RepositorioApresentacoes({indexedDB:new IDBFactory()});
 it('persiste, reabre e isola listas/leituras por conta',async()=>{const r=repo(),d={...criarApresentacao('Ciências'),id:'um'};const salvo=await r.salvar('alice',d,0);expect(salvo.revision).toBe(1);expect((await r.obter('alice','um')).projeto.titulo).toBe('Ciências');expect(await r.listar('bob')).toEqual([]);expect(await r.obter('bob','um')).toBeNull();});
 it('detecta conflito entre editores sem sobrescrever o primeiro',async()=>{const r=repo(),d={...criarApresentacao('Original'),id:'um'};await r.salvar('alice',d,0);const resultados=await Promise.allSettled([r.salvar('alice',{...d,titulo:'A'},1),r.salvar('alice',{...d,titulo:'B'},1)]);expect(resultados.filter(x=>x.status==='fulfilled')).toHaveLength(1);expect(resultados.find(x=>x.status==='rejected').reason.status).toBe(409);expect((await r.obter('alice','um')).revision).toBe(2);});
 it('exclusão exige versão atual; chave não entra no documento',async()=>{const r=repo(),d={...criarApresentacao(),id:'um',apiKey:'SEGREDO'};await r.salvar('alice',d,0);expect(JSON.stringify(await r.obter('alice','um'))).not.toContain('SEGREDO');await expect(r.excluir('alice','um',0)).rejects.toMatchObject({status:409});await r.excluir('alice','um',1);expect(await r.obter('alice','um')).toBeNull();});
 it('indisponibilidade não é anunciada como salvamento',async()=>{const r=new RepositorioApresentacoes({indexedDB:null});await expect(r.salvar('alice',criarApresentacao(),0)).rejects.toThrow(/navegador/);});
});
