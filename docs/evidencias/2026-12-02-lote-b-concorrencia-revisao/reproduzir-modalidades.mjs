import {cenarioLoteB} from '/Users/kelsopalheta/Developer/RotinaDocente/tests/helpers/loteBCenario.js';
import {normalizarQuestao} from '/Users/kelsopalheta/Developer/RotinaDocente/frontend/src/dominio/aula-gamificada/questoes.js';
import {montarConteudo} from '/Users/kelsopalheta/Developer/RotinaDocente/frontend/src/dominio/aula-gamificada/sala.js';
for(const modalidade of ['herois','acerte_perde','memoria'])for(const remoto of [false,true]){
 const c=cenarioLoteB(2,{modalidade:modalidade==='memoria'?'quiz':modalidade,...(remoto?{modoAplicacao:'remota',prazoEmMs:10000,finalidade:'avaliativa'}:{})});
 let q;
 if(modalidade==='memoria'){c.store.docs.get('aulaGamificadaSalas/LTB001').modalidade='memoria';
  let n=0;q=normalizarQuestao({id:'qmem',disciplina:'Ciências',anoEscolar:'6º ano',conteudo:'Água',enunciado:'Associe.',tipo:'pares',dificuldade:'facil',pares:[{esquerda:'SOL',direita:'ESTRELA'},{esquerda:'LUA',direita:'SATELITE'}],explicacao:'Privada'},{gerarId:()=>`m${++n}`});
  c.store.docs.set('aulaGamificadaSalas/LTB001/conteudos/0',montarConteudo(q,modalidade,{codigo:'LTB001',indice:0,segredoSemente:'teste'}));
 }
 await c.service.estado(c.professor,'LTB001');
 const vAntes=c.store.docs.get('aulaGamificadaSalas/LTB001').versaoLeitura;
 const respostas=modalidade==='memoria'?q.pares.flatMap(p=>[{virarId:p.esquerda.id},{virarId:p.direita.id}]):[{alternativaId:'B'}];
 let recibo;
 for(let i=0;i<respostas.length;i++)recibo=(await c.service.responder(c.alunos[0],'LTB001',{rodada:1,requestId:`r_${i}`,resposta:respostas[i]})).recibo;
 const proprio=(await c.service.estado(c.alunos[0],'LTB001')).estado;
 const gravaAntesReplay=c.store.custo.escritas;
 const replay=(await c.service.responder(c.alunos[0],'LTB001',{rodada:1,requestId:`r_${respostas.length-1}`,resposta:respostas.at(-1)})).recibo;
 const replayEscritas=c.store.custo.escritas-gravaAntesReplay;
 const pontos=c.store.docs.get('aulaGamificadaSalas/LTB001/participantes/t:a0').pontos;
 const vPosResposta=c.store.docs.get('aulaGamificadaSalas/LTB001').versaoLeitura;
 const docente=(await c.service.estado(c.professor,'LTB001')).estado;
 let final;
 if(!remoto){await c.service.comandar(c.professor,'LTB001',{acao:'encerrar_rodada',rodada:1,expectedRevision:1,requestId:'enc'});await c.service.comandar(c.professor,'LTB001',{acao:'revelar',rodada:1,expectedRevision:2,requestId:'rev'});final=(await c.service.estado(c.alunos[0],'LTB001')).estado;}
 else final=(await c.service.avancarRemoto(c.alunos[0],'LTB001',{rodada:1,requestId:'av'})).estado;
 console.log(JSON.stringify({modalidade,remoto,proprioRecibo:proprio.eu?.recibo?.reciboId===recibo.reciboId,replayMesmo:replay.reciboId===recibo.reciboId,replayEscritas,pontos,versaoAntes:vAntes,versaoPosResposta:vPosResposta,respondentes:docente.respondentes?.length,finalFase:final.sala?.fase,finalReciboPontos:final.eu?.recibo?.pontos,cacheCompleto:proprio.eu?.recibo?.completo,podeAvancar:proprio.podeAvancar}));
}
{
const c=cenarioLoteB(2,{formatoParticipacao:'grupos',modoRespostaGrupo:'compartilhada',equipes:[{id:'e',nome:'Equipe',participanteIds:['t:a0','t:a1'],representanteParticipanteId:'t:a0',representanteAlunoId:'a0'}]});
c.store.docs.get('aulaGamificadaSalas/LTB001').modalidade='memoria';
for(let i=0;i<2;i++)c.store.docs.get(`aulaGamificadaSalas/LTB001/participantes/t:a${i}`).equipeId='e';
let n=0;const q=normalizarQuestao({id:'qmem',disciplina:'Ciências',anoEscolar:'6º ano',conteudo:'Água',enunciado:'Associe.',tipo:'pares',dificuldade:'facil',pares:[{esquerda:'SOL',direita:'ESTRELA'},{esquerda:'LUA',direita:'SATELITE'}],explicacao:'Privada'},{gerarId:()=>`m${++n}`});
c.store.docs.set('aulaGamificadaSalas/LTB001/conteudos/0',montarConteudo(q,'memoria',{codigo:'LTB001',indice:0,segredoSemente:'teste'}));
await c.service.estado(c.professor,'LTB001');
const viradas=q.pares.flatMap(p=>[p.esquerda.id,p.direita.id]);
for(let i=0;i<viradas.length;i++)await c.service.responder(c.alunos[0],'LTB001',{rodada:1,requestId:`grupo_${i}`,resposta:{virarId:viradas[i]}});
const observador=(await c.service.estado(c.alunos[1],'LTB001')).estado;
const docente=(await c.service.estado(c.professor,'LTB001')).estado;
await c.service.comandar(c.professor,'LTB001',{acao:'encerrar_rodada',rodada:1,expectedRevision:1,requestId:'enc_grupo'});
await c.service.comandar(c.professor,'LTB001',{acao:'revelar',rodada:1,expectedRevision:2,requestId:'rev_grupo'});
const revelado=(await c.service.estado(c.alunos[1],'LTB001')).estado;
console.log(JSON.stringify({modalidade:'memoria_compartilhada',cacheMembroCompleto:observador.eu?.recibo?.completo,cartasEncontradas:observador.eu?.recibo?.cartasEncontradas?.length,pontosAntesRevelar:observador.eu?.pontos,pontosRevelado:revelado.eu?.pontos,respondentes:docente.respondentes?.length}));
}
