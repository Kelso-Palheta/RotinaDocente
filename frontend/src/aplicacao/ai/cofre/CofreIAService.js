import {randomUUID} from 'node:crypto';
import {descriptorCofre,erroCofre,exigirIdentidadeCofre,exigirVersaoCofre,metadadosCriptograficos,normalizarCredencialCofre} from '@/dominio/ai/cofre/contrato';
/** Todos os acessos são por identidade canônica já autenticada; store é privado. */
export class CofreIAService {
  constructor({store,crypto,agora=()=>new Date().toISOString(),uuid=randomUUID}) {Object.assign(this,{store,crypto,agora,uuid});}
  async executarIO(fn) {try{return await fn();}catch(e){if(e?.publica===true&&[400,401,403,409,413,503].includes(e.status))throw e;throw erroCofre();}}
  async consultar(usuario) {
    const conta=exigirIdentidadeCofre(usuario);
    return this.executarIO(async()=>{const r=await this.store.ler(conta);if(!r)return null;const d=descriptorCofre(r,conta);this.crypto.verificarDisponibilidade(r.keyId);return d;});
  }
  async salvar(usuario,dados) {
    const conta=exigirIdentidadeCofre(usuario),config=normalizarCredencialCofre(dados),esperada=exigirVersaoCofre(dados.versaoEsperada,{nula:true});
    const meta={schema:1,owner:conta,version:this.uuid(),provider:config.provider,model:config.model};
    const registro={...meta,maskedKey:config.getMaskedKey(),updatedAt:this.agora(),...this.crypto.selar(config.apiKey,meta)};
    return this.executarIO(()=>this.store.transacionar(conta,atual=>{
      if(atual)descriptorCofre(atual,conta);
      if((atual?.version||null)!==esperada)throw erroCofre(409,'AI_VAULT_CONFLICT');
      return {registro,resultado:descriptorCofre(registro,conta)};
    }));
  }
  async esquecer(usuario,version) {
    const conta=exigirIdentidadeCofre(usuario);exigirVersaoCofre(version);
    return this.executarIO(()=>this.store.transacionar(conta,atual=>{
      if(atual){descriptorCofre(atual,conta);if(atual.version!==version)throw erroCofre(409,'AI_VAULT_CONFLICT');}
      return {registro:null,resultado:undefined};
    }));
  }
  async obterParaUso(usuario,version) {
    const conta=exigirIdentidadeCofre(usuario);exigirVersaoCofre(version);
    return this.executarIO(async()=>{
      const r=await this.store.ler(conta);
      if(!r){const e=erroCofre(400,'AI_KEY_REQUIRED');e.message='Você precisa conectar sua chave de IA para utilizar este recurso.';throw e;}
      descriptorCofre(r,conta);
      if(r.version!==version)throw erroCofre(409,'AI_VAULT_CONFLICT');
      const apiKey=this.crypto.abrir(r,metadadosCriptograficos(r));
      const config=normalizarCredencialCofre({provider:r.provider,model:r.model,apiKey});
      return {provider:config.provider,model:config.model,apiKey:config.apiKey};
    });
  }
}
