import { it, expect, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
const f=vi.hoisted(()=>({listar:vi.fn()}));
vi.mock('@/infraestrutura/alunos/registroCliente',()=>({listarAcessosAlunos:(...args)=>f.listar(...args)}));
import { useAcessosPrivados } from '@/hooks/diario/useAcessosPrivados';
it('troca de conta/turma oculta imediatamente logins anteriores, inclusive resposta tardia',async()=>{
 let liberar;f.listar.mockResolvedValueOnce({logins:[{nome:'Ana',login:'privado-a'}]}).mockImplementationOnce(()=>new Promise(r=>{liberar=r;})).mockResolvedValue({logins:[]});
 const alunos=[];
 const {result,rerender}=renderHook(({uid,turmaId})=>useAcessosPrivados(uid,turmaId,alunos),{initialProps:{uid:'a',turmaId:'t'}});
 await waitFor(()=>expect(result.current.Ana).toEqual(['privado-a']));
 rerender({uid:'b',turmaId:'t'});expect(result.current).toEqual({});
 rerender({uid:'b',turmaId:'outra'});expect(result.current).toEqual({});
 liberar({logins:[{nome:'Ana',login:'resposta-antiga'}]});
 await waitFor(()=>expect(f.listar).toHaveBeenCalledTimes(3));expect(result.current).toEqual({});
});
