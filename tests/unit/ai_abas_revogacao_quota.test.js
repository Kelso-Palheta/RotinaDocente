import {it,expect,vi,afterEach} from 'vitest';
import {revogarConexaoIA,obterRevisaoIA} from '../../frontend/src/infraestrutura/ai/revisaoAbasIA';
afterEach(()=>vi.unstubAllGlobals());
it('remove marcador se escrita de nova revisão falhar, invalidando outras abas',()=>{
 let valor='revisao-anterior';vi.stubGlobal('window',{localStorage:{getItem:()=>valor,setItem(){throw Error('quota');},removeItem(){valor=null;}}});
 revogarConexaoIA('firebase:A');expect(obterRevisaoIA('firebase:A')).toBeNull();
});
