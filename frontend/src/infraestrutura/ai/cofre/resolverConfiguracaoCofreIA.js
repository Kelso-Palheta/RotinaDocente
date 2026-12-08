import {autenticarDocenteIA} from '@/infraestrutura/ai/acessoDocenteIA';
import {erroCofre,exigirIdentidadeCofre,exigirVersaoCofre} from '@/dominio/ai/cofre/contrato';
import {criarCofreIAServiceServidor} from './serviceServidor';
/** Marcador é somente uma versão; a identidade nunca vem de headers/body de conta. */
export function criarResolverConfiguracaoCofreIA({service=null,autenticar=autenticarDocenteIA}={}) {
  return async function resolver(request,configTemporaria=null,usuarioVerificado=null) {
    if(!request.headers.has('x-user-ai-vault-version'))return configTemporaria;
    const version=request.headers.get('x-user-ai-vault-version');
    exigirVersaoCofre(version);
    if(request.headers.has('x-user-ai-key')||configTemporaria?.apiKey)throw erroCofre(400,'AI_VAULT_INVALID');
    let usuario=usuarioVerificado;
    if(!usuario){const auth=await autenticar(request);if(!auth.autenticado)throw erroCofre(auth.status===503?503:auth.status===403?403:401,auth.status===503?'AI_VAULT_UNAVAILABLE':auth.status===403?'AI_VAULT_ORIGIN':'AI_VAULT_UNAUTHORIZED');usuario=auth.usuario;}
    exigirIdentidadeCofre(usuario);
    try{return await (service||criarCofreIAServiceServidor()).obterParaUso(usuario,version);}
    catch(e){if(e?.publica===true&&['AI_KEY_REQUIRED','AI_VAULT_INVALID','AI_VAULT_UNAUTHORIZED','AI_VAULT_ORIGIN','AI_VAULT_TOO_LARGE','AI_VAULT_CONFLICT','AI_VAULT_UNAVAILABLE'].includes(e.code))throw e;throw erroCofre();}
  };
}
export const resolverConfiguracaoCofreIA=criarResolverConfiguracaoCofreIA();
