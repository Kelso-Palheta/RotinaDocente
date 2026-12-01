import React from 'react';
import {render,fireEvent,screen,cleanup,act} from '@testing-library/react';
import {afterEach,it,expect,vi} from 'vitest';
const m=vi.hoisted(()=>({conta:'firebase:A',testar:vi.fn(),salvar:vi.fn()}));
vi.mock('@/hooks/useAIConfig',()=>({useAIConfig:()=>({contaId:m.conta,config:null,temChave:false,testar:m.testar,salvar:m.salvar,remover:vi.fn()})}));
import {ModalConectarIA} from '@/components/ai/ModalConectarIA';
afterEach(()=>{cleanup();m.conta='firebase:A';vi.clearAllMocks();vi.useRealTimers();});
it('limpa chave digitada e visibilidade quando troca conta sem chave salva',()=>{
 const {container,rerender}=render(<ModalConectarIA isOpen onClose={()=>{}}/>);const input=container.querySelector('input');fireEvent.change(input,{target:{value:'segredo-A'}});expect(input.value).toBe('segredo-A');m.conta='firebase:B';rerender(<ModalConectarIA isOpen onClose={()=>{}}/>);expect(container.querySelector('input').value).toBe('');expect(container.querySelector('input').type).toBe('password');
});
it('resultado tardio de teste não aparece para outra conta',async()=>{
 let resolver;m.testar.mockReturnValue(new Promise(r=>{resolver=r;}));const {container,rerender}=render(<ModalConectarIA isOpen onClose={()=>{}}/>);fireEvent.change(container.querySelector('input'),{target:{value:'segredo-A'}});fireEvent.click(screen.getByRole('button',{name:/Testar conexão/i}));m.conta='firebase:B';rerender(<ModalConectarIA isOpen onClose={()=>{}}/>);await act(async()=>resolver({model:'modelo-da-conta-A',latencyMs:1}));expect(screen.queryByText(/Conexão bem-sucedida/)).toBeNull();
});
it('fechar e reabrir mesma conta invalida resultado anterior',async()=>{
 let resolver;m.testar.mockReturnValue(new Promise(r=>{resolver=r;}));const onClose=vi.fn();const {container,rerender}=render(<ModalConectarIA isOpen onClose={onClose}/>);fireEvent.change(container.querySelector('input'),{target:{value:'chave-anterior'}});fireEvent.click(screen.getByRole('button',{name:/Testar conexão/i}));rerender(<ModalConectarIA isOpen={false} onClose={onClose}/>);rerender(<ModalConectarIA isOpen onClose={onClose}/>);fireEvent.change(container.querySelector('input'),{target:{value:'chave-nova'}});await act(async()=>resolver({model:'modelo-antigo'}));expect(screen.queryByText(/Conexão bem-sucedida/)).toBeNull();expect(container.querySelector('input').value).toBe('chave-nova');
});
