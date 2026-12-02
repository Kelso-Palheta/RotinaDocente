import fs from 'node:fs';
const base = 'https://rotinadocente.vercel.app';
const casos = [
 ['inicio','/',200], ['jogos','/aula-gamificada',200],
 ['portal_jogos','/aluno/aula-gamificada',200], ['revisao_autonoma','/aluno/revisar',200],
 ['consumo','/admin/consumo',200], ['api_consumo','/api/admin/consumo',401],
 ['capacidade_admin','/api/admin/consumo?verificar=1',401],
 ['catalogo_docente','/api/aula-gamificada/catalogo',401],
 ['catalogo_aluno','/api/revisao-autonoma/catalogo',401],
 ['token_invalido','/api/admin/consumo',401,{Authorization:'Bearer invalid-release-smoke'}],
];
const resultados = await Promise.all(casos.map(async ([nome,path,esperado,headers={}]) => {
 const r=await fetch(base+path,{headers,redirect:'follow',signal:AbortSignal.timeout(30000)});
 const cache=r.headers.get('cache-control')||'';
 const privado=esperado===401;
 await r.arrayBuffer();
 return {nome,path,status:r.status,esperado,cache,ok:r.status===esperado&&(!privado||cache.includes('private')&&cache.includes('no-store'))};
}));
const saida={base,verificadoEm:new Date().toISOString(),aprovados:resultados.filter(r=>r.ok).length,total:resultados.length,resultados};
fs.writeFileSync(new URL('./smoke.json',import.meta.url),JSON.stringify(saida,null,2)+'\n');
console.log(JSON.stringify(saida));
if(resultados.some(r=>!r.ok))process.exitCode=1;
