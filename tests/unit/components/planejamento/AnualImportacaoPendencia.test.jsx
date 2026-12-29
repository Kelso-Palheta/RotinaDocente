import React from 'react';
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
vi.mock('@/hooks/useAIConfig',()=>({useAIConfig:()=>({temChave:false,config:null})}));
vi.mock('@/components/ai/ModalConectarIA',()=>({ModalConectarIA:()=>null}));
import {ImportarPlanoAnual} from '@/components/planejamento/ImportarPlanoAnual';
afterEach(cleanup);
it('AN-04 — somente ano ou tipo alterado impede saída silenciosa, descarte restaura base',()=>{
  const estado=vi.fn();render(<ImportarPlanoAnual uid="p1" onEstadoEdicao={estado}/>);
  const ano=screen.getByRole('spinbutton',{name:'Ano letivo'}).value;
  fireEvent.change(screen.getByRole('spinbutton',{name:'Ano letivo'}),{target:{value:ano==='2028'?'2029':'2028'}});
  expect(estado).toHaveBeenLastCalledWith(true);
  fireEvent.click(screen.getByRole('button',{name:'Descartar importação'}));expect(estado).toHaveBeenLastCalledWith(false);
  expect(screen.getByRole('spinbutton',{name:'Ano letivo'}).value).toBe(ano);
  fireEvent.change(screen.getByRole('combobox',{name:'Tipo de planejamento'}),{target:{value:'gamificado'}});
  expect(estado).toHaveBeenLastCalledWith(true);
  fireEvent.click(screen.getByRole('button',{name:'Descartar importação'}));
  expect(screen.getByRole('combobox',{name:'Tipo de planejamento'}).value).toBe('normal');expect(estado).toHaveBeenLastCalledWith(false);
});
