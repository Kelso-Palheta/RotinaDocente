import {describe,expect,it} from 'vitest';
import {validarEntradaCriacaoAnual,montarPromptCriacaoAnual,normalizarAnualCriado} from '@/dominio/aula-gamificada/criacaoAnual';
import {normalizarAnualImportado} from '@/dominio/aula-gamificada/importacaoAnual';
const entrada={modo:'criacao',disciplina:'Arte',anoEscolar:'1º ano EM',anoLetivo:2027,tipo:'normal',solicitacao:'Planeje o ano com leitura de imagens, experimentação e reflexão sobre produções artísticas.'};
const resposta=()=>({bimestres:[1,2,3,4].map(numero=>({numero,conteudos:[`Proposta do período ${numero}`],objetivo:'Investigar e produzir registros'}))});
describe('Criação livre anual separada de importação literal',()=>{
  it('valida contexto e solicitação e ignora identidade/vínculos recebidos',()=>{
    const e=validarEntradaCriacaoAnual({...entrada,uid:'outro',planoId:'antigo',apiKey:'segredo'});
    expect(e).toMatchObject({disciplina:'Arte',anoLetivo:2027});expect(e).not.toHaveProperty('uid');expect(e).not.toHaveProperty('apiKey');
    const prompt=montarPromptCriacaoAnual(e);expect(prompt.systemPrompt).toMatch(/rascunho/i);expect(prompt.systemPrompt).toMatch(/BNCC/);expect(prompt.prompt).toContain(entrada.solicitacao);
  });
  it.each([{solicitacao:'curta'},{solicitacao:'a'.repeat(6001)},{anoLetivo:NaN},{tipo:'inexistente'},{disciplina:''}])('recusa entrada incompleta ou fora do limite %j',extra=>expect(()=>validarEntradaCriacaoAnual({...entrada,...extra})).toThrow());
  it('entrega anual editável não salvo e sem metadados/fatos oficiais inventados',()=>{
    const dados=resposta();dados.id='forjado';dados.bimestres[0].habilidadesBNCC='EM13CODIGO_INVENTADO';
    const r=normalizarAnualCriado(dados,validarEntradaCriacaoAnual(entrada));
    expect(r.rascunho).toMatchObject({integracaoAnual:1,escala:'anual',abrangencia:'planejamento',tipo:'normal',turmaIds:[],questaoIds:[]});
    expect(r.rascunho).not.toHaveProperty('id');expect(r.rascunho).not.toHaveProperty('origem');expect(r.rascunho.etapas[0].curriculo).not.toHaveProperty('habilidadesBNCC');
    expect(r.avisos.join(' ')).toMatch(/revis/i);expect(r.avisos.join(' ')).toMatch(/referências/i);
  });
  it.each([null,{bimestres:[]},{bimestres:[1,1,3,4].map(numero=>({numero,conteudos:['Cores']}))},{bimestres:[1,2,3,4].map(numero=>({numero,conteudos:[]}))}])('recusa resultado incompleto ou períodos inválidos',json=>expect(()=>normalizarAnualCriado(json,entrada)).toThrow());
  it('criação livre não afrouxa a literalidade da importação',()=>{
    expect(()=>normalizarAnualImportado(resposta(),{...entrada,texto:'Currículo fornecido: assuntos diferentes dos gerados.'})).toThrow(/literalmente/);
  });
});
