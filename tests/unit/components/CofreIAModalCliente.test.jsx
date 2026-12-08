import React from 'react';
import {it,expect,vi,beforeEach,afterEach} from 'vitest';
import {render,screen,fireEvent,waitFor,cleanup} from '@testing-library/react';
const m=vi.hoisted(()=>({config:null,salvar:vi.fn(),remover:vi.fn(),testar:vi.fn()}));
vi.mock('@/hooks/useAIConfig',()=>({useAIConfig:()=>({contaId:'firebase:A',config:m.config,temChave:Boolean(m.config),salvar:m.salvar,remover:m.remover,testar:m.testar})}));
import {ModalConectarIA} from '../../../frontend/src/components/ai/ModalConectarIA';
const publica=()=>({mode:'cofre',version:'9b7e6f8a-f416-4adc-8265-73e29b45a42b',provider:'gemini',model:'gemini-3.6-flash',getMaskedKey:()=> 'sk-...1234'});
beforeEach(()=>{m.config=null;vi.clearAllMocks();});afterEach(()=>{cleanup();vi.restoreAllMocks();});
it('consentimento começa desmarcado e cadastro salvo limpa a chave digitada',async()=>{
 m.salvar.mockResolvedValue(publica());const {container}=render(<ModalConectarIA isOpen onClose={()=>{}}/>);
 const check=screen.getByRole('checkbox',{name:'Manter minha IA conectada nesta conta'});expect(check.checked).toBe(false);
 fireEvent.change(container.querySelector('input[type="password"]'),{target:{value:'segredo-sintetico'}});fireEvent.click(check);fireEvent.click(screen.getByRole('button',{name:'Salvar Chave'}));
 await waitFor(()=>expect(m.salvar).toHaveBeenCalledWith(expect.objectContaining({manterConectada:true,apiKey:'segredo-sintetico'})));
 await waitFor(()=>expect(container.querySelector('input[type="password"]').value).toBe(''));
});
it('cofre mostra máscara sem preencher segredo, testa salvo e esquece com confirmação',async()=>{
 m.config=publica();m.remover.mockResolvedValue();m.testar.mockResolvedValue({latencyMs:1,model:'gemini-3.6-flash'});vi.spyOn(window,'confirm').mockReturnValue(true);
 const {container}=render(<ModalConectarIA isOpen onClose={()=>{}}/>);expect(container.querySelector('input[type="password"]').value).toBe('');expect(screen.getByText('sk-...1234')).toBeTruthy();
 fireEvent.click(screen.getByRole('button',{name:'Testar Conexão'}));await waitFor(()=>expect(m.testar).toHaveBeenCalledWith(m.config));
 fireEvent.click(screen.getByRole('button',{name:'Esquecer chave'}));await waitFor(()=>expect(m.remover).toHaveBeenCalled());expect(window.confirm).toHaveBeenCalled();
});
