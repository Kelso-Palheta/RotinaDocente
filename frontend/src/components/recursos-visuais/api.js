export async function recursosApi(obterToken,{id,body,signal}={}){
  const token=await obterToken();
  const response=await fetch(`/api/recursos-visuais${id?`?id=${encodeURIComponent(id)}`:''}`,{method:body?'POST':'GET',headers:{Authorization:`Bearer ${token}`,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,cache:'no-store',signal});
  const dados=await response.json();
  if(!response.ok)throw Object.assign(new Error(dados.message||'Não foi possível concluir. Seu quadro continua aberto.'),{status:response.status});
  return dados;
}
