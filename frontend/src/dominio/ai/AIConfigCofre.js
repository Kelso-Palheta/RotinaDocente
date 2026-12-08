import {AIProviders} from './AIProviders';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
/** Descriptor público. Nunca representa nem armazena a chave do professor. */
export class AIConfigCofre {
  constructor({version,provider,model,maskedKey,updatedAt}) {
    if(!uuid.test(version||'')||!Object.hasOwn(AIProviders,provider)||typeof model!=='string'||!model||model.length>200||typeof maskedKey!=='string'||maskedKey.length>24||typeof updatedAt!=='string'||!Number.isFinite(Date.parse(updatedAt)))throw Error('Conexão salva inválida.');
    Object.assign(this,{mode:'cofre',version,provider,model,maskedKey,updatedAt});
  }
  isValid(){return true;}
  getMaskedKey(){return this.maskedKey;}
  toJSON(){const {mode,version,provider,model,maskedKey,updatedAt}=this;return {mode,version,provider,model,maskedKey,updatedAt};}
}
