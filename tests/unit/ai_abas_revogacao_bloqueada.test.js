import {it,expect,vi,afterEach} from 'vitest';
import {revogarConexaoIA} from '../../frontend/src/infraestrutura/ai/revisaoAbasIA';
afterEach(()=>vi.unstubAllGlobals());
it('informa falha quando navegador permite leitura mas bloqueia escrita e remoção',()=>{
 vi.stubGlobal('window',{localStorage:{getItem:()=> 'anterior',setItem(){throw Error();},removeItem(){throw Error();}}});
 expect(revogarConexaoIA('firebase:A')).toBe(false);
});
