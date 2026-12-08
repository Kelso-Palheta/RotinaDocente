import React from 'react';
import {it,expect,vi,afterEach} from 'vitest';
import {render,screen,fireEvent,waitFor,cleanup} from '@testing-library/react';
const m=vi.hoisted(()=>({remover:vi.fn(),version:'9b7e6f8a-f416-4adc-8265-73e29b45a42b'}));
vi.mock('@/hooks/useAIConfig',()=>({useAIConfig:()=>({contaId:'firebase:A',config:{mode:'cofre',version:m.version,provider:'gemini',model:'modelo',getMaskedKey:()=> 'sk-...1234'},temChave:true,salvar:vi.fn(),remover:m.remover,testar:vi.fn()})}));
import {ModalConectarIA} from '../../../frontend/src/components/ai/ModalConectarIA';
afterEach(()=>{cleanup();vi.clearAllMocks();vi.restoreAllMocks();});
it('confirmar exclusão envia exatamente a versão exibida, mesmo se outra surgir durante confirmação',async()=>{
 const a=m.version;m.remover.mockResolvedValue();vi.spyOn(window,'confirm').mockImplementation(()=>{m.version='fb872109-a1ba-4544-9653-ac9ce8a4a940';return true;});
 render(<ModalConectarIA isOpen onClose={()=>{}}/>);fireEvent.click(screen.getByRole('button',{name:'Esquecer chave'}));await waitFor(()=>expect(m.remover).toHaveBeenCalledWith({versaoEsperada:a}));
});
