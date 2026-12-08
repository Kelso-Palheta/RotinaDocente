import {autenticarDocenteIA,validarOrigemDocenteIA,respostaJsonPrivadaIA} from '@/infraestrutura/ai/acessoDocenteIA';
import {erroCofre,exigirIdentidadeCofre} from '@/dominio/ai/cofre/contrato';
import {criarCofreIAServiceServidor} from './serviceServidor';
const MAX_BYTES=8192;
const CAMPOS=new Set(['operacao','provider','apiKey','model','versaoEsperada']);
const statusPermitidos=new Set([400,401,403,409,413,503]);
const codigos=new Set(['AI_KEY_REQUIRED','AI_VAULT_INVALID','AI_VAULT_UNAUTHORIZED','AI_VAULT_ORIGIN','AI_VAULT_TOO_LARGE','AI_VAULT_CONFLICT','AI_VAULT_UNAVAILABLE']);
export function respostaErroCofreIA(erro) {
  const status=statusPermitidos.has(erro?.status)&&codigos.has(erro?.code)?erro.status:503;
  const code=codigos.has(erro?.code)?erro.code:'AI_VAULT_UNAVAILABLE';
  const seguro=erroCofre(status,code);
  if(code==='AI_KEY_REQUIRED')seguro.message='Você precisa conectar sua chave de IA para utilizar este recurso.';
  return respostaJsonPrivadaIA({error:code,message:seguro.message},status);
}
async function lerCorpo(request) {
  if(Number(request.headers.get('content-length'))>MAX_BYTES)throw erroCofre(413,'AI_VAULT_TOO_LARGE');
  const reader=request.body?.getReader();if(!reader)throw erroCofre(400,'AI_VAULT_INVALID');
  let total=0;const chunks=[];
  try {
    for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX_BYTES){await reader.cancel();throw erroCofre(413,'AI_VAULT_TOO_LARGE');}chunks.push(value);}
    const body=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks,total)));
    if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!CAMPOS.has(k))||!['consultar','salvar','esquecer'].includes(body.operacao))throw erroCofre(400,'AI_VAULT_INVALID');
    return body;
  }catch(e){if(e?.code==='AI_VAULT_TOO_LARGE')throw e;throw erroCofre(400,'AI_VAULT_INVALID');}
  finally{reader.releaseLock();}
}
export function criarHandlerCofreIA({service=null,autenticar=autenticarDocenteIA}={}) {
  return async function POST(request) {
    try {
      if(request.method!=='POST')return respostaJsonPrivadaIA({error:'METHOD_NOT_ALLOWED',message:'Método não permitido.'},405);
      if(!validarOrigemDocenteIA(request))throw erroCofre(403,'AI_VAULT_ORIGIN');
      const auth=await autenticar(request);if(!auth.autenticado)return auth.resposta;
      exigirIdentidadeCofre(auth.usuario);
      const body=await lerCorpo(request),svc=service||criarCofreIAServiceServidor();
      if(body.operacao==='consultar')return respostaJsonPrivadaIA({config:await svc.consultar(auth.usuario)});
      if(body.operacao==='salvar')return respostaJsonPrivadaIA({config:await svc.salvar(auth.usuario,body)});
      await svc.esquecer(auth.usuario,body.versaoEsperada);
      return respostaJsonPrivadaIA({config:null});
    }catch(erro){return respostaErroCofreIA(erro);}
  };
}
