import {it,expect} from 'vitest';
import {validarOrigemDocenteIA,criarAutenticadorDocenteIA} from '@/infraestrutura/ai/acessoDocenteIA';
it('origem exige protocolo coincidente com transporte',()=>{
 const r=new Request('https://app.test/api/corrigir',{headers:{host:'app.test',origin:'http://app.test'}});
 expect(validarOrigemDocenteIA(r)).toBe(false);
});
it('forwarded host não pode substituir Host real ausente',()=>{
 const r=new Request('https://app.test/api/corrigir',{headers:{origin:'https://externo.test','x-forwarded-host':'externo.test'}});
 expect(validarOrigemDocenteIA(r)).toBe(false);
});
it('perfil Django vazio não estabelece identidade docente',async()=>{
 const fetchOriginal=globalThis.fetch;
 try {
  globalThis.fetch=async()=>Response.json({});
  const autenticar=criarAutenticadorDocenteIA({urlDjangoBase:'https://backend.test'});
  const r=await autenticar(new Request('https://app.test/api/corrigir',{headers:{host:'app.test',origin:'https://app.test',authorization:'Bearer ficticio','x-user-ai-auth-provider':'django'}}));
  expect(r.autenticado).toBe(false);
 }finally{globalThis.fetch=fetchOriginal;}
});
