import {LoteBStore} from './loteBStore';
import {AulaGamificadaService} from '@/aplicacao/aula-gamificada/AulaGamificadaService';
import {normalizarQuestao} from '@/dominio/aula-gamificada/questoes';
import {montarConteudo} from '@/dominio/aula-gamificada/sala';
export function cenarioLoteB(n=2,extra={}){
 const professor={tipo:'professor',uid:'prof'},alunos=Array.from({length:n},(_,i)=>({tipo:'aluno',loginKey:`login${i}`}));let now=1000;
 const q=normalizarQuestao({id:'q',disciplina:'Ciências',anoEscolar:'6º ano',conteudo:'Água',enunciado:'Identifique.',tipo:'multipla_escolha',dificuldade:'facil',alternativas:[{id:'A',texto:'Um'},{id:'B',texto:'Dois'}],respostaCorreta:'B',explicacao:'Explicação privada'}, {gerarId:()=> 'id'});
 const sala={codigo:'LTB001',professorId:'prof',turmaIds:['t'],roster:alunos.map((_,i)=>`t:a${i}`),titulo:'Sala',modalidade:'quiz',formatoParticipacao:'individual',fase:'pergunta',rodada:1,totalRodadas:2,revision:1,encerraEmMs:10000,tempoSegundos:60,revelado:false,equipes:[],...extra};
 const store=new LoteBStore([['aulaGamificadaSalas/LTB001',sala],['professores/prof/turmas/data',{turmas:[{id:'t',alunos:alunos.map((_,i)=>({id:`a${i}`,nome:`Aluno ${i}`}))}]}]]);
 for(let i=0;i<n;i++){store.docs.set(`alunoLogin/login${i}/vinculos/prof`,{professorUid:'prof',turmaId:'t',alunoId:`a${i}`});store.docs.set(`aulaGamificadaSalas/LTB001/participantes/t:a${i}`,{id:`t:a${i}`,turmaId:'t',alunoId:`a${i}`,nomeExibicao:`Aluno ${i}`,pontos:0,entrouEmMs:1});}
 for(let i=0;i<2;i++)store.docs.set(`aulaGamificadaSalas/LTB001/conteudos/${i}`,montarConteudo({...q,id:`q${i}`},sala.modalidade,{codigo:'LTB001',indice:i,segredoSemente:'semente'}));
 const service=new AulaGamificadaService({store,agora:()=>now,gerarId:()=> 'nova',gerarCodigo:()=> 'LTB002'});
 return{store,service,professor,alunos,sala,tempo:n=>{now=n;}};
}
