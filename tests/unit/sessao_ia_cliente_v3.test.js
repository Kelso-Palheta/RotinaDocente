import {it,expect,vi} from 'vitest';
vi.mock('@/lib/firebase',()=>({auth:{currentUser:null}}));
vi.mock('@/lib/api-client',()=>({api:{getTokens:()=>({access:token})}}));
let token='sessao-A';
import {auth} from '@/lib/firebase';
import {registrarContaDjangoIA,registrarContaFirebaseIA,obterContaAtualIA,encerrarContaIA} from '../../frontend/src/infraestrutura/ai/sessaoClienteIA';
it('Django verificado pelo contexto e Firebase usam namespaces diferentes; token antigo não mantém acesso',()=>{
 registrarContaDjangoIA('42',token);expect(obterContaAtualIA()).toBe('django:42');token='sessao-B';expect(obterContaAtualIA()).toBeNull();
 registrarContaDjangoIA('42',token);auth.currentUser={uid:'42'};expect(obterContaAtualIA()).toBe('django:42');registrarContaFirebaseIA('42');expect(obterContaAtualIA()).toBe('firebase:42');auth.currentUser=null;encerrarContaIA();expect(obterContaAtualIA()).toBeNull();
});
