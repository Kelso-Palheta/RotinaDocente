import {it,expect,vi} from 'vitest';
const m=vi.hoisted(()=>({conta:'firebase:A',resolver:null}));
vi.mock('@/infraestrutura/ai/sessaoClienteIA',()=>({obterContaAtualIA:()=>m.conta,obterDetalhesSessaoIA:()=>({tipo:'firebase',uid:'A'})}));
vi.mock('@/lib/firebase',()=>({auth:{currentUser:{uid:'A',getIdToken:()=>new Promise(resolve=>{m.resolver=resolve;})}}}));
vi.mock('@/lib/api-client',()=>({api:{getTokens:()=>({})}}));
import {obterHeadersAutenticadosIA} from '@/utils/aiHeaders';
it('troca de conta não retorna chave antiga, nem sem Bearer',async()=>{
 vi.stubGlobal('sessionStorage',{getItem:()=>JSON.stringify({provider:'openai',apiKey:'segredo-ficticio-A',model:'gpt-4o'})});
 try {
  const pedido=obterHeadersAutenticadosIA();m.conta='firebase:B';m.resolver('token-antigo-A');
  let resultado;try{resultado=await pedido;}catch{return;}
  expect(resultado?.['x-user-ai-key']).toBeUndefined();
 }finally{vi.unstubAllGlobals();}
});
