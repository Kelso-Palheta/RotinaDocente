import {auth} from '@/lib/firebase';
import {api} from '@/lib/api-client';
import {AIConfigContaRepository} from './AIConfigContaRepository';
import {criarConexaoAbasIA} from './conexaoAbasIA';
import {revogarConexaoIA,chaveRevisaoIA} from './revisaoAbasIA';
const repo=new AIConfigContaRepository();
let ponte=null, removerListener=null;
function revogar(conta) {
  const resultado=revogarConexaoIA(conta);
  repo.limparLocal(conta);
  if(resultado===false&&typeof window!=='undefined') {
    window.alert?.('Não foi possível desconectar a IA nas outras abas. Feche todas as abas da plataforma para concluir.');
  }
}
function encerrarPonte() {ponte?.encerrar();ponte=null;removerListener?.();removerListener=null;}
function iniciarPonte() {
  encerrarPonte();
  if(typeof window==='undefined'||typeof window.addEventListener!=='function'||typeof window.removeEventListener!=='function'||!principal)return;
  const conta=principal.conta;
  const config=repo.carregarLocal(conta);
  // Adota somente configuração já pertencente à conta desta sessão.
  if(config?.isValid()) {try{repo.salvarLocal(config,conta);}catch{}}
  const atualizar=()=>window.dispatchEvent(new Event('rotina_docente_ai_config_changed'));
  const iniciar=()=>{
    ponte?.encerrar();
    ponte=criarConexaoAbasIA({conta,obterConta:obterContaAtualIA,repository:repo,aoAtualizar:atualizar});
    if(!repo.carregarLocal(conta))void ponte.recuperar();
  };
  iniciar();
  const storage=event=>{if((event.key===null||event.key===chaveRevisaoIA(conta))&&obterContaAtualIA()===conta){atualizar();iniciar();}};
  window.addEventListener('storage',storage);
  removerListener=()=>window.removeEventListener('storage',storage);
}
let principal=null;
function registrar(proximo) {
  if(principal?.conta&&principal.conta!==proximo.conta){revogar(principal.conta);}
  principal=proximo;
  iniciarPonte();
}
/** Somente após perfil obtido e sessão conferida pelo AuthProvider. */
export function registrarContaDjangoIA(uid,access) {
  if(uid&&access)registrar({tipo:'django',conta:`django:${uid}`,access});
}
export function registrarContaFirebaseIA(uid) {
  if(uid)registrar({tipo:'firebase',uid,conta:`firebase:${uid}`});
  else encerrarContaIA();
}
export function obterContaAtualIA() {
  try {
    if(principal?.tipo==='firebase')return auth?.currentUser?.uid===principal.uid?principal.conta:null;
    return principal?.tipo==='django'&&principal.access===api.getTokens().access?principal.conta:null;
  } catch { return null; } // SDK/sessão indisponível: falhar fechado.
}
export function obterDetalhesSessaoIA() {
  return principal ? { ...principal } : null;
}
export function encerrarContaIA() {
  encerrarPonte();
  if(principal){revogar(principal.conta);}
  principal=null;
}
