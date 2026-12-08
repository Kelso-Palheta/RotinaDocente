import {prefixoRevogacaoCofreIA} from './revogacaoCofreCliente';
import {criarBootstrapCofreIA} from './bootstrapCofreIA';
import {executarOperacaoCofreIA} from './transporteClienteCofre';
import {obterRevisaoIA} from './revisaoAbasIA';
import {auth} from '@/lib/firebase';
import {api} from '@/lib/api-client';
import {AIConfigContaRepository} from './AIConfigContaRepository';
import {criarConexaoAbasIA} from './conexaoAbasIA';
import {revogarConexaoIA,chaveRevisaoIA} from './revisaoAbasIA';
const repo=new AIConfigContaRepository();
let ponte=null, removerListener=null,bootstrap=null;
import {obterVersaoSessaoIA,avancarVersaoSessaoIA} from './epocaSessaoIA';
export {obterVersaoSessaoIA} from './epocaSessaoIA';
function revogar(conta) {
  const resultado=revogarConexaoIA(conta);
  repo.limparLocal(conta);
  if(resultado===false&&typeof window!=='undefined') {
    window.alert?.('Não foi possível desconectar a IA nas outras abas. Feche todas as abas da plataforma para concluir.');
  }
}
function encerrarPonte() {bootstrap?.encerrar();bootstrap=null;ponte?.encerrar();ponte=null;removerListener?.();removerListener=null;}
function iniciarPonte(restaurarCofre=false) {
  encerrarPonte();
  if(typeof window==='undefined'||typeof window.addEventListener!=='function'||typeof window.removeEventListener!=='function'||!principal)return;
  const conta=principal.conta;
  const config=repo.carregarLocal(conta);
  // Adota somente configuração já pertencente à conta desta sessão.
  if(config?.isValid()) {try{repo.salvarLocal(config,conta);}catch{}}
  const atualizar=()=>window.dispatchEvent(new Event('rotina_docente_ai_config_changed'));
  const sessao=principal;
  bootstrap=criarBootstrapCofreIA({conta,repository:repo,consultar:(id,opcoes)=>executarOperacaoCofreIA(id,{operacao:'consultar'},opcoes),ativa:()=>principal===sessao&&obterContaAtualIA()===conta,revisao:()=>obterRevisaoIA(conta),aoAtualizar:atualizar});
  const iniciar=()=>{
    ponte?.encerrar();
    ponte=criarConexaoAbasIA({conta,obterConta:obterContaAtualIA,repository:repo,aoAtualizar:atualizar});
    if(!repo.carregarLocal(conta))void ponte.recuperar();
  };
  iniciar();
  if(restaurarCofre)void bootstrap.recuperar();
  const storage=event=>{if((event.key===null||event.key===chaveRevisaoIA(conta)||event.key?.startsWith(prefixoRevogacaoCofreIA(conta)))&&obterContaAtualIA()===conta){atualizar();iniciar();}};
  window.addEventListener('storage',storage);
  removerListener=()=>window.removeEventListener('storage',storage);
}
let principal=null;
function registrar(proximo,opcoes={}) {
  if(principal?.conta&&principal.conta!==proximo.conta){revogar(principal.conta);}
  avancarVersaoSessaoIA();
  principal=proximo;
  iniciarPonte(opcoes.restaurarCofre===true);
}
/** Somente após perfil obtido e sessão conferida pelo AuthProvider. */
export function registrarContaDjangoIA(uid,access,opcoes={}) {
  if(uid&&access)registrar({tipo:'django',conta:`django:${uid}`,access},opcoes);
}
export function registrarContaFirebaseIA(uid,opcoes={}) {
  if(uid)registrar({tipo:'firebase',uid,conta:`firebase:${uid}`},opcoes);
  else encerrarContaIA();
}
export function obterContaAtualIA() {
  try {
    if(principal?.tipo==='firebase')return auth?.currentUser?.uid===principal.uid?principal.conta:null;
    return principal?.tipo==='django'&&principal.access===api.getTokens().access?principal.conta:null;
  } catch { return null; } // SDK/sessão indisponível: falhar fechado.
}
export function obterDetalhesSessaoIA() {
  if(!principal)return null;
  const detalhes={...principal};
  Object.defineProperty(detalhes,'versaoSessao',{value:obterVersaoSessaoIA()});
  return detalhes;
}
export function encerrarContaIA() {
  avancarVersaoSessaoIA();
  encerrarPonte();
  if(principal){revogar(principal.conta);}
  principal=null;
}
