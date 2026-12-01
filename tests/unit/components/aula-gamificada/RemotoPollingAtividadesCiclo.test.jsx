import {act,renderHook,cleanup} from '@testing-library/react';
import {afterEach,it,expect,vi} from 'vitest';
import {useSalaGamificada} from '@/components/aula-gamificada/useSalaGamificada';
afterEach(()=>{cleanup();vi.useRealTimers();vi.unstubAllGlobals();});
const estado=r=>({sala:{codigo:'JG0001',modoAplicacao:'remota',fase:'pergunta',rodada:r,revision:r,totalRodadas:2},servidorAgora:Date.now()});
it('remoto não faz polling periódico e avança pela rota do aluno',async()=>{
 vi.useFakeTimers();
 const fetcher=vi.fn(async url=>new Response(JSON.stringify({estado:estado(url.endsWith('/avancar')?2:1)}),{status:200,headers:{'content-type':'application/json'}}));
 vi.stubGlobal('fetch',fetcher);
 const{result}=renderHook(()=>useSalaGamificada({codigo:'JG0001',papel:'aluno',contextoUid:'ana'}));
 await act(async()=>{await Promise.resolve();await Promise.resolve();});
 expect(result.current.estado?.modoAplicacao).toBe('remota');
 await act(async()=>{await vi.advanceTimersByTimeAsync(30000);});
 expect(fetcher).toHaveBeenCalledTimes(1);
 await act(async()=>{await result.current.enviarComando('avancar_remoto');});
 expect(fetcher.mock.calls[1][0]).toBe('/api/aula-gamificada/salas/JG0001/avancar');
 expect(JSON.parse(fetcher.mock.calls[1][1].body).rodada).toBe(1);
 expect(result.current.estado.rodada).toBe(2);
});
