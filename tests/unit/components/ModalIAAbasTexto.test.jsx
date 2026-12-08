import React from 'react';
import {it,expect,vi,afterEach} from 'vitest';
import {render,screen,cleanup} from '@testing-library/react';
vi.mock('@/hooks/useAIConfig',()=>({useAIConfig:()=>({contaId:'firebase:A',config:null,temChave:false,salvar:vi.fn(),remover:vi.fn(),testar:vi.fn()})}));
import {ModalConectarIA} from '@/components/ai/ModalConectarIA';
afterEach(cleanup);
it('explica recuperação por outra aba da mesma conta e reconexão após fechar todas',()=>{
 render(<ModalConectarIA isOpen onClose={()=>{}}/>);
 expect(screen.getByText(/Novas abas da mesma conta recuperam/i)).toBeTruthy();
 expect(screen.getByText(/fechar todas as abas/i)).toBeTruthy();
});
