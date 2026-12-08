import React from 'react';
import {it,expect,vi,afterEach} from 'vitest';
import {render,screen,fireEvent,waitFor,cleanup} from '@testing-library/react';
const m=vi.hoisted(()=>({consultar:vi.fn(),esquecer:vi.fn(),remover:vi.fn(),config:{provider:'gemini',apiKey:'temporaria-sintetica',getMaskedKey:()=> 'sk-...5678'}}));
const salva={mode:'cofre',version:'9b7e6f8a-f416-4adc-8265-73e29b45a42b',provider:'gemini',model:'modelo',getMaskedKey:()=> 'sk-...1234'};
vi.mock('@/hooks/useAIConfig',()=>({useAIConfig:()=>({contaId:'firebase:A',config:m.config,temChave:true,salvar:vi.fn(),remover:m.remover,testar:vi.fn(),consultarCofre:m.consultar,esquecerCofre:m.esquecer})}));
import {ModalConectarIA} from '../../../frontend/src/components/ai/ModalConectarIA';
afterEach(()=>{cleanup();vi.clearAllMocks();vi.restoreAllMocks();});
it('gerencia chave salva independentemente da temporária e esquece com confirmação',async()=>{
 m.consultar.mockResolvedValue(salva);m.esquecer.mockResolvedValue();vi.spyOn(window,'confirm').mockReturnValue(true);
 render(<ModalConectarIA isOpen onClose={()=>{}}/>);await waitFor(()=>expect(screen.getByRole('button',{name:'Esquecer chave salva'})).toBeTruthy());
 expect(screen.getByText(/sk-...5678/)).toBeTruthy();expect(screen.getByText(/sk-...1234/)).toBeTruthy();fireEvent.click(screen.getByRole('button',{name:'Esquecer chave salva'}));
 await waitFor(()=>expect(m.esquecer).toHaveBeenCalledWith(salva.version));expect(m.remover).not.toHaveBeenCalled();expect(window.confirm).toHaveBeenCalled();
});
