export const prefixoRevogacaoCofreIA=conta=>`rotina_docente_ai_cofre_excluido_v1:${encodeURIComponent(conta)}:`;
export function cofreFoiEsquecido(conta,version) {
  if(typeof window==='undefined'||!('localStorage' in window))return false;
  try{return window.localStorage.getItem(prefixoRevogacaoCofreIA(conta)+version)==='1';}catch{return true;}
}
export function marcarCofreEsquecido(conta,version) {
  if(typeof window==='undefined'||!('localStorage' in window))return null;
  try{window.localStorage.setItem(prefixoRevogacaoCofreIA(conta)+version,'1');return true;}catch{return false;}
}
