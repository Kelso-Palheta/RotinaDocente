import React from 'react';
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
const api=vi.hoisted(()=>({listar:vi.fn(),salvar:vi.fn()}));
vi.mock('@/components/aula-gamificada/api',()=>({listarPlanos:api.listar,obterPlano:vi.fn(),salvarPlano:api.salvar,gerarRequestId:vi.fn(()=> 'ref-save-1')}));
import {PlanejarAula} from '@/components/aula-gamificada/PlanejarAula';
import {criarRascunho} from '@/components/planejamento/modelos';
afterEach(()=>{cleanup();vi.clearAllMocks();});

it('remove apenas o vínculo do tema alterado e permite salvar conteúdo novo sem associação obsoleta',async()=>{
 const fonte={id:'fonte_1',titulo:'Currículo oficial',publicador:'curriculo.gov.br',url:'https://curriculo.gov.br',consultadaEm:'2026-12-28'};
 const base=criarRascunho('normal','anual');const rascunho={...base,titulo:'Arte anual',disciplina:'Arte',anoEscolar:'1º EM',conteudo:'Conteúdos do ano',objetivo:'Objetivo anual',anoLetivo:2027,contexto:{referenciasBibliograficas:[fonte]},etapas:base.etapas.map((e,i)=>i===0?{...e,curriculo:{conteudos:'Tema original',objetivos:'Criar e refletir',fontesPorConteudo:[{conteudo:'Tema original',referencias:['fonte_1']} ]}}:e)};
 api.salvar.mockImplementation(async({plano})=>({plano:{...plano,id:'plano-1',revision:1}}));
 render(<PlanejarAula modoCompleto mostrarLista={false} rascunhoInicial={rascunho}/>);
 fireEvent.change(screen.getByLabelText('Conteúdos do período 1'),{target:{value:'Tema novo'}});
 fireEvent.click(screen.getByRole('button',{name:'Salvar planejamento'}));
 await waitFor(()=>expect(api.salvar).toHaveBeenCalled());
 const salvo=api.salvar.mock.calls[0][0].plano;
 expect(salvo.contexto.referenciasBibliograficas).toHaveLength(1);
 expect(salvo.etapas[0].curriculo.conteudos).toBe('Tema novo');
 expect(salvo.etapas[0].curriculo).not.toHaveProperty('fontesPorConteudo');
});
