import React from 'react';
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
const m=vi.hoisted(()=>({gerar:vi.fn(),pesquisar:vi.fn()}));
vi.mock('@/hooks/useAIConfig',()=>({useAIConfig:()=>({temChave:true,config:{provider:'gemini'}})}));
vi.mock('@/components/ai/ModalConectarIA',()=>({ModalConectarIA:()=>null}));
vi.mock('@/components/aula-gamificada/api',async original=>({...await original(),gerarPlanoAnualIA:(...a)=>m.gerar(...a),pesquisarCurriculoAnualIA:(...a)=>m.pesquisar(...a)}));
import {ImportarPlanoAnual} from '@/components/planejamento/ImportarPlanoAnual';
import {PlanoParaImpressao} from '@/components/planejamento/PlanoParaImpressao';
import {criarRascunho} from '@/components/planejamento/modelos';
afterEach(()=>{cleanup();vi.clearAllMocks();});

it('exige aviso de custo, mostra fontes reais e associação por conteúdo antes de usar rascunho',async()=>{
 const fonte={id:'fonte_1',titulo:'BNCC — Arte',publicador:'basenacionalcomum.mec.gov.br',url:'https://basenacionalcomum.mec.gov.br/',consultadaEm:'2026-12-28'};
 const rascunho={...criarRascunho('normal','anual'),titulo:'Arte pesquisada',contexto:{referenciasBibliograficas:[fonte]},etapas:criarRascunho('normal','anual').etapas.map((e,i)=>({...e,curriculo:{conteudos:`Tema ${i+1}`,objetivos:'Produzir e refletir',fontesPorConteudo:[{conteudo:`Tema ${i+1}`,referencias:['fonte_1']}]}}))};
 m.pesquisar.mockResolvedValue({sintese:'A BNCC orienta o currículo, com contextualização local.',referencias:[fonte]});m.gerar.mockResolvedValue({rascunho,avisos:['Revise as fontes.']});
 const abrir=vi.fn();render(<ImportarPlanoAnual uid="p1" modo="criacao" onCriado={abrir}/>);
 fireEvent.change(screen.getByRole('textbox',{name:'Disciplina'}),{target:{value:'Arte'}});fireEvent.change(screen.getByRole('textbox',{name:'Série / ano escolar'}),{target:{value:'1º ano EM'}});
 fireEvent.click(screen.getByRole('radio',{name:/Pesquisa curricular/}));
 expect(screen.getByRole('link',{name:'Ver preços oficiais'})).toBeTruthy();expect(screen.getByRole('button',{name:'Pesquisar currículos e referências'})).toBeDisabled();expect(m.pesquisar).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole('checkbox',{name:/Entendi que a pesquisa pode gerar cobrança/}));fireEvent.click(screen.getByRole('button',{name:'Pesquisar currículos e referências'}));
 await screen.findByText('BNCC — Arte');expect(screen.getByRole('link',{name:fonte.url})).toBeTruthy();expect(abrir).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole('button',{name:'Gerar proposta com fontes selecionadas'}));await screen.findByRole('heading',{name:'Revise a distribuição por bimestre'});
 expect(m.gerar.mock.calls[0][0].entrada).toMatchObject({modo:'criacao_pesquisada',fontesSelecionadas:['fonte_1']});expect(screen.getAllByText(/Fontes: BNCC — Arte/).length).toBeGreaterThan(0);expect(screen.getByText(/Referências bibliográficas reais/)).toBeTruthy();
 fireEvent.click(screen.getByRole('checkbox',{name:'Conferi a distribuição e quero revisar no editor'}));fireEvent.click(screen.getByRole('button',{name:'Usar rascunho no editor'}));expect(abrir).toHaveBeenCalledWith(rascunho);
});

it('imprime bibliografia e fonte ligada a cada conteúdo',()=>{
 const f={id:'fonte_1',titulo:'Currículo oficial',publicador:'MEC',url:'https://curriculo.gov.br',consultadaEm:'2026-12-28'};
 const p={tipo:'normal',escala:'anual',abrangencia:'planejamento',titulo:'Arte',disciplina:'Arte',anoEscolar:'1º EM',conteudo:'Arte',objetivo:'Criar',contexto:{referenciasBibliograficas:[f]},etapas:[{id:'b1',titulo:'1º bimestre',prazo:'1º bimestre',orientacao:'Revisar',tipo:'desenvolvimento',minutos:null,curriculo:{conteudos:'Grafite',fontesPorConteudo:[{conteudo:'Grafite',referencias:['fonte_1']}]}}]};
 render(<PlanoParaImpressao plano={p}/>);expect(screen.getByText('Referências por conteúdo')).toBeTruthy();expect(screen.getByText('Referências bibliográficas')).toBeTruthy();expect(screen.getByText('Grafite: Currículo oficial')).toBeTruthy();
});
