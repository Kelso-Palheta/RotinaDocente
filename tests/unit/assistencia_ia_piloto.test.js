import {describe,it,expect,vi} from 'vitest';
import {criarContextoAssistencia,validarSugestao,aplicarSugestao} from '../../frontend/src/dominio/assistencia-ia/piloto';
import {AssistenciaPlanoService} from '../../frontend/src/aplicacao/assistencia-ia/AssistenciaPlanoService';
const plano=()=>({tipo:'normal',abrangencia:'conteudo',escala:'aula',titulo:'Cores',disciplina:'Arte',anoEscolar:'1º ano EM',conteudo:'Cores',objetivo:'Objetivo inicial',contexto:{avaliacao:'',apoios:'diagnóstico pessoal'},etapas:[{id:'etapa1',titulo:'Observar',orientacao:'',minutos:20}],turmaIds:['privada'],alunos:[{nome:'NÃO ENVIAR'}],vinculoAnual:{planoId:'anual',revision:3}});
describe('AU domínio e serviço do piloto',()=>{
 it('projeta apenas conteúdo pedagógico e campos permitidos',()=>{
  const c=criarContextoAssistencia(plano(),'orientacao','etapa1');expect(JSON.stringify(c)).not.toMatch(/privada|NÃO ENVIAR|diagnóstico|anual/);expect(c.etapaId).toBe('etapa1');
 });
 it('recusa dado protegido, etapa inexistente, anual e respostas fora do contrato',()=>{
  expect(()=>criarContextoAssistencia(plano(),'nota')).toThrow();expect(()=>criarContextoAssistencia(plano(),'orientacao','outra')).toThrow();expect(()=>criarContextoAssistencia({...plano(),abrangencia:'planejamento'},'objetivo')).toThrow();
  expect(()=>validarSugestao({texto:'válido',nota:10},criarContextoAssistencia(plano(),'objetivo'))).toThrow();expect(()=>validarSugestao({texto:'a'.repeat(3001)},criarContextoAssistencia(plano(),'objetivo'))).toThrow();
 });
 it('aceite modifica somente destino preservando vínculo anual e original',()=>{
  const p=plano(),base=criarContextoAssistencia(p,'avaliacao'),r=aplicarSugestao(p,{contexto:base,texto:'Observar argumentos'});expect(r.contexto.avaliacao).toBe('Observar argumentos');expect(p.contexto.avaliacao).toBe('');expect(r.vinculoAnual).toEqual(p.vinculoAnual);expect(r.objetivo).toBe(p.objetivo);
 });
 it('descarta edição concorrente e não confunde etapas depois de reordenação',()=>{
  const p=plano(),base=criarContextoAssistencia(p,'objetivo');expect(()=>aplicarSugestao({...p,objetivo:'Mudei'}, {contexto:base,texto:'Proposta'})).toThrow(/mudou/);
  expect(()=>aplicarSugestao({...p,disciplina:'Física'}, {contexto:base,texto:'Proposta'})).toThrow(/mudou/);
 });
 it('exige professor, revisão de dados e uma chamada com saída validada',async()=>{
  const ia={gerar:vi.fn(async()=>({texto:'Comparar cores em duas obras'}))},s=new AssistenciaPlanoService({ia});
  await expect(s.sugerir({tipo:'aluno'},{},{})).rejects.toThrow();await expect(s.sugerir({tipo:'professor',uid:'p'},{contexto:criarContextoAssistencia(plano(),'objetivo')},{})).rejects.toThrow();
  const r=await s.sugerir({tipo:'professor',uid:'p'},{contexto:criarContextoAssistencia(plano(),'objetivo'),revisado:true},{});expect(r.texto).toMatch(/Comparar/);expect(ia.gerar).toHaveBeenCalledTimes(1);expect(ia.gerar.mock.calls[0][0]).not.toMatch(/NÃO ENVIAR|diagnóstico/);
 });
});
