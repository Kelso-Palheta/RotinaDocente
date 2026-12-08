import React from 'react';
import {it,expect,vi,afterEach} from 'vitest';
import {render,renderHook,screen,fireEvent,waitFor,cleanup,act} from '@testing-library/react';
const m=vi.hoisted(()=>({cfg:null,erro:'A conexão desta aba foi removida. Feche as outras abas para concluir a desconexão.'}));
vi.mock('@/lib/auth-context',()=>({useOptionalAuth:()=>({user:{uid:'A'}})}));
vi.mock('@/infraestrutura/ai/sessaoClienteIA',()=>({obterContaAtualIA:()=> 'firebase:A'}));
vi.mock('@/aplicacao/ai/AIConfigService',()=>({AIConfigService:class {
 repository={carregarLocal:()=>m.cfg};
 async removerConfiguracao(){m.cfg=null;throw Error(m.erro);}
}}));
import {useAIConfig} from '@/hooks/useAIConfig';
import {ModalConectarIA} from '@/components/ai/ModalConectarIA';
const preparar=()=>{m.cfg={provider:'gemini',apiKey:'sintetica-chave-1234',model:'modelo',isValid:()=>true,getMaskedKey:()=> '••••1234'};};
afterEach(()=>{cleanup();vi.restoreAllMocks();});
it('estado reflete remoção local mesmo se revogação global falhar',async()=>{
 preparar();const {result}=renderHook(()=>useAIConfig());expect(result.current.temChave).toBe(true);
 await act(async()=>{await expect(result.current.remover()).rejects.toThrow('Feche as outras abas');});
 expect(result.current.temChave).toBe(false);
});
it('modal apresenta instrução de fechar outras abas sem rejeição não tratada',async()=>{
 preparar();vi.spyOn(window,'confirm').mockReturnValue(true);const fechar=vi.fn();
 render(<ModalConectarIA isOpen onClose={fechar}/>);fireEvent.click(screen.getByRole('button',{name:'Desconectar'}));
 await waitFor(()=>expect(screen.getByText(m.erro)).toBeTruthy());expect(fechar).not.toHaveBeenCalled();
});
