import {auth} from '@/lib/firebase';
import {api} from '@/lib/api-client';
import {AIConfigContaRepository} from './AIConfigContaRepository';
const repo=new AIConfigContaRepository();
let principal=null;
function registrar(proximo) {
  if(principal?.conta&&principal.conta!==proximo.conta)repo.limparLocal(principal.conta);
  principal=proximo;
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
  if(principal)repo.limparLocal(principal.conta);
  principal=null;
}
