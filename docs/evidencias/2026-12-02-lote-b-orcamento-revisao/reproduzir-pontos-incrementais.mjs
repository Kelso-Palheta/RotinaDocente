import {cenarioLoteB} from '/Users/kelsopalheta/Developer/RotinaDocente/tests/helpers/loteBCenario.js';
import {construirAgregados} from '/Users/kelsopalheta/Developer/RotinaDocente/frontend/src/dominio/aula-gamificada/estadoLeitura.js';
import {normalizarQuestao} from '/Users/kelsopalheta/Developer/RotinaDocente/frontend/src/dominio/aula-gamificada/questoes.js';
import {montarConteudo} from '/Users/kelsopalheta/Developer/RotinaDocente/frontend/src/dominio/aula-gamificada/sala.js';
const base='aulaGamificadaSalas/LTB001';
const equipes=[{id:'e1',nome:'E1',participanteIds:['t:a0','t:a1'],representanteParticipanteId:'t:a0',representanteAlunoId:'a0'},{id:'e2',nome:'E2',participanteIds:['t:a2','t:a3'],representanteParticipanteId:'t:a2',representanteAlunoId:'a2'}];
const canonical=v=>JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
async function conferir(c,etapa){await c.service.estado(c.professor,'LTB001');const sala=await c.store.get(base);const ref=construirAgregados({sala,participantes:await c.store.list(`${base}/participantes`),respostas:await c.store.list(`${base}/respostas`)});const got=(await c.store.get(`${base}/projecoes/agregados`)).dados;const ok=canonical(ref)===canonical(got);console.log(JSON.stringify({etapa,ok,pontos:got.pontosEquipes,canônicos:ref.pontosEquipes}));if(!ok)throw Error('DIVERGENCIA_CANONICA');for(let i=0;i<3;i++){c.store.zerar();await c.service.estado(c.professor,'LTB001');if(c.store.custo.escritas!==0)throw Error('POLL_SEM_DELTA_GRAVOU');}}
{
const c=cenarioLoteB(4,{modalidade:'herois',rodada:20,totalRodadas:20,formatoParticipacao:'grupos',modoRespostaGrupo:'compartilhada',equipes});for(let i=0;i<4;i++)c.store.docs.get(`${base}/participantes/t:a${i}`).equipeId=i<2?'e1':'e2';
const c0=c.store.docs.get(`${base}/conteudos/0`);for(let r=1;r<=20;r++){c.store.docs.set(`${base}/conteudos/${r-1}`,structuredClone(c0));if(r<20)for(const e of ['e1','e2'])c.store.docs.set(`${base}/respostas/${r}_eq_${e}`,{rodada:r,participanteId:`eq_${e}`,equipeId:e,pontos:1000,resposta:{alternativaId:'B'},ultimoRecibo:{reciboId:`r${r}${e}`}});}
await conferir(c,'herois_19rodadas_bootstrap');
await c.service.responder(c.alunos[0],'LTB001',{rodada:20,requestId:'h1',resposta:{alternativaId:'A'}});await conferir(c,'herois_primeira_errada');
await c.service.responder(c.alunos[2],'LTB001',{rodada:20,requestId:'h2',resposta:{alternativaId:'B'}});await conferir(c,'herois_outrogrupo_acertou');
await c.service.responder(c.alunos[0],'LTB001',{rodada:20,requestId:'h3',resposta:{alternativaId:'B'}});await conferir(c,'herois_segunda_acerta');
await c.service.comandar(c.professor,'LTB001',{acao:'encerrar_rodada',rodada:20,expectedRevision:1,requestId:'enc'});await c.service.comandar(c.professor,'LTB001',{acao:'revelar',rodada:20,expectedRevision:2,requestId:'rev'});await conferir(c,'herois_revelado');
}
{
const c=cenarioLoteB(4,{formatoParticipacao:'grupos',modoRespostaGrupo:'compartilhada',equipes});c.store.docs.get(base).modalidade='memoria';for(let i=0;i<4;i++)c.store.docs.get(`${base}/participantes/t:a${i}`).equipeId=i<2?'e1':'e2';let n=0;const q=normalizarQuestao({id:'qm',disciplina:'C',anoEscolar:'6º',conteudo:'T',enunciado:'Associe',tipo:'pares',dificuldade:'facil',pares:[{esquerda:'A',direita:'1'},{esquerda:'B',direita:'2'}]},{gerarId:()=>`id${++n}`});c.store.docs.set(`${base}/conteudos/0`,montarConteudo(q,'memoria',{codigo:'LTB001',indice:0,segredoSemente:'s'}));
await conferir(c,'memoria_bootstrap');let seq=0;for(const idx of [0,2])for(const carta of q.pares.flatMap(p=>[p.esquerda.id,p.direita.id])){await c.service.responder(c.alunos[idx],'LTB001',{rodada:1,requestId:`m${++seq}`,resposta:{virarId:carta}});await conferir(c,`memoria_grupo${idx}_virada${seq}`);}
}
