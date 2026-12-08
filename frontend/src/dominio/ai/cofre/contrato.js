import {AIProviders} from '../AIProviders';
import {AIConfig} from '../AIConfig';
export const UUID_COFRE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const mensagens = {
  400:'Configuração do cofre de IA inválida.',
  401:'Autenticação docente obrigatória.',
  403:'Origem não autorizada.',
  409:'A conexão salva mudou. Atualize e tente novamente.',
  413:'Requisição do cofre de IA muito grande.',
  503:'Cofre de IA temporariamente indisponível.',
};
export function erroCofre(status=503,code='AI_VAULT_UNAVAILABLE') {
  const error=Object.assign(new Error(mensagens[status]||mensagens[503]),{status,code});
  error.publica=true;
  return error;
}
export function exigirIdentidadeCofre(usuario) {
  const uid=usuario?.uid,provedor=usuario?.provedorAuth;
  if(usuario?.tipo!=='professor'||!['firebase','django'].includes(provedor)||typeof uid!=='string'||!uid||uid.length>128||/[\s/\\\x00-\x1f\x7f]/.test(uid)||usuario.conta!==`${provedor}:${uid}`)throw erroCofre(401,'AI_VAULT_UNAUTHORIZED');
  if(provedor==='django'&&(!/^[1-9]\d*$/.test(uid)||!Number.isSafeInteger(Number(uid))))throw erroCofre(401,'AI_VAULT_UNAUTHORIZED');
  return usuario.conta;
}
export function exigirVersaoCofre(version,{nula=false}={}) {
  if(nula&&version===null)return null;
  if(typeof version!=='string'||!UUID_COFRE.test(version))throw erroCofre(400,'AI_VAULT_INVALID');
  return version;
}
export function normalizarCredencialCofre(dados) {
  if(!dados||typeof dados!=='object'||Array.isArray(dados)||typeof dados.provider!=='string'||!Object.hasOwn(AIProviders,dados.provider)||typeof dados.apiKey!=='string'||dados.apiKey.trim().length<6||dados.apiKey.trim().length>4096||!/^[\x21-\x7e]+$/.test(dados.apiKey.trim())||dados.model!==undefined&&dados.model!==null&&(typeof dados.model!=='string'||!dados.model.trim()||dados.model.length>200||/[\x00-\x1f\x7f]/.test(dados.model)))throw erroCofre(400,'AI_VAULT_INVALID');
  const config=new AIConfig(dados);
  if([config.provider,config.model,config.getMaskedKey()].some(valor=>valor.includes(config.apiKey)))throw erroCofre(400,'AI_VAULT_INVALID');
  return config;
}
export function descriptorCofre(registro,conta) {
  if(!registro||registro.schema!==1||registro.owner!==conta||!UUID_COFRE.test(registro.version)||!Object.hasOwn(AIProviders,registro.provider)||typeof registro.model!=='string'||!registro.model||registro.model.length>200||typeof registro.maskedKey!=='string'||!(/^(?:AQ|AIza|sk-)\.\.\.[^\s\x00-\x1f\x7f]{4}$/.test(registro.maskedKey)||registro.maskedKey==='••••••••')||typeof registro.updatedAt!=='string'||registro.updatedAt.length>40||!Number.isFinite(Date.parse(registro.updatedAt)))throw erroCofre();
  return {mode:'cofre',version:registro.version,provider:registro.provider,model:registro.model,maskedKey:registro.maskedKey,updatedAt:registro.updatedAt};
}
export function metadadosCriptograficos(registro) {
  return {schema:registro.schema,owner:registro.owner,version:registro.version,provider:registro.provider,model:registro.model};
}
