import fs from 'node:fs';
const base = 'https://rotinadocente.vercel.app';
const casos = [
  ['notas_turma_privadas', '/api/formularios/aplicacoes/smoke-publicacao/notas', 401],
  ['inicio', '/', 200], ['jogos', '/aula-gamificada', 200],
  ['portal_jogos', '/aluno/aula-gamificada', 200], ['revisar', '/aluno/revisar', 200],
  ['central', '/avaliacoes', 200], ['central_aluno', '/aluno/formularios/smoke-publicacao', 200],
  ['apresentacoes', '/planejamento/apresentacoes', 200], ['consumo', '/admin/consumo', 200],
  ['catalogo_docente', '/api/aula-gamificada/catalogo', 401],
  ['catalogo_aluno', '/api/revisao-autonoma/catalogo', 401],
  ['formularios_docente', '/api/formularios', 401], ['turmas_formularios', '/api/formularios/turmas', 401],
  ['aplicacoes', '/api/formularios/aplicacoes', 401], ['formularios_aluno', '/api/aluno/formularios', 401],
  ['consumo_privado', '/api/admin/consumo', 401],
  ['adaptacao_sem_sessao', '/api/aula-gamificada/questoes/smoke-publicacao/adaptar', 401, 'POST'],
];
const resultados = await Promise.all(casos.map(async ([nome, path, esperado, method='GET']) => {
  const headers = method==='POST' ? { origin: base, 'content-type':'application/json' } : {};
  const r = await fetch(base+path, { method, headers, ...(method==='POST'?{body:'{}'}:{}), signal:AbortSignal.timeout(30000) });
  const cache = r.headers.get('cache-control') || '';
  await r.arrayBuffer();
  return { nome, path, status:r.status, esperado, cache, ok:r.status===esperado && (esperado!==401 || cache.includes('private') && cache.includes('no-store')) };
}));
const resultado = {base, verificadoEm:new Date().toISOString(), aprovados:resultados.filter(x=>x.ok).length, total:resultados.length, resultados};
fs.writeFileSync(new URL('./smoke.json', import.meta.url), JSON.stringify(resultado,null,2));
console.log(JSON.stringify(resultado));
if (resultados.some(x=>!x.ok)) process.exitCode=1;
