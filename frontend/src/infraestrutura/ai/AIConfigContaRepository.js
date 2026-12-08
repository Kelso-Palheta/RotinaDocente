import {cofreFoiEsquecido} from './revogacaoCofreCliente';
import {AIConfigCofre} from '../../dominio/ai/AIConfigCofre';
import {AIConfig} from '../../dominio/ai/AIConfig';
import {obterRevisaoIA,garantirRevisaoIA} from './revisaoAbasIA';

// Adaptadores sem Window/storage compartilhado continuam restritos à sessão local.
const possuiMetadadosCompartilhados = () => typeof window !== 'undefined' && 'localStorage' in window;

const chave = uid => typeof uid === 'string' && uid.length > 0 && uid.length <= 128 && !/[\/\\\x00-\x1f]/.test(uid)
  ? `rotina_docente_ai_sessao_v3:${encodeURIComponent(uid)}` : null;

/** Segredo restrito à sessão da aba e conta explícita. Nunca importa legado global/remoto. */
export class AIConfigContaRepository {
  constructor({storage} = {}) { this.storage = storage; }
  armazenamento() {
    try { return this.storage ?? (typeof sessionStorage !== 'undefined' ? sessionStorage : null); }
    catch { return null; }
  }
  carregarLocal(uid) {
    const key = chave(uid); if (!key) return null;
    try {
      const dados = JSON.parse(this.armazenamento()?.getItem(key) || 'null');
      if (possuiMetadadosCompartilhados() && (!dados?._revisao || dados._revisao !== obterRevisaoIA(uid))) return null;
      if(dados?.mode==='cofre'&&cofreFoiEsquecido(uid,dados.version))return null;
      return AIConfig.fromJSON(dados);
    }
    catch { return null; }
  }
  salvarLocal(config, uid) {
    const key = chave(uid);
    if (!key || !(config instanceof AIConfig || config instanceof AIConfigCofre) || !config.isValid()) throw Error('Entre com sua conta docente e informe uma chave válida.');
    try {
      const storage = this.armazenamento(); if (!storage) throw Error();
      if(config.mode==='cofre'&&cofreFoiEsquecido(uid,config.version))throw Error();
      const revisao = garantirRevisaoIA(uid);
      if (possuiMetadadosCompartilhados() && !revisao) throw Error();
      storage.setItem(key, JSON.stringify({...config.toJSON(), _revisao: revisao}));
    } catch { throw Error('Não foi possível guardar a chave nesta sessão.'); }
  }
  limparLocal(uid) {
    const key = chave(uid); if (!key) return;
    try { this.armazenamento()?.removeItem(key); } catch { /* Sem registro de segredo ou erro externo. */ }
  }
  async carregarFirestore() { return null; }
}
