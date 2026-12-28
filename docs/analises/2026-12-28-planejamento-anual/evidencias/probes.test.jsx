import React from 'react';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {afterEach,it,expect,vi} from 'vitest';
const mock=vi.hoisted(()=>({obter:vi.fn(),salvar:vi.fn()}));
vi.mock('@/components/aula-gamificada/api',async original=>({...await original(),obterPlano:(...args)=>mock.obter(...args),salvarPlano:(...args)=>mock.salvar(...args)}));
vi.mock('@/hooks/useAIConfig',()=>({useAIConfig:()=>({temChave:false,config:null})}));
vi.mock('@/components/ai/ModalConectarIA',()=>({ModalConectarIA:()=>null}));
import {PlanejarAula} from '@/components/aula-gamificada/PlanejarAula';
import {ImportarPlanoAnual} from '@/components/planejamento/ImportarPlanoAnual';
import {criarRascunho} from '@/components/planejamento/modelos';
import {normalizarAnualImportado} from '@/dominio/aula-gamificada/importacaoAnual';
afterEach(()=>{cleanup();vi.clearAllMocks();});
const base=()=>({...criarRascunho('normal','anual'),id:'auditoria',revision:2,titulo:'Anual sintético',disciplina:'Teste',anoEscolar:'Teste',conteudo:'Conteúdo sintético',objetivo:'Objetivo sintético',etapas:criarRascunho('normal','anual').etapas.map((e,i)=>({...e,curriculo:{conteudos:`Conteúdo ${i+1}`}}))});
// Provas do comportamento observado: não são critérios de aceite da correção.
it('observa limpeza imediata de períodos pela estrutura e restauração pelo descarte',()=>{
 const plano=base();render(<PlanejarAula mostrarLista={false} modoCompleto rascunhoInicial={plano} planoConfirmado={plano}/>);
 fireEvent.click(screen.getByRole('button',{name:'Aplicar estrutura sugerida para o período'}));
 expect(screen.getByRole('textbox',{name:'Conteúdos do período 1'}).value).toBe('');
 expect(screen.queryByRole('dialog')).toBeNull();expect(mock.salvar).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole('button',{name:'Descartar alterações locais'}));
 expect(screen.getByRole('textbox',{name:'Conteúdos do período 1'}).value).toBe('Conteúdo 1');
});
it('observa que erro de abrir anual libera formulário vazio e não oferece repetição no editor',async()=>{
 mock.obter.mockRejectedValue(new Error('Falha sintética de abertura'));
 render(<PlanejarAula mostrarLista={false} modoCompleto planoIdInicial="auditoria" rascunhoInicial={criarRascunho('normal','anual')}/>);
 expect(await screen.findByRole('alert')).toHaveTextContent('Falha sintética de abertura');
 expect(screen.getByRole('textbox',{name:'Título do plano'}).value).toBe('');
 expect(screen.getByRole('button',{name:'Salvar planejamento'})).toBeEnabled();
 expect(screen.queryByRole('button',{name:/Tentar novamente|Reabrir versão atual/})).toBeNull();
});
it('observa que alterar somente ano ou tipo da importação não sinaliza edição pendente',()=>{
 const estado=vi.fn();render(<ImportarPlanoAnual uid="teste" onEstadoEdicao={estado}/>);
 fireEvent.change(screen.getByRole('spinbutton',{name:'Ano letivo'}),{target:{value:'2028'}});
 fireEvent.change(screen.getByRole('combobox',{name:'Tipo de planejamento'}),{target:{value:'gamificado'}});
 expect(estado).toHaveBeenLastCalledWith(false);
});
it('observa que literalidade não garante alocação no bimestre explicitado na fonte',()=>{
 const texto='1º bimestre: Forma alfa\n2º bimestre: Forma beta\n3º bimestre: Forma gama\n4º bimestre: Forma delta';
 const resultado=normalizarAnualImportado({bimestres:['Forma delta','Forma gama','Forma beta','Forma alfa'].map((t,i)=>({numero:i+1,conteudos:[t]}))},{texto,tipo:'normal',disciplina:'Teste',anoEscolar:'Teste',anoLetivo:2026});
 expect(resultado.rascunho.etapas[0].curriculo.conteudos).toBe('Forma delta');
});
