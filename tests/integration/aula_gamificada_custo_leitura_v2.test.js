import {it,expect} from 'vitest';
import {cenarioLoteB} from '../helpers/loteBCenario';
for(const n of [1,15,30,60])it(`custo frio/quente e mutações — ${n} alunos e5rodadas`,async()=>{
 const c=cenarioLoteB(n,{rodada:5,totalRodadas:5});const base='aulaGamificadaSalas/LTB001';c.store.docs.set(`${base}/conteudos/4`,structuredClone(c.store.docs.get(`${base}/conteudos/0`)));
 for(let r=1;r<=5;r++)for(let i=0;i<n;i++)c.store.docs.set(`${base}/respostas/${r}_t:a${i}`,{rodada:r,participanteId:`t:a${i}`,pontos:1000,resposta:{alternativaId:'B'},ultimoRecibo:{reciboId:`r${r}_${i}`,rodadaId:String(r),resposta:{alternativaId:'B'}}});
 c.store.zerar();await c.service.estado(c.professor,'LTB001');const frio={...c.store.custo};expect(frio.listas).toBe(2);expect(frio.escritas).toBe(4);
 c.store.zerar();await c.service.estado(c.alunos[0],'LTB001');const aluno={...c.store.custo};expect(aluno.listas).toBe(0);expect(aluno.escritas).toBe(0);expect(aluno.leituras).toBe(6);
 c.store.zerar();await c.service.estado(c.professor,'LTB001');const docente={...c.store.custo};expect(docente.listas).toBe(2);expect(docente.escritas).toBe(0);expect(docente.leituras).toBeLessThanOrEqual(4+6*n);
 c.store.zerar();await c.service.comandar(c.professor,'LTB001',{acao:'encerrar_rodada',expectedRevision:1,rodada:5,requestId:'encerrar'});const comando={...c.store.custo};expect(comando.listas).toBe(2);expect(comando.escritas).toBeGreaterThan(0);
 const d=cenarioLoteB(n);await d.service.estado(d.professor,'LTB001');d.store.zerar();await d.service.responder(d.alunos[0],'LTB001',{rodada:1,requestId:'r',resposta:{alternativaId:'B'}});const resposta={...d.store.custo};expect(resposta.listas).toBe(0);expect(resposta.leituras).toBe(7);expect(resposta.escritas).toBe(2);
 console.info('CUSTO_LOTE_B_V2='+JSON.stringify({n,frio,aluno,docente,resposta,comando,leiturasMinuto5s:(6*n+2)*12,leituras15min5s:(6*n+2)*12*15,leituras50min5s:(6*n+2)*12*50}));
});
it('bootstrap concorrente converge para uma versão única sem alterar controle',async()=>{const c=cenarioLoteB(15);await Promise.all([c.service.estado(c.professor,'LTB001'),c.service.estado(c.alunos[0],'LTB001')]);expect(c.store.docs.get('aulaGamificadaSalas/LTB001').versaoLeitura).toBe(1);expect(c.store.docs.get('aulaGamificadaSalas/LTB001').revision).toBe(1);expect(c.store.custo.tentativas).toBeGreaterThan(1);});
it('estouro de orçamento aborta bootstrap sem projeção parcial',async()=>{const c=cenarioLoteB(),p='aulaGamificadaSalas/LTB001/participantes/t:a0';c.store.docs.set(p,{...c.store.docs.get(p),progresso:{texto:'x'.repeat(900*1024)}});const antes=structuredClone(c.store.docs);await expect(c.service.estado(c.professor,'LTB001')).rejects.toMatchObject({status:503});expect(c.store.docs).toEqual(antes);});
it('snapshot em voo não mistura revisão de comando posterior',async()=>{const c=cenarioLoteB();await c.service.estado(c.professor,'LTB001');const ro=c.store.readOnly.bind(c.store);let executar=true;c.store.readOnly=fn=>ro(async tx=>fn({...tx,get:async p=>{const d=await tx.get(p);if(executar&&p==='aulaGamificadaSalas/LTB001'){executar=false;await c.service.comandar(c.professor,'LTB001',{acao:'encerrar_rodada',expectedRevision:1,rodada:1,requestId:'fechar'});}return d;}}));const d=await c.service.estado(c.alunos[0],'LTB001');expect(d.estado.sala.revision).toBe(1);expect(d.estado.sala.fase).toBe('pergunta');expect(c.store.docs.get('aulaGamificadaSalas/LTB001').revision).toBe(2);});
for(const n of [15,30,60])it(`orçamento da aplicação completa — ${n} alunos`,async()=>{
 const c=cenarioLoteB(n,{fase:'espera',totalRodadas:5}),base='aulaGamificadaSalas/LTB001';
 for(let i=2;i<5;i++)c.store.docs.set(`${base}/conteudos/${i}`,structuredClone(c.store.docs.get(`${base}/conteudos/0`)));
 for(let i=0;i<n;i++)c.store.docs.get(`${base}/participantes/t:a${i}`).entrouEmMs=null;
 c.store.zerar();await c.service.estado(c.professor,'LTB001');const preparacao={...c.store.custo};c.store.zerar();
 for(const aluno of c.alunos)await c.service.entrar(aluno,'LTB001');const entradas={...c.store.custo};c.store.zerar();
 let comandos={leituras:0,escritas:0},respostas={leituras:0,escritas:0};
 async function comando(acao){const s=c.store.docs.get(base);c.store.zerar();await c.service.comandar(c.professor,'LTB001',{acao,expectedRevision:s.revision,rodada:s.rodada,requestId:`${acao}_${s.rodada}`});comandos.leituras+=c.store.custo.leituras;comandos.escritas+=c.store.custo.escritas;}
 await comando('iniciar');
 for(let r=1;r<=5;r++){for(let i=0;i<n;i++){c.store.zerar();await c.service.responder(c.alunos[i],'LTB001',{rodada:r,requestId:`r${r}_${i}`,resposta:{alternativaId:'B'}});respostas.leituras+=c.store.custo.leituras;respostas.escritas+=c.store.custo.escritas;}await comando('encerrar_rodada');await comando('revelar');await comando('ranking');await comando(r<5?'proxima':'encerrar_sala');}
 const operacional=preparacao.leituras+entradas.leituras+respostas.leituras+comandos.leituras,escritas=preparacao.escritas+entradas.escritas+respostas.escritas+comandos.escritas;
 expect(c.store.docs.get(base).fase).toBe('encerrada');expect((await c.service.estado(c.professor,'LTB001')).estado.ranking).toHaveLength(n);
 console.info('ORCAMENTO_APLICACAO_LOTE_B='+JSON.stringify({n,preparacao,entradas,respostas,comandos,operacional,escritas,total15min5s:operacional+(6*n+2)*12*15,total50min5s:operacional+(6*n+2)*12*50,total50min15s:operacional+(6*n+2)*4*50}));
});
