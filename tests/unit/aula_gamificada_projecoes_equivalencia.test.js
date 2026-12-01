import {describe,it,expect} from 'vitest';
import {normalizarQuestao} from '@/dominio/aula-gamificada/questoes';
import {montarConteudo,projetarEstado,inicializarTabuleiroEstado} from '@/dominio/aula-gamificada/sala';
import {construirAgregados,construirProjecoes,comporEstadoAluno,comporEstadoDocente} from '@/dominio/aula-gamificada/estadoLeitura';
const canon=v=>JSON.parse(JSON.stringify(v));
const variantes=['quiz','equipes','memoria','associacao','ordenacao','herois','tabuleiro','natacao','acerte_perde','plataforma','resgate'];
const fases=[['espera',false],['pergunta',false],['feedback',false],['feedback',true],['ranking',true],['encerrada',true],['encerrada',false]];
function fixture(variante,fase,revelado,compartilhada){
 const modalidade=['plataforma','resgate'].includes(variante)?'quiz':variante;
 const extra=['memoria','associacao'].includes(modalidade)?{tipo:'pares',pares:[{esquerda:'Lado E',direita:'Lado D'},{esquerda:'Outro E',direita:'Outro D'}]}:modalidade==='ordenacao'?{tipo:'ordenacao',itens:['Primeiro','Segundo'],respostaCorreta:undefined}:{tipo:'multipla_escolha',alternativas:[{id:'A',texto:'Um'},{id:'B',texto:'Dois'}],respostaCorreta:'B'};
 const q=normalizarQuestao({id:'q',disciplina:'Arte',anoEscolar:'6º ano',conteudo:'Tema',dificuldade:'facil',enunciado:'Questão?',explicacao:'Segredo',...extra},{gerarId:(()=>{let n=0;return()=>`p${++n}`;})()});
 const participantes=[{id:'t:a',turmaId:'t',alunoId:'a',nomeExibicao:'Ana',pontos:1500,entrouEmMs:1,equipeId:'e1',presenteConfirmado:true,progresso:{completo:false}},{id:'t:b',turmaId:'t',alunoId:'b',nomeExibicao:'Beto',pontos:500,entrouEmMs:null,equipeId:'e2'}];
 const equipes=[{id:'e1',nome:'Equipe 1',participanteIds:['t:a'],representanteParticipanteId:'t:a',representanteAlunoId:'a'},{id:'e2',nome:'Equipe 2',participanteIds:['t:b'],representanteAlunoId:'b'}];
 const sala={codigo:'EQV001',titulo:'Equivalência',modalidade,experiencia:['plataforma','resgate'].includes(variante)?variante:'padrao',fase,revelado,rodada:2,totalRodadas:3,revision:7,versaoLeitura:3,tempoSegundos:60,encerraEmMs:5000,formatoParticipacao:compartilhada?'grupos':'individual',modoRespostaGrupo:compartilhada?'compartilhada':'individual',equipes,...(modalidade==='tabuleiro'?{tabuleiroEstado:inicializarTabuleiroEstado(equipes)}:{})};
 const conteudo=montarConteudo(q,modalidade,{codigo:sala.codigo,indice:1,segredoSemente:'fixa'});
 const memoria=modalidade==='memoria',recibo={rodadaId:'2',reciboId:'rec',recebidoEmMs:10,...(memoria?{virarId:q.pares[0].esquerda.id,cartasReveladas:[q.pares[0].esquerda.id],cartasVisiveis:[q.pares[0].esquerda.id],cartasEncontradas:[],completo:false}:{resposta:{alternativaId:'B'}}),...(modalidade==='herois'?{estadoHeroi:'tentando',tentativas:1,maxTentativas:3,podeTentarNovamente:true}:{})};
 const registro={id:`2_${compartilhada?'eq_e1':'t:a'}`,rodada:2,participanteId:compartilhada?'eq_e1':'t:a',...(compartilhada?{equipeId:'e1',autoriaAlunoId:'a',autoriaNome:'Ana'}:{}),pontos:1000,ultimoRecibo:recibo,...(memoria?{viradas:[q.pares[0].esquerda.id],encontrados:[],completo:false}:{resposta:{alternativaId:'B'}})};
 const respostas=[registro],todasRespostas=[{id:'1_eq_e1',rodada:1,participanteId:'eq_e1',equipeId:'e1',pontos:500},...respostas];
 return{sala,conteudo,participantes,respostas,todasRespostas,registro};
}
describe('Equivalência HTTP entre materialização e projeção legada',()=>{
 for(const variante of variantes)for(const[fase,revelado]of fases)for(const grupo of [false,true])it(`${variante}/${fase}/${revelado}/${grupo?'grupo':'individual'}`,()=>{
  const f=fixture(variante,fase,revelado,grupo),a=construirAgregados({sala:f.sala,participantes:f.participantes,respostas:f.todasRespostas}),docs=construirProjecoes({sala:f.sala,conteudo:f.conteudo,agregados:a,versaoLeitura:3,agora:1000});
  const esperadoAluno=projetarEstado({...f,ator:{tipo:'aluno'},participante:f.participantes[0],recibo:{...f.registro.ultimoRecibo,pontos:f.registro.pontos},agora:1000});
  expect(canon(comporEstadoAluno({sala:f.sala,projecao:docs.publica,participante:f.participantes[0],registro:f.registro,conteudo:f.conteudo,agora:1000}))).toEqual(canon(esperadoAluno));
  expect(canon(comporEstadoDocente({sala:f.sala,projecao:docs.docente,agora:1000}))).toEqual(canon(projetarEstado({...f,ator:{tipo:'professor'},agora:1000})));
 });
});
