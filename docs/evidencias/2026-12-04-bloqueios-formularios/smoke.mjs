/** Smoke sem sessão: nunca lança ou publica notas acadêmicas. */
import fs from 'node:fs';
const base = process.env.SMOKE_BASE || 'https://rotinadocente.vercel.app';
if (!/^https:\/\/rotinadocente(?:-[a-z0-9]+-kelso-palhetas-projects)?\.vercel\.app$/.test(base)) throw Error('Destino de smoke não autorizado.');
const casos = [
  ['inicio','/',200], ['diario','/diario',200], ['central','/avaliacoes',200], ['portal','/aluno',200],
  ['notas_turma','/api/formularios/aplicacoes/smoke-publicacao/notas',401,'GET',true],
  ['diario_destinos','/api/formularios/aplicacoes/smoke-publicacao/diario/destinos',401,'GET',true],
  ['diario_historico','/api/formularios/aplicacoes/smoke-publicacao/diario/envios',401,'GET',true],
  ['diario_previa','/api/formularios/aplicacoes/smoke-publicacao/diario/previa',401,'POST',true],
  ['diario_confirmar','/api/formularios/aplicacoes/smoke-publicacao/diario/confirmar',401,'POST',true],
  ['diario_desfazer','/api/formularios/aplicacoes/smoke-publicacao/diario/desfazer/previa',401,'POST',true],
  ['exclusao_sem_sessao','/api/formularios/aplicacoes/smoke-publicacao',401,'DELETE',true],
  ['publicar_sem_sessao','/api/publicar-notas',401,'POST'],
  ['boletim_sem_sessao','/api/aluno/boletim',401],
  ['formularios_docente','/api/formularios',401,'GET',true],
  ['formularios_aluno','/api/aluno/formularios',401,'GET',true],
  ['consumo_privado','/api/admin/consumo',401,'GET',true],
  ['jogos','/aula-gamificada',200], ['portal_jogos','/aluno/aula-gamificada',200],
  ['catalogo_docente','/api/aula-gamificada/catalogo',401,'GET',true],
  ['catalogo_aluno','/api/revisao-autonoma/catalogo',401,'GET',true],
];
const resultados = await Promise.all(casos.map(async ([nome,pathname,esperado,method='GET',privado=false]) => {
  try {
    const response = await fetch(base+pathname,{method,headers:['POST','DELETE'].includes(method)?{origin:base,'content-type':'application/json'}:{},...(['POST','DELETE'].includes(method)?{body:'{}'}:{}),signal:AbortSignal.timeout(30000)});
    const cache=response.headers.get('cache-control')||'';
    await response.arrayBuffer();
    return {nome,pathname,status:response.status,esperado,cache,ok:response.status===esperado&&(!privado||cache.includes('private')&&cache.includes('no-store'))};
  } catch { return {nome,pathname,esperado,ok:false,erro:'Falha de transporte'}; }
}));
const resultado={base,verificadoEm:new Date().toISOString(),aprovados:resultados.filter(r=>r.ok).length,total:resultados.length,resultados};
fs.writeFileSync(new URL('./smoke.json',import.meta.url),JSON.stringify(resultado,null,2)+'\n');
console.log(JSON.stringify(resultado));
if(resultados.some(r=>!r.ok))process.exitCode=1;
