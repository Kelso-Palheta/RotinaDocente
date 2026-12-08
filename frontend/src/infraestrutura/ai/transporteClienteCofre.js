/** Credencial enviada apenas no cadastro explícito; a resposta contém somente descriptor. */
export async function executarOperacaoCofreIA(conta,body,{signal}={}) {
  const {obterHeadersAutenticadosIA}=await import('@/utils/aiHeaders');
  const {obterContaAtualIA,obterVersaoSessaoIA}=await import('./sessaoClienteIA');
  const epoch=obterVersaoSessaoIA();
  const headers=await obterHeadersAutenticadosIA({permitirSemChave:true,contaEsperada:conta,signal});
  if(obterContaAtualIA()!==conta||obterVersaoSessaoIA()!==epoch)throw Error('A conta docente mudou. Tente novamente.');
  const response=await fetch('/api/ai/cofre',{method:'POST',credentials:'same-origin',cache:'no-store',signal,headers:{'Content-Type':'application/json',authorization:headers.authorization,'x-user-ai-auth-provider':headers['x-user-ai-auth-provider']},body:JSON.stringify(body)});
  const dados=await response.json().catch(()=>null);
  if(signal?.aborted||obterContaAtualIA()!==conta||obterVersaoSessaoIA()!==epoch)throw Error('A sessão docente mudou. Nenhuma conexão foi restaurada.');
  if(!response.ok||!dados||!Object.hasOwn(dados,'config')) {
    const mensagem=response.status===409?'A conexão salva mudou. Atualize e tente novamente.':response.status===401||response.status===403?'Entre novamente com sua conta docente.':'Não foi possível acessar o cofre de IA. Tente novamente.';
    throw Object.assign(Error(mensagem),{status:response.status});
  }
  return dados;
}
