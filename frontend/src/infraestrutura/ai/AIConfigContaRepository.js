import {AIConfig} from '../../dominio/ai/AIConfig';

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
    try { return AIConfig.fromJSON(JSON.parse(this.armazenamento()?.getItem(key) || 'null')); }
    catch { return null; }
  }
  salvarLocal(config, uid) {
    const key = chave(uid);
    if (!key || !(config instanceof AIConfig) || !config.isValid()) throw Error('Entre com sua conta docente e informe uma chave válida.');
    try {
      const storage = this.armazenamento(); if (!storage) throw Error();
      storage.setItem(key, JSON.stringify(config.toJSON()));
    } catch { throw Error('Não foi possível guardar a chave nesta sessão.'); }
  }
  limparLocal(uid) {
    const key = chave(uid); if (!key) return;
    try { this.armazenamento()?.removeItem(key); } catch { /* Sem registro de segredo ou erro externo. */ }
  }
  async carregarFirestore() { return null; }
}
