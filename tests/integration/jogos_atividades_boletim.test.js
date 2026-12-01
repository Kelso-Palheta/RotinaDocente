import {it,expect,vi,beforeEach} from 'vitest';
const f=vi.hoisted(()=>({revogado:false,falhar:false,consulta:vi.fn(),leituras:[]}));
vi.mock('@/lib/aluno/session',()=>({getSessionFromRequest:()=>({loginKey:'ana',nome:'Ana'})}));
vi.mock('@/infraestrutura/aula-gamificada/runtimeServidor',()=>({getAulaGamificadaService:()=>({atividadesAluno:f.consulta})}));
vi.mock('@/lib/firebase-admin',()=>({getAdminDb:()=>({
 doc:p=>({get:async()=>{f.leituras.push(p);if(p.includes('/vinculos/'))return{exists:true,data:()=>({professorUid:'p',turmaId:'t',alunoId:'a',revogado:f.revogado})};return{exists:false};}}),
 collection:p=>({where(){return this;},async get(){return{docs:p==='atividades'?[{id:'ag_JG0001_t',data:()=>({origem:'aula_gamificada',salaCodigo:'JG0001',professorId:'p',turmaIds:['t'],status:'aguardando_publicacao'})},{id:'normal',data:()=>({titulo:'Tarefa normal',professorId:'p',turmaIds:['t'],status:'publicada'})}]:[]};}})
})}));
import {GET} from '@/app/api/aluno/boletim/route';
const req=()=>new Request('http://localhost/api/aluno/boletim?professorUid=p&turmaId=t&alunoId=a');
beforeEach(()=>{f.revogado=false;f.leituras=[];f.consulta.mockReset().mockResolvedValue({atividades:[{id:'ag_JG0001_t',salaCodigo:'JG0001',categoria:'pendentes'}]});});
it('boletim inclui jogo autorizado, evita duplicata e não busca token de atividade para jogo',async()=>{const res=await GET(req());const d=await res.json();expect(res.status).toBe(200);expect(d.jogos[0].salaCodigo).toBe('JG0001');expect(d.atividades.map(a=>a.id)).toEqual(['normal']);expect(f.consulta).toHaveBeenCalledWith({tipo:'aluno',loginKey:'ana'},{professorUid:'p',codigos:['JG0001']});expect(f.leituras.some(p=>p.startsWith('atividades/ag_JG0001_t/tokens'))).toBe(false);});
it('falha de jogos mantém tarefas comuns e informa indisponibilidade',async()=>{f.consulta.mockRejectedValue(Error('Indisponível'));const d=await(await GET(req())).json();expect(d.falhas.jogos).toBe(true);expect(d.atividades[0].id).toBe('normal');});
it('vínculo revogado não consulta jogo nem notas',async()=>{f.revogado=true;expect((await GET(req())).status).toBe(403);expect(f.consulta).not.toHaveBeenCalled();expect(f.leituras).toHaveLength(1);});
