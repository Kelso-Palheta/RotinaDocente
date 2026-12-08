import React from 'react';
import {it,expect,vi,afterEach} from 'vitest';
import {render,act,cleanup} from '@testing-library/react';
const m=vi.hoisted(()=>({callback:null,registrar:vi.fn(),django:vi.fn(),auth:{currentUser:null,onAuthStateChanged(cb){m.callback=cb;return ()=>{};}}}));
vi.mock('firebase/auth',()=>({onAuthStateChanged:(_,cb)=>{m.callback=cb;return ()=>{};},signInWithPopup:vi.fn(),GoogleAuthProvider:class{},signInWithEmailAndPassword:vi.fn(),createUserWithEmailAndPassword:vi.fn(),signOut:vi.fn(),sendPasswordResetEmail:vi.fn()}));
vi.mock('@/lib/firebase',()=>({auth:m.auth,db:{}}));
vi.mock('@/lib/api-client',()=>({api:{getTokens:()=>({}),auth:{}}}));
vi.mock('@/infraestrutura/consumo/firestoreCliente',()=>({doc:vi.fn(),getDoc:async()=>({exists:()=>true,data:()=>({})}),setDoc:vi.fn()}));
vi.mock('@/infraestrutura/ai/sessaoClienteIA',()=>({registrarContaFirebaseIA:m.registrar,registrarContaDjangoIA:m.django,encerrarContaIA:vi.fn()}));
import {AuthProvider} from '../../../frontend/src/lib/auth-context';
afterEach(()=>{cleanup();vi.clearAllMocks();});
it('AuthProvider real ativa restauração somente depois do callback autenticado',async()=>{
 render(<AuthProvider><div>conteúdo</div></AuthProvider>);expect(m.registrar).not.toHaveBeenCalled();
 const usuario={uid:'A',email:'a@exemplo.test'};m.auth.currentUser=usuario;await act(async()=>m.callback(usuario));expect(m.registrar).toHaveBeenCalledWith('A',{restaurarCofre:true});
});
