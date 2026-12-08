import {it,expect,vi,afterEach} from 'vitest';
import {AIConfigContaRepository} from '../../frontend/src/infraestrutura/ai/AIConfigContaRepository';
import {AIConfig} from '../../frontend/src/dominio/ai/AIConfig';
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};};
afterEach(()=>vi.unstubAllGlobals());
it('não grava chave que escaparia da revogação se metadados persistentes estão bloqueados',()=>{
 const sessao=storage();vi.stubGlobal('window',{localStorage:{getItem(){throw Error();},setItem(){throw Error();}}});
 const repo=new AIConfigContaRepository({storage:sessao});expect(()=>repo.salvarLocal(new AIConfig({apiKey:'sintetica-chave-abcdef'}),'firebase:A')).toThrow('Não foi possível guardar a chave nesta sessão.');expect(repo.carregarLocal('firebase:A')).toBeNull();
});
it('não importa configuração legada sem revisão de revogação no navegador',()=>{
 const sessao=storage();sessao.setItem('rotina_docente_ai_sessao_v3:firebase%3AA',JSON.stringify(new AIConfig({apiKey:'sintetica-chave-abcdef'}).toJSON()));vi.stubGlobal('window',{localStorage:storage()});
 expect(new AIConfigContaRepository({storage:sessao}).carregarLocal('firebase:A')).toBeNull();
});
