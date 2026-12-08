import {it,expect,vi,afterEach} from 'vitest';
import {renderHook,cleanup} from '@testing-library/react';
import {AIConfigContaRepository} from '../../../frontend/src/infraestrutura/ai/AIConfigContaRepository';
import {AIConfig} from '../../../frontend/src/dominio/ai/AIConfig';
import {revogarConexaoIA} from '../../../frontend/src/infraestrutura/ai/revisaoAbasIA';
vi.mock('@/lib/auth-context',()=>({useOptionalAuth:()=>({user:{uid:'A'}})}));
vi.mock('@/infraestrutura/ai/sessaoClienteIA',()=>({obterContaAtualIA:()=> 'firebase:A'}));
import {useAIConfig} from '../../../frontend/src/hooks/useAIConfig';
afterEach(()=>{cleanup();sessionStorage.clear();localStorage.clear();});
it('callback capturado não devolve chave revogada antes de qualquer novo render',()=>{
 new AIConfigContaRepository().salvarLocal(new AIConfig({apiKey:'sintetica-chave-abcdef'}),'firebase:A');
 const {result}=renderHook(()=>useAIConfig());const headers=result.current.getAIHeaders;
 expect(headers()['x-user-ai-key']).toBe('sintetica-chave-abcdef');
 revogarConexaoIA('firebase:A');expect(headers()).toEqual({});
});
