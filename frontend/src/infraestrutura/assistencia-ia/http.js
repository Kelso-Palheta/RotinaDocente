import {redigirDadosIA} from '@/infraestrutura/ai/redigirSegredoResposta';
import {resolverConfiguracaoCofreIA} from '@/infraestrutura/ai/cofre/resolverConfiguracaoCofreIA';
const erro=(status,message)=>Object.assign(new Error(message),{status,publica:true});
const resposta=(body,status=200,segredo=null)=>new Response(JSON.stringify(redigirDadosIA(body,segredo)),{status,headers:{'cache-control':'no-store','Content-Type':'application/json'}});
function origemPropria(request) {
  const url=new URL(request.url), host=request.headers.get('host');
  const esperado=host ? `${url.protocol}//${host}` : url.origin;
  return request.headers.get('origin')===esperado;
}
async function ler(request) {
  const reader=request.body?.getReader();if(!reader)throw erro(400,'Pedido vazio.');
  const parts=[];let bytes=0;
  try {
    for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>24000){await reader.cancel();throw erro(413,'Recorte excede o limite permitido.');}parts.push(value);}
    let body;try {body=JSON.parse(Buffer.concat(parts,bytes).toString('utf8'));}catch{throw erro(400,'JSON inválido.');}
    if(!body||Array.isArray(body)||typeof body!=='object')throw erro(400,'Pedido inválido.');return body;
  } finally { reader.releaseLock(); }
}
/** Fechado por padrão e na composição de produção: somente testes injetam habilitado. */
export function criarHandlerAssistencia({autenticar,service,habilitado=false}) {
  const ocupados=new Set();
  return async request=>{
    let uid,segredo;
    try {
      if(request.method!=='POST')throw erro(405,'Método não permitido.');
      if(!origemPropria(request))throw erro(403,'Origem não autorizada.');
      const ator=await autenticar(request);
      if(ator?.tipo!=='professor'||!ator.uid)throw erro(403,'Acesso exclusivo do professor.');
      if(!habilitado)throw erro(503,'Assistência Gemini em preparação: precisamos concluir a revisão dos termos para uso escolar. Nenhum pedido foi enviado ao provedor.');
      uid=ator.uid;
      if(ocupados.has(uid)) {uid=null;throw erro(429,'Aguarde o pedido anterior.');}
      ocupados.add(uid);
      const body=await ler(request);
      const config=await resolverConfiguracaoCofreIA(request,{provider:request.headers.get('x-user-ai-provider'),apiKey:request.headers.get('x-user-ai-key'),model:request.headers.get('x-user-ai-model')});
      segredo=config?.apiKey;
      const sugestao=await service.sugerir(ator,body,config,{signal:request.signal});return resposta({sugestao},200,segredo);
    }catch(e){
      const status=[400,401,403,405,413,422,429,503].includes(e?.status)?e.status:503;
      return resposta({message:e?.publica?e.message:status===401?'Sessão inválida ou expirada.':'Não foi possível obter a sugestão. Seu plano foi preservado.'},status,segredo);
    }finally{if(uid)ocupados.delete(uid);}
  };
}
