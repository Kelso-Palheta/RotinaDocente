import {it,expect,vi} from 'vitest';
import {RecursosVisuaisService} from '@/aplicacao/recursos-visuais/RecursosVisuaisService';
it('erro de confirmação do banco não apaga objeto que pode ter sido confirmado',async()=>{
 const excluir=vi.fn(),service=new RecursosVisuaisService({store:{transaction:async()=>{throw Error('Conexão encerrada após possível commit');}},arquivos:{salvar:async()=> 'objeto_privado',excluir}});
 await expect(service.salvar({tipo:'professor',uid:'p1'},{id:'r1',requestId:'req1',expectedRevision:0,titulo:'Mapa',cena:{elements:[],files:{},appState:{}}})).rejects.toThrow();
 expect(excluir).not.toHaveBeenCalled();
});
