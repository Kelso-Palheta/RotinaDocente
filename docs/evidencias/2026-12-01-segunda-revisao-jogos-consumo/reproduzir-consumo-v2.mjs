import { RevisaoAutonomaService } from '../../../frontend/src/aplicacao/revisao-autonoma/RevisaoAutonomaService.js';
import { GoogleConsumoGateway } from '../../../frontend/src/infraestrutura/consumo/GoogleConsumoGateway.js';
import { derivarIdentidadeAtor, executarComContextoConsumo, obterContextoConsumo, atualizarResponsavelConsumo } from '../../../frontend/src/infraestrutura/consumo/contextoServidor.js';
const key='f'.repeat(64);const registros=[];
const store={
 async list(path){registros.push({op:'list',path,responsavel:obterContextoConsumo().responsavelUid});if(path===`alunoLogin/${key}/vinculos`)return [{professorUid:'prof_A'},{professorUid:'prof_B'}];return [];},
 async get(path){registros.push({op:'get',path,responsavel:obterContextoConsumo().responsavelUid});if(path.includes('/vinculos/')){const uid=path.split('/').at(-1);return {professorUid:uid,turmaId:'t',alunoId:'a'};}if(path.endsWith('/turmas/data'))return {turmas:[{id:'t',nome:'Turma',alunos:[{id:'a'}]}]};return null;},
};
await executarComContextoConsumo(derivarIdentidadeAtor({tipo:'aluno',loginKey:key}),()=>new RevisaoAutonomaService({store}).catalogo({tipo:'aluno',loginKey:key}));
console.log(JSON.stringify({caso:'catalogo_dois_professores',registros}));
let liberar;
const gate=new Promise(resolve=>{liberar=resolve});
const ident=derivarIdentidadeAtor({tipo:'aluno',loginKey:key});
await executarComContextoConsumo(ident,async()=>{atualizarResponsavelConsumo('prof_A');const atrasada=gate.then(()=>obterContextoConsumo());atualizarResponsavelConsumo('prof_B');liberar();console.log(JSON.stringify({caso:'callback_A_criado_antes_atualizar_B',identidade:await atrasada}));});
const requests=[];const gw=new GoogleConsumoGateway({projectId:'rotinadocente-test',getAccessToken:async()=> 'mock',agora:()=>new Date('2026-12-01T15:00:00Z'),fetcher:async(_u,req)=>{requests.push(JSON.parse(req.body).filter);return {ok:true,json:async()=>({entries:[]})}}});
for(const [nome,filtro]of [['extremo_2020',{dataInicio:'2020-01-01'}],['data_impossivel',{dataInicio:'2026-99-99'}],['dia_DST',{dataInicio:'2026-11-01',dataFim:'2026-11-01'}],['oito_dias_inclusivos',{dataInicio:'2026-11-01',dataFim:'2026-11-08'}]]){try{await gw.modulos(undefined,filtro);console.log(JSON.stringify({caso:nome,status:'aceito',filtro:requests.at(-1)}));}catch(e){console.log(JSON.stringify({caso:nome,status:e.status,message:e.message}));}}
