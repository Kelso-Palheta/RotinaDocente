import {erroVisual} from '@/dominio/recursos-visuais/cena';
const LIMITE=2_600_000;
const mensagens={400:'Requisição inválida.',401:'Sessão inválida ou expirada.',403:'Acesso não autorizado.',404:'Quadro não encontrado.',405:'Método não permitido.',409:'O quadro mudou. Reabra a versão atual.',413:'Quadro muito grande (limite 2,4 MB).',422:'Dados inválidos.',503:'Estúdio temporariamente indisponível. Seu quadro não foi confirmado como salvo.'};
const resposta=(valor,status=200)=>new Response(JSON.stringify(valor),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
async function ler(request){
  if(Number(request.headers.get('content-length'))>LIMITE)throw erroVisual(413,mensagens[413]);
  const reader=request.body?.getReader();if(!reader)throw erroVisual(400,mensagens[400]);
  let tamanho=0;const chunks=[];
  try{for(;;){const {done,value}=await reader.read();if(done)break;tamanho+=value.byteLength;if(tamanho>LIMITE){await reader.cancel();throw erroVisual(413,mensagens[413]);}chunks.push(value);}const body=JSON.parse(Buffer.concat(chunks,tamanho).toString('utf8'));if(!body||typeof body!=='object'||Array.isArray(body))throw erroVisual(400,mensagens[400]);return body;}
  catch(e){if(e.status)throw e;throw erroVisual(400,mensagens[400]);}finally{reader.releaseLock();}
}
export function criarHandlerRecursosVisuais({autenticar,service,desativado=false}){
  return async request=>{
    try{
      if(desativado)throw erroVisual(503,mensagens[503]);
      const ator=await autenticar(request);if(ator?.tipo!=='professor')throw erroVisual(403,mensagens[403]);
      if(request.method==='GET') {const id=new URL(request.url).searchParams.get('id');return resposta(id?{recurso:await service.obter(ator,id)}:{recursos:await service.listar(ator)});}
      if(request.method!=='POST')throw erroVisual(405,mensagens[405]);
      if(request.headers.get('origin')!==new URL(request.url).origin)throw erroVisual(403,mensagens[403]);
      const body=await ler(request);
      if(body.acao==='salvar')return resposta({recurso:await service.salvar(ator,body)});
      if(body.acao==='excluir')return resposta(await service.excluir(ator,body));
      throw erroVisual(400,mensagens[400]);
    }catch(e){const status=Object.hasOwn(mensagens,e?.status)?e.status:503;return resposta({message:e.publica&&status!==503?e.message:mensagens[status]},status);}
  };
}
