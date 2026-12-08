import {mesmaConfiguracaoIA} from '../../dominio/ai/cabecalhosConfiguracaoIA';
import {AIConfig} from '../../dominio/ai/AIConfig';
import {obterRevisaoIA} from './revisaoAbasIA';

const NOME_CANAL = 'rotina_docente_ai_abas_v1';
const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** Ponte efêmera da mesma origem. Nunca persiste segredo; não é barreira contra XSS. */
export function criarConexaoAbasIA({
  conta, obterConta, repository, aoAtualizar = () => {},
  canal = () => new BroadcastChannel(NOME_CANAL), crypto = globalThis.crypto,
  revisao = () => obterRevisaoIA(conta), timeoutMs = 1500,
}) {
  let aberto = true, channel = null, pendente = null;
  const ativa = rev => aberto && obterConta() === conta && rev !== null && revisao() === rev;
  const chaveAES = (privada, publica) => crypto.subtle.deriveKey(
    {name:'ECDH',public:publica},privada,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  const par = () => crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},false,['deriveKey']);
  const importar = publica => crypto.subtle.importKey('jwk',publica,{name:'ECDH',namedCurve:'P-256'},false,[]);
  const aad = (nonce, rev) => encoder.encode(JSON.stringify([conta,nonce,rev]));
  const terminar = valor => {
    if (!pendente) return;
    clearTimeout(pendente.timer); const resolve = pendente.resolve; pendente = null; resolve(valor);
  };
  async function receber({data}) {
    try {
      if (!data || data.conta !== conta || !ativa(data.revisao)) return;
      if (data.tipo === 'pedido') {
        if (typeof data.nonce !== 'string' || data.nonce.length > 64) return;
        const config = repository.carregarLocal(conta);
        if (!config?.isValid()) return;
        const remoto = await importar(data.publica), chaves = await par();
        const chave = await chaveAES(chaves.privateKey, remoto);
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const cifrado = await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(data.nonce,data.revisao)},chave,encoder.encode(JSON.stringify(config.toJSON())));
        const publica = await crypto.subtle.exportKey('jwk',chaves.publicKey);
        // Revogação/troca de sessão durante a criptografia não pode responder.
        if (!ativa(data.revisao) || !mesmaConfiguracaoIA(repository.carregarLocal(conta),config)) return;
        channel.postMessage({tipo:'resposta',conta,nonce:data.nonce,revisao:data.revisao,publica,iv,cifrado});
      } else if (data.tipo === 'resposta') {
        const pedido = pendente;
        if (!pedido || pedido.nonce !== data.nonce || pedido.rev !== data.revisao) return;
        if (!(data.cifrado instanceof ArrayBuffer) || data.cifrado.byteLength > 16384 || data.iv?.length !== 12) return;
        const remoto = await importar(data.publica);
        const chave = await chaveAES(pedido.chaves.privateKey,remoto);
        const bytes = await crypto.subtle.decrypt({name:'AES-GCM',iv:data.iv,additionalData:aad(data.nonce,data.revisao)},chave,data.cifrado);
        const config = AIConfig.fromJSON(JSON.parse(decoder.decode(bytes)));
        if (pendente !== pedido || !ativa(pedido.rev) || !config?.isValid()) return;
        repository.salvarLocal(config,conta); aoAtualizar(); terminar(config);
      }
    } catch { /* Mensagem inválida ou contexto encerrado: falhar sem expor dados. */ }
  }
  try { if (conta && crypto?.subtle) {channel=canal();channel.onmessage=receber;} } catch { channel=null; }
  async function recuperar() {
    if (!channel || !aberto || obterConta() !== conta) return null;
    if (pendente) return pendente.promise;
    const rev = revisao(); if (!ativa(rev)) return null;
    const pedido = {rev,nonce:crypto.randomUUID()};
    pedido.promise = new Promise(resolve => {pedido.resolve=resolve;});
    pendente=pedido; pedido.timer=setTimeout(()=>{if(pendente===pedido)terminar(null);},timeoutMs);
    try {
      pedido.chaves=await par();
      const publica=await crypto.subtle.exportKey('jwk',pedido.chaves.publicKey);
      if (pendente !== pedido || !ativa(rev)) {if(pendente===pedido)terminar(null);return null;}
      channel.postMessage({tipo:'pedido',conta,nonce:pedido.nonce,revisao:rev,publica});
    } catch { if(pendente===pedido)terminar(null); }
    return pedido.promise;
  }
  return {recuperar,encerrar(){aberto=false;terminar(null);channel?.close();}};
}
