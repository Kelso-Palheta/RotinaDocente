import React from 'react';
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
const m=vi.hoisted(()=>({gerar:vi.fn(),pesquisar:vi.fn()}));
vi.mock('@/hooks/useAIConfig',()=>({useAIConfig:()=>({temChave:true,config:{provider:'gemini'}})}));
vi.mock('@/components/ai/ModalConectarIA',()=>({ModalConectarIA:()=>null}));
vi.mock('@/components/aula-gamificada/api',async original=>({...await original(),gerarPlanoAnualIA:(...a)=>m.gerar(...a),pesquisarCurriculoAnualIA:(...a)=>m.pesquisar(...a)}));
import {ImportarPlanoAnual} from '@/components/planejamento/ImportarPlanoAnual';
import {PlanoParaImpressao} from '@/components/planejamento/PlanoParaImpressao';
import {criarRascunho} from '@/components/planejamento/modelos';
afterEach(()=>{cleanup();vi.clearAllMocks();});

it('consulta acervo sem chamada IA e organiza temas com referências no rascunho',async()=>{
 const {consultarAcervo}=await import('@/dominio/aula-gamificada/acervoCurricular');
 const a=consultarAcervo({disciplina:'Arte',anoEscolar:'1º ano',etapaEscolar:'medio'});
 const fonte=a.referencias[0];
 const rascunho={...criarRascunho('normal','anual'),titulo:'Arte do acervo',contexto:{referenciasBibliograficas:[fonte]},etapas:criarRascunho('normal','anual').etapas.map((e,i)=>({...e,curriculo:{conteudos:a.conteudos[i].texto,objetivos:'Produzir e refletir',fontesPorConteudo:[{conteudo:a.conteudos[i].texto,referencias:[fonte.id]}]}}))};
 m.gerar.mockResolvedValue({rascunho,avisos:['Revise as fontes.']});
 const abrir=vi.fn();render(<ImportarPlanoAnual uid="p1" modo="criacao" onCriado={abrir}/>);
 fireEvent.change(screen.getByRole('textbox',{name:'Disciplina'}),{target:{value:'Arte'}});
 fireEvent.change(screen.getByRole('textbox',{name:'Série / ano escolar'}),{target:{value:'1º ano'}});
 fireEvent.click(screen.getByRole('radio',{name:/Acervo curricular gratuito/}));
 expect(screen.queryByRole('textbox',{name:'Solicitação para a IA'})).toBeNull();
 expect(screen.queryByText(/Entendi que a pesquisa pode gerar cobrança/)).toBeNull();
 fireEvent.change(screen.getByRole('combobox',{name:'Etapa escolar'}),{target:{value:'medio'}});
 fireEvent.click(screen.getByRole('button',{name:'Consultar acervo gratuito'}));
 expect(m.pesquisar).not.toHaveBeenCalled();expect(m.gerar).not.toHaveBeenCalled();expect(abrir).not.toHaveBeenCalled();
 expect(screen.getAllByRole('link',{name:fonte.titulo})[0].getAttribute('href')).toBe(fonte.url);
 const boxes=screen.getAllByRole('checkbox');fireEvent.click(boxes[0]);fireEvent.click(boxes[1]);fireEvent.click(boxes[2]);
 expect(screen.getByRole('button',{name:'Organizar temas com IA'})).toBeDisabled();fireEvent.click(boxes[2]);
 fireEvent.click(screen.getByRole('button',{name:'Organizar temas com IA'}));
 await screen.findByRole('heading',{name:'Revise a distribuição por bimestre'});
 expect(m.gerar.mock.calls[0][0].entrada).toMatchObject({modo:'criacao_acervo',etapaEscolar:'medio',conteudoIds:a.conteudos.slice(2).map(c=>c.id)});
 expect(screen.getAllByText(/Fontes: BNCC/).length).toBeGreaterThan(0);
 expect(screen.getByText(/Referências bibliográficas reais/)).toBeTruthy();
 fireEvent.click(screen.getByRole('checkbox',{name:'Conferi a distribuição e quero revisar no editor'}));fireEvent.click(screen.getByRole('button',{name:'Usar rascunho no editor'}));expect(abrir).toHaveBeenCalledWith(rascunho);
});

it('imprime bibliografia e fonte ligada a cada conteúdo',()=>{
 const f={id:'fonte_1',titulo:'Currículo oficial',publicador:'MEC',url:'https://curriculo.gov.br',consultadaEm:'2026-12-28'};
 const p={tipo:'normal',escala:'anual',abrangencia:'planejamento',titulo:'Arte',disciplina:'Arte',anoEscolar:'1º EM',conteudo:'Arte',objetivo:'Criar',contexto:{referenciasBibliograficas:[f]},etapas:[{id:'b1',titulo:'1º bimestre',prazo:'1º bimestre',orientacao:'Revisar',tipo:'desenvolvimento',minutos:null,curriculo:{conteudos:'Grafite',fontesPorConteudo:[{conteudo:'Grafite',referencias:['fonte_1']}]}}]};
 render(<PlanoParaImpressao plano={p}/>);expect(screen.getByText('Referências por conteúdo')).toBeTruthy();expect(screen.getByText('Referências bibliográficas')).toBeTruthy();expect(screen.getByText('Grafite: Currículo oficial')).toBeTruthy();
});
