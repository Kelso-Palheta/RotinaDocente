import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';
import {erroCofre} from '@/dominio/ai/cofre/contrato';
const keyIdValido = /^[a-zA-Z0-9_-]{1,64}$/;
function base64(valor,tamanho,maximo=8192) {
  if(typeof valor!=='string'||valor.length>maximo||!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(valor))throw erroCofre();
  const bytes=Buffer.from(valor,'base64');
  if(bytes.toString('base64')!==valor||(tamanho!==undefined&&bytes.length!==tamanho))throw erroCofre();
  return bytes;
}
const aad=meta=>Buffer.from(JSON.stringify(['rotina-docente:ai-vault',meta.schema,meta.owner,meta.version,meta.provider,meta.model,meta.keyId]));
/** Segredo mestre exclusivo do servidor; nenhuma credencial de autenticação como fallback. */
export class CofreIACrypto {
  constructor({env=process.env}={}) {this.env=env;}
  chaves() {
    try {
      const ring=JSON.parse(this.env.AI_VAULT_KEYS||''),active=this.env.AI_VAULT_ACTIVE_KEY_ID;
      if(!ring||typeof ring!=='object'||Array.isArray(ring)||!keyIdValido.test(active||'')||!Object.hasOwn(ring,active)||Object.keys(ring).length>20)throw erroCofre();
      const keys=new Map();
      for(const [id,valor] of Object.entries(ring)){if(!keyIdValido.test(id))throw erroCofre();keys.set(id,base64(valor,32));}
      return {keys,active};
    }catch{throw erroCofre();}
  }
  verificarDisponibilidade(keyId) {const {keys}=this.chaves();if(keyId&&!keys.has(keyId))throw erroCofre();}
  selar(segredo,meta) {
    try {
      const {keys,active}=this.chaves(),iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',keys.get(active),iv);
      cipher.setAAD(aad({...meta,keyId:active}));
      const ciphertext=Buffer.concat([cipher.update(segredo,'utf8'),cipher.final()]);
      return {keyId:active,iv:iv.toString('base64'),tag:cipher.getAuthTag().toString('base64'),ciphertext:ciphertext.toString('base64')};
    }catch{throw erroCofre();}
  }
  abrir(envelope,meta) {
    try {
      const {keys}=this.chaves();if(!envelope||!keys.has(envelope.keyId))throw erroCofre();
      const decipher=createDecipheriv('aes-256-gcm',keys.get(envelope.keyId),base64(envelope.iv,12));
      decipher.setAAD(aad({...meta,keyId:envelope.keyId}));decipher.setAuthTag(base64(envelope.tag,16));
      return Buffer.concat([decipher.update(base64(envelope.ciphertext)),decipher.final()]).toString('utf8');
    }catch{throw erroCofre();}
  }
}
