import React from 'react';
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {AppRouterContext} from '../../../../frontend/node_modules/next/dist/shared/lib/app-router-context.shared-runtime.js';
const api=vi.hoisted(()=>({salvar:vi.fn()}));
vi.mock('@/lib/auth-context',()=>({useAuth:()=>({user:{uid:'teste'},loading:false})}));
vi.mock('@/lib/firebase',()=>({auth:{currentUser:{uid:'teste',getIdToken:async()=> 'token'}}}));
vi.mock('@/components/aula-gamificada/api',async original=>({...await original(),buscarCatalogo:async()=>({turmas:[],questoes:[],modalidades:[]}),listarPlanos:async()=>({planos:[]}),salvarPlano:(...a)=>api.salvar(...a)}));
import {ModuloPlanejamento} from '@/components/planejamento/ModuloPlanejamento';
afterEach(()=>{cleanup();vi.clearAllMocks();});
async function iniciar(){
  render(<AppRouterContext.Provider value={{push:vi.fn()}}><ModuloPlanejamento/></AppRouterContext.Provider>);
  fireEvent.click(await screen.findByRole('button',{name:'Criar planejamento anual'}));
  for(const [name,value] of [['Título do plano','Anual teste'],['Disciplina','Arte'],['Série / ano escolar','1º ano'],['Conteúdo / tema','Cores'],['Objetivo de aprendizagem','Comparar cores']])fireEvent.change(screen.getByRole('textbox',{name}),{target:{value}});
  fireEvent.click(screen.getByRole('button',{name:'Meus planejamentos'}));expect(screen.getByText('Salve ou descarte as alterações no editor antes de mudar de área.')).toBeTruthy();
}
it('AN-05 — salvamento confirmado remove aviso anterior de saída',async()=>{
  api.salvar.mockImplementation(async({plano})=>({plano:{...plano,id:'anual',revision:1}}));await iniciar();
  fireEvent.click(screen.getByRole('button',{name:'Salvar planejamento'}));await screen.findByText('Planejamento salvo na nuvem.');
  await waitFor(()=>expect(screen.queryByText('Salve ou descarte as alterações no editor antes de mudar de área.')).toBeNull());
});
it('AN-05 — descartar alterações resolve o aviso sem gravações',async()=>{
  await iniciar();fireEvent.click(screen.getByRole('button',{name:'Descartar alterações locais'}));
  await waitFor(()=>expect(screen.queryByText('Salve ou descarte as alterações no editor antes de mudar de área.')).toBeNull());expect(api.salvar).not.toHaveBeenCalled();
});
