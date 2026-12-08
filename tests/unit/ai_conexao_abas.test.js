import {describe,it,expect,vi} from 'vitest';
import {webcrypto} from 'node:crypto';
import {AIConfig} from '../../frontend/src/dominio/ai/AIConfig';
import {criarConexaoAbasIA} from '../../frontend/src/infraestrutura/ai/conexaoAbasIA';
const config=()=>new AIConfig({provider:'gemini',apiKey:'segredo-sintetico-123456'});
const esperar=async(fn)=>{for(let i=0;i<100;i++){if(fn())return;await new Promise(r=>setTimeout(r,10));}expect(fn()).toBeTruthy();};
function ambiente(){
 const canais=[],mensagens=[],revisoes=new Map();
 const canal=()=>{const c={postMessage(d){mensagens.push(d);for(const o of canais)if(o!==c&&!o.fechado)queueMicrotask(()=>o.onmessage?.({data:structuredClone(d)}));},close(){c.fechado=true;}};canais.push(c);return c;};
 function aba(conta,inicial=null){
  let atual=conta,cfg=inicial; const mudou=vi.fn();
  const repo={carregarLocal:()=>cfg,salvarLocal:c=>{cfg=c;},limparLocal:()=>{cfg=null;}};
  const ponte=criarConexaoAbasIA({conta,obterConta:()=>atual,repository:repo,canal,crypto:webcrypto,revisao:()=>revisoes.get(conta)||'r1',aoAtualizar:mudou,timeoutMs:200});
  return {ponte,mudou,repo,get cfg(){return cfg;},trocar(c){atual=c;}};
 }
 return {aba,mensagens,revisoes,canais};
}
describe('conexão BYOK entre abas',()=>{
 it('recupera mesma conta por transporte cifrado sem expor chave no canal',async()=>{
  const e=ambiente(),a=e.aba('firebase:A',config()),b=e.aba('firebase:A');
  await b.ponte.recuperar();expect(b.cfg?.apiKey).toBe(config().apiKey);expect(b.mudou).toHaveBeenCalled();
  expect(JSON.stringify(e.mensagens)).not.toContain(config().apiKey);
  a.ponte.encerrar();b.ponte.encerrar();
 });
 it('não atende outra conta/provedor nem aba cuja sessão já mudou',async()=>{
  const e=ambiente(),a=e.aba('firebase:A',config()),b=e.aba('django:A'),c=e.aba('firebase:A');c.trocar(null);
  await Promise.all([b.ponte.recuperar(),c.ponte.recuperar()]);expect(b.cfg).toBeNull();expect(c.cfg).toBeNull();a.ponte.encerrar();b.ponte.encerrar();c.ponte.encerrar();
 });
 it('descarta resposta após revogação e após troca de conta',async()=>{
  const e=ambiente(),a=e.aba('firebase:A',config()),b=e.aba('firebase:A');
  const p=b.ponte.recuperar();e.revisoes.set('firebase:A','revogada');b.trocar('firebase:B');
  await p;expect(b.cfg).toBeNull();a.ponte.encerrar();b.ponte.encerrar();
 });
 it('revogação invalida requisições em voo mesmo sem troca de conta',async()=>{
  const e=ambiente(),a=e.aba('firebase:A',config()),b=e.aba('firebase:A');
  const p=b.ponte.recuperar();e.revisoes.set('firebase:A','r2');await p;expect(b.cfg).toBeNull();a.ponte.encerrar();b.ponte.encerrar();
 });
 it('indisponibilidade de canal ou criptografia não lança nem conecta',async()=>{
  const repo={carregarLocal:()=>null,salvarLocal:vi.fn()};
  const p=criarConexaoAbasIA({conta:'firebase:A',obterConta:()=> 'firebase:A',repository:repo,canal:()=>{throw Error();},crypto:null});
  await expect(p.recuperar()).resolves.toBeNull();expect(repo.salvarLocal).not.toHaveBeenCalled();p.encerrar();
 });
 it('ignora mensagens malformadas, cifradas adulteradas e não solicitadas',async()=>{
  const e=ambiente(),b=e.aba('firebase:A');const p=b.ponte.recuperar();await esperar(()=>e.mensagens.length>0);
  const pedido=e.mensagens[0];for(const data of [null,{}, {...pedido,tipo:'resposta',iv:[1],cifrado:[2],publica:{}}])e.canais[0].onmessage({data});
  await p;expect(b.cfg).toBeNull();b.ponte.encerrar();
 });
});
