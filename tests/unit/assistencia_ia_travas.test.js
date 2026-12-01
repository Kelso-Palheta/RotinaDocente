import {describe,it,expect} from 'vitest';
import {
  listarDestinosAssistencia,
  obterDestinosVazios,
  criarContextoAssistencia,
  aplicarSugestao
} from '../../frontend/src/dominio/assistencia-ia/piloto';

const planoBase=()=>({
  tipo:'normal',
  abrangencia:'conteudo',
  escala:'aula',
  titulo:'Cores e Formas',
  disciplina:'Arte',
  anoEscolar:'1º ano EM',
  conteudo:'Cores primárias e secundárias',
  objetivo:'Objetivo inicial do professor',
  contexto:{avaliacao:''},
  etapas:[
    {id:'etapa1',titulo:'Abertura',orientacao:'Apresentar as imagens',minutos:15},
    {id:'etapa2',titulo:'Prática',orientacao:'',minutos:35}
  ],
  vinculoAnual:{planoId:'anual-1',revision:2}
});

describe('AU-13 e AU-14 — Destinos, travas e confirmação de substituição no domínio',()=>{
  it('listarDestinosAssistencia enumera estritamente os 3 destinos e reflete preenchimento e travas',()=>{
    const p=planoBase();
    const destinos=listarDestinosAssistencia(p,{travas:{objetivo:true,etapa1:true}});
    expect(destinos).toHaveLength(4); // objetivo, orientacao_etapa1, orientacao_etapa2, avaliacao
    
    const obj=destinos.find(d=>d.campo==='objetivo');
    expect(obj.rotulo).toBe('Objetivo de aprendizagem');
    expect(obj.vazio).toBe(false);
    expect(obj.travado).toBe(true);

    const et1=destinos.find(d=>d.etapaId==='etapa1');
    expect(et1.vazio).toBe(false);
    expect(et1.travado).toBe(true);

    const et2=destinos.find(d=>d.etapaId==='etapa2');
    expect(et2.vazio).toBe(true);
    expect(et2.travado).toBe(false);

    const av=destinos.find(d=>d.campo==='avaliacao');
    expect(av.vazio).toBe(true);
    expect(av.travado).toBe(false);
  });

  it('obterDestinosVazios retorna apenas destinos vazios e destravados',()=>{
    const p=planoBase();
    const vazios=obterDestinosVazios(p,{travas:{avaliacao:true}});
    expect(vazios).toHaveLength(1);
    expect(vazios[0].etapaId).toBe('etapa2');
  });

  it('aplicarSugestao recusa modificação quando o destino estiver travado',()=>{
    const p=planoBase();
    const contexto=criarContextoAssistencia(p,'objetivo');
    expect(()=>aplicarSugestao(p,{contexto,texto:'Novo objetivo'},{travas:{objetivo:true}}))
      .toThrow(/Campo travado contra alterações/);
  });

  it('aplicarSugestao por padrão (sem opções) recusa substituição de campo preenchido',()=>{
    const p=planoBase();
    const contexto=criarContextoAssistencia(p,'objetivo');
    // Por padrão confirmarSubstituicao é false, não permitindo substituição implícita
    expect(()=>aplicarSugestao(p,{contexto,texto:'Novo objetivo'}))
      .toThrow(/Confirme a substituição/);
  });

  it('aplicarSugestao exige confirmação explícita de substituição se o destino contiver texto prévio',()=>{
    const p=planoBase();
    const contexto=criarContextoAssistencia(p,'objetivo');
    expect(()=>aplicarSugestao(p,{contexto,texto:'Novo objetivo'},{confirmarSubstituicao:false}))
      .toThrow(/Confirme a substituição/);

    const atualizado=aplicarSugestao(p,{contexto,texto:'Novo objetivo'},{confirmarSubstituicao:true});
    expect(atualizado.objetivo).toBe('Novo objetivo');
    expect(p.objetivo).toBe('Objetivo inicial do professor');
  });

  it('aplicarSugestao em campo vazio aplica diretamente mesmo com confirmarSubstituicao false',()=>{
    const p=planoBase();
    const contexto=criarContextoAssistencia(p,'avaliacao');
    const atualizado=aplicarSugestao(p,{contexto,texto:'Rubrica de observação'},{confirmarSubstituicao:false});
    expect(atualizado.contexto.avaliacao).toBe('Rubrica de observação');
  });

  it('trava é estrita por destino: trava em objetivo não afeta avaliação, e trava em etapa1 não afeta etapa2',()=>{
    const p=planoBase();
    const ctxAv=criarContextoAssistencia(p,'avaliacao');
    const atualizadoAv=aplicarSugestao(p,{contexto:ctxAv,texto:'Evidência'},{travas:{objetivo:true}});
    expect(atualizadoAv.contexto.avaliacao).toBe('Evidência');

    const ctxEtapa2=criarContextoAssistencia(p,'orientacao','etapa2');
    const atualizadoEtapa=aplicarSugestao(p,{contexto:ctxEtapa2,texto:'Orientação etapa 2'},{travas:{orientacao_etapa1:true}});
    expect(atualizadoEtapa.etapas.find(e=>e.id==='etapa2').orientacao).toBe('Orientação etapa 2');
  });
});
