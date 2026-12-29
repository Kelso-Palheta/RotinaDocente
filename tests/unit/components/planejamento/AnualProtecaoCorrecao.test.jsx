import React from 'react';
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
const api=vi.hoisted(()=>({obter:vi.fn(),salvar:vi.fn()}));
vi.mock('@/components/aula-gamificada/api',async original=>({...await original(),obterPlano:(...a)=>api.obter(...a),salvarPlano:(...a)=>api.salvar(...a)}));
import {PlanejarAula} from '@/components/aula-gamificada/PlanejarAula';
import {criarRascunho} from '@/components/planejamento/modelos';
afterEach(()=>{cleanup();vi.clearAllMocks();});
const base=()=>({...criarRascunho('normal','anual'),titulo:'Anual de teste',disciplina:'Arte',anoEscolar:'1º ano',conteudo:'Cores',objetivo:'Comparar cores',etapas:criarRascunho('normal','anual').etapas.map((e,i)=>({...e,curriculo:{conteudos:`Conteúdo ${i+1}`}}))});
it('AN-02 — falha de abertura oferece repetição e retorno sem formulário vazio salvável',async()=>{
  const plano={...base(),id:'anual',revision:3};
  api.obter.mockRejectedValueOnce(Error('Falha de conexão')).mockResolvedValueOnce({plano});
  const voltar=vi.fn();render(<PlanejarAula modoCompleto mostrarLista={false} planoIdInicial="anual" rascunhoInicial={criarRascunho('normal','anual')} onVoltarLista={voltar}/>);
  expect(await screen.findByRole('alert')).toHaveTextContent('Falha de conexão');
  expect(screen.queryByRole('button',{name:'Salvar planejamento'})).toBeNull();
  expect(screen.getByRole('button',{name:'Voltar para meus planejamentos'})).toBeEnabled();
  fireEvent.click(screen.getByRole('button',{name:'Tentar abrir novamente'}));
  await waitFor(()=>expect(screen.getByRole('textbox',{name:'Título do plano'}).value).toBe('Anual de teste'));
  expect(api.obter).toHaveBeenCalledTimes(2);expect(api.salvar).not.toHaveBeenCalled();
});
it('AN-02 — retorno após falha não cria nem salva outro plano',async()=>{
  api.obter.mockRejectedValue(Error('Indisponível'));const voltar=vi.fn();
  render(<PlanejarAula mostrarLista={false} modoCompleto planoIdInicial="anual" rascunhoInicial={base()} onVoltarLista={voltar}/>);
  await screen.findByRole('alert');fireEvent.click(screen.getByRole('button',{name:'Voltar para meus planejamentos'}));
  expect(voltar).toHaveBeenCalledOnce();expect(api.salvar).not.toHaveBeenCalled();
});
it('AN-03 — cancelar sugestão mantém currículo e confirmar permite restaurar rascunho não salvo',()=>{
  const plano=base(),antes=structuredClone(plano);render(<PlanejarAula mostrarLista={false} modoCompleto rascunhoInicial={plano}/>);
  fireEvent.click(screen.getByRole('button',{name:'Aplicar estrutura sugerida para o período'}));
  expect(screen.getByRole('alertdialog',{name:'Substituir estrutura do planejamento'})).toHaveTextContent('4');
  expect(screen.getByRole('textbox',{name:'Conteúdos do período 1'}).value).toBe('Conteúdo 1');
  fireEvent.click(screen.getByRole('button',{name:'Cancelar'}));
  expect(screen.queryByRole('alertdialog')).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:'Aplicar estrutura sugerida para o período'}));
  fireEvent.click(screen.getByRole('button',{name:'Confirmar substituição'}));
  expect(screen.getByRole('textbox',{name:'Conteúdos do período 1'}).value).toBe('');
  fireEvent.change(screen.getByRole('textbox',{name:'Título do plano'}),{target:{value:'Título mantido na restauração'}});
  fireEvent.click(screen.getByRole('button',{name:'Restaurar estrutura anterior'}));
  fireEvent.click(screen.getByRole('button',{name:'Confirmar restauração'}));
  expect(screen.getByRole('textbox',{name:'Conteúdos do período 1'}).value).toBe('Conteúdo 1');
  expect(screen.getByRole('textbox',{name:'Título do plano'}).value).toBe('Título mantido na restauração');
  expect(plano).toEqual(antes);expect(api.salvar).not.toHaveBeenCalled();
});
it('AN-03 — Escape cancela a substituição e preserva os períodos',()=>{
  render(<PlanejarAula mostrarLista={false} modoCompleto rascunhoInicial={base()}/>);
  fireEvent.click(screen.getByRole('button',{name:'Aplicar estrutura sugerida para o período'}));
  fireEvent.keyDown(screen.getByRole('alertdialog'),{key:'Escape'});
  expect(screen.queryByRole('alertdialog')).toBeNull();expect(screen.getByRole('textbox',{name:'Conteúdos do período 1'}).value).toBe('Conteúdo 1');
});
