import { RevisaoAutonomaService } from '/Users/kelsopalheta/Developer/RotinaDocente/frontend/src/aplicacao/revisao-autonoma/RevisaoAutonomaService.js';
import { criarHandlerRevisaoAutonoma } from '/Users/kelsopalheta/Developer/RotinaDocente/frontend/src/infraestrutura/revisao-autonoma/httpServidor.js';
import { LoteBStore } from '/Users/kelsopalheta/Developer/RotinaDocente/tests/helpers/loteBStore.js';
const ANA = { tipo: 'aluno', loginKey: 'a'.repeat(64) };
const OUTRA = { tipo: 'aluno', loginKey: 'b'.repeat(64) };

function post(path, body, atorKey = ANA.loginKey) {
  return new Request(`http://localhost/api/revisao-autonoma/${path}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: 'http://localhost',
      'x-aluno': atorKey,
    },
    body: JSON.stringify(body),
  });
}

function criarAmbiente({ f = 10, m = 10, d = 10, serie = '8º ano' } = {}) {
  const store = new LoteBStore();
  let seq = 0;
  const service = new RevisaoAutonomaService({ store, agora: () => 5000, gerarId: () => `prg_${++seq}` });

  store.docs.set('professores/p1/turmas/data', {
    turmas: [{ id: 't1', nome: 'Turma 1', alunos: [{ id: 'a1', nome: 'Ana' }] }],
  });
  store.docs.set('professores/p2/turmas/data', {
    turmas: [{ id: 't2', nome: 'Turma 2', alunos: [{ id: 'a2', nome: 'Ana P2' }] }],
  });
  store.docs.set(`alunoLogin/${ANA.loginKey}/vinculos/p1`, { professorUid: 'p1', turmaId: 't1', alunoId: 'a1' });
  store.docs.set(`alunoLogin/${ANA.loginKey}/vinculos/p2`, { professorUid: 'p2', turmaId: 't2', alunoId: 'a2' });

  const adicionar = (uid, turmaId, prefixo, nivel, count, extra = {}) => {
    for (let i = 1; i <= count; i++) {
      const id = `${prefixo}_${nivel}_${i}`;
      store.docs.set(`aulaGamificadaDocentes/${uid}/questoes/${id}`, {
        id,
        professorId: uid,
        disciplina: 'Ciências',
        anoEscolar: serie,
        conteudo: 'Ecologia',
        dificuldade: nivel,
        tipo: 'multipla_escolha',
        status: 'revisada',
        revisaoAutonomaLiberada: true,
        turmaIdsRevisaoAutonoma: [turmaId],
        revision: 1,
        enunciado: `Enunciado secreto ${id}`,
        alternativas: [{ id: 'A', texto: 'Certa' }, { id: 'B', texto: 'Errada' }],
        respostaCorreta: 'A',
        explicacao: `Explicação ${id}`,
        ...extra,
      });
    }
  };

  adicionar('p1', 't1', 'p1q', 'facil', f);
  adicionar('p1', 't1', 'p1q', 'medio', m);
  adicionar('p1', 't1', 'p1q', 'dificil', d);

  // P2 tem o mesmo tema, mas deve ficar isolado
  adicionar('p2', 't2', 'p2q', 'facil', 2);

  // P1 também tem questões de outra série e de pares/ordenação no mesmo tema
  adicionar('p1', 't1', 'em', 'facil', 2, { anoEscolar: '1º ano EM' });
  adicionar('p1', 't1', 'em', 'medio', 2, { anoEscolar: '1º ano EM' });

  store.docs.set('aulaGamificadaDocentes/p1/questoes/par_f', {
    id: 'par_f', professorId: 'p1', disciplina: 'Ciências', anoEscolar: serie, conteudo: 'Ecologia', dificuldade: 'facil',
    tipo: 'pares', status: 'revisada', revisaoAutonomaLiberada: true, turmaIdsRevisaoAutonoma: ['t1'], revision: 1,
    enunciado: 'Pares fáceis', explicacao: 'Ok',
    pares: [{ id: 'pa', esquerda: { id: 'e1', texto: 'Produtor' }, direita: { id: 'd1', texto: 'Planta' } }, { id: 'pb', esquerda: { id: 'e2', texto: 'Consumidor' }, direita: { id: 'd2', texto: 'Herbívoro' } }],
    respostaCorreta: [{ esquerdaId: 'e1', direitaId: 'd1' }, { esquerdaId: 'e2', direitaId: 'd2' }],
  });
  store.docs.set('aulaGamificadaDocentes/p1/questoes/par_d', {
    id: 'par_d', professorId: 'p1', disciplina: 'Ciências', anoEscolar: serie, conteudo: 'Ecologia', dificuldade: 'dificil',
    tipo: 'pares', status: 'revisada', revisaoAutonomaLiberada: true, turmaIdsRevisaoAutonoma: ['t1'], revision: 1,
    enunciado: 'Pares difíceis', explicacao: 'Ok',
    pares: [{ id: 'pc', esquerda: { id: 'e3', texto: 'Decompositor' }, direita: { id: 'd3', texto: 'Fungo' } }, { id: 'pd', esquerda: { id: 'e4', texto: 'Ciclo' }, direita: { id: 'd4', texto: 'Matéria' } }],
    respostaCorreta: [{ esquerdaId: 'e3', direitaId: 'd3' }, { esquerdaId: 'e4', direitaId: 'd4' }],
  });

  const handler = criarHandlerRevisaoAutonoma({
    service,
    autenticar: async (req) => ({ tipo: 'aluno', loginKey: req.headers.get('x-aluno') || ANA.loginKey }),
  });

  return { store, service, handler };
}


for(const [total,f,m,d] of [[1,1,0,0],[25,10,10,5],[26,10,10,6],[60,30,20,10]]){
 const {service,store}=criarAmbiente({f,m,d});
 let atual=(await service.criarSessao(ANA,{professorId:'p1',disciplina:'Ciências',anoEscolar:'8º ano',conteudo:'Ecologia',estrategia:'progressiva',usarTodas:true,requestId:'cr_'+total})).sessao;
 const sid=atual.id;let r=0,respondidas=[],eventos=[];
 while(atual.fase!=='concluida'){
  const faseAtual=atual.faseAtual;
  for(const ev of [...atual.eventos]){
   atual=(await service.abrir(ANA,sid,{eventoId:ev.id,expectedRevision:atual.revision,requestId:'ab_'+(++r)})).sessao;
   const qid=atual.aberto.questao.id;respondidas.push(qid);eventos.push({fase:faseAtual,tipo:ev.tipo,id:qid});
   atual=(await service.responder(ANA,sid,{eventoId:ev.id,questaoId:qid,alternativaId:'A',expectedRevision:atual.revision,requestId:'res_'+(++r)})).sessao;
   atual=(await service.confirmar(ANA,sid,{eventoId:ev.id,expectedRevision:atual.revision,requestId:'cf_'+(++r)})).sessao;
  }
  atual=(await service.avancar(ANA,sid,{expectedRevision:atual.revision,requestId:'av_'+(++r)})).sessao;
 }
 const salvo=store.docs.get(`revisaoAutonomaAlunos/${ANA.loginKey}/sessoes/${sid}`);
 const ranks=respondidas.map(id=>['facil','medio','dificil'].indexOf(salvo.questoes.find(q=>q.id===id).dificuldade));
 console.log(JSON.stringify({caso:'plataforma_fim_a_fim',total,fase:atual.fase,respondidas:respondidas.length,unicas:new Set(respondidas).size,semPerda:respondidas.length===total,ordemGlobal:ranks.every((v,i)=>i===0||v>=ranks[i-1]),acertos:atual.acertos,pontos:atual.pontosJogo,ultimaFase:salvo.fases.at(-1).eventos.map(e=>e.tipo),bytes:JSON.stringify(salvo).length}));
}
