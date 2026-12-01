import {falhaApresentacao} from '@/dominio/apresentacoes/modelo';
const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const mensagens={400:'Requisição inválida.',401:'Sessão inválida ou expirada. Entre novamente com sua conta docente.',403:'Acesso docente não autorizado.',404:'Planejamento não encontrado nesta conta.',405:'Método não permitido.',413:'Material muito grande.',422:'Dados de apresentação inválidos.',429:'Cota Gemini atingida. Tente novamente quando a cota for liberada.',503:'Estúdio indisponível. Seu rascunho foi preservado.'};
const resposta=(v,status=200)=>new Response(JSON.stringify(v),{status,headers});
async function ler(request){
 if(Number(request.headers.get('content-length'))>125000)throw falhaApresentacao(413,'Material muito grande.');
 const r=request.body?.getReader();if(!r)throw falhaApresentacao(400,'Requisição vazia.');let tamanho=0;const partes=[];
 try{for(;;){const {done,value}=await r.read();if(done)break;tamanho+=value.length;if(tamanho>125000){await r.cancel();throw falhaApresentacao(413,'Material muito grande.');}partes.push(value);}const v=JSON.parse(Buffer.concat(partes,tamanho).toString('utf8'));if(!v||typeof v!=='object'||Array.isArray(v))throw Error();return v;}catch(e){if(e.publica)throw e;throw falhaApresentacao(400,'JSON inválido.');}finally{r.releaseLock();}
}
export function criarHandlerApresentacoes({autenticar,service,tipo='gerar'}){return async request=>{
 try{
  if(request.method!=='POST')throw falhaApresentacao(405,'Método não permitido.');
  if(request.headers.get('origin')!==new URL(request.url).origin)throw falhaApresentacao(403,'Origem não autorizada.');
  const ator=await autenticar(request);if(ator?.tipo!=='professor')throw falhaApresentacao(403,'Acesso exclusivo do professor.');
  const body=await ler(request),config={provider:request.headers.get('x-user-ai-provider'),apiKey:request.headers.get('x-user-ai-key'),model:request.headers.get('x-user-ai-model')};
  const result=await service[tipo](ator,body,config,{signal:request.signal});
  return tipo==='narrar'?new Response(result,{headers:{...headers,'Content-Type':'audio/wav'}}):resposta({apresentacao:result});
 }catch(e){const status=[400,401,403,404,405,413,422,429,503].includes(e?.status)?e.status:503;return resposta({message:e.publica?e.message:mensagens[status]},status);}
};}
