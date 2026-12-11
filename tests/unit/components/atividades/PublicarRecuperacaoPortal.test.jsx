import { fireEvent, render, screen, waitFor, cleanup } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { PublicarRecuperacaoPortal } from '@/components/atividades/PublicarRecuperacaoPortal';
const user={uid:'p',getIdToken:async()=> 'token'};
const previa={hash:'h',turmaNome:'101',anoLetivo:'2026',semestre:'1',alunos:[{alunoId:'a',nome:'Ana',nota:10,publicada:null,status:'alterada'},{alunoId:'b',nome:'Bia',nota:0,publicada:0,status:'sem_alteracao'},{alunoId:'c',nome:'Caio',nota:null,publicada:null,status:'pendente'}]};
let fetchMock;
beforeEach(()=>{fetchMock=vi.fn().mockResolvedValue({ok:true,json:async()=>previa});vi.stubGlobal('fetch',fetchMock);});
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
it('conferência não publica e confirmação envia só selecionados com contexto',async()=>{
 render(<PublicarRecuperacaoPortal user={user} conjuntoId="c"/>);
 fireEvent.click(screen.getByRole('button',{name:'Conferir e publicar recuperação'}));
 await screen.findByText(/Turma 101 · 1º semestre · 2026/);
 expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({acao:'previa',conjuntoId:'c'});
 expect(fetchMock).toHaveBeenCalledTimes(1);
 expect(screen.getByRole('checkbox',{name:'Publicar recuperação de Bia'})).toBeDisabled();
 expect(screen.getByRole('checkbox',{name:'Publicar recuperação de Caio'})).toBeDisabled();
 fetchMock.mockResolvedValueOnce({ok:true,json:async()=>({publicados:1,semAlteracao:0})});
 fireEvent.click(screen.getByRole('button',{name:'Confirmar publicação da recuperação'}));
 await screen.findByText(/1 recuperação/);
 expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({acao:'publicar',conjuntoId:'c',hash:'h',selecionados:['a']});
});
it('seleção vazia não confirma e conflito exige nova prévia',async()=>{
 render(<PublicarRecuperacaoPortal user={user} conjuntoId="c"/>);fireEvent.click(screen.getByText('Conferir e publicar recuperação'));await screen.findByText('Ana');
 fireEvent.click(screen.getByRole('checkbox',{name:'Publicar recuperação de Ana'}));expect(screen.getByText('Confirmar publicação da recuperação')).toBeDisabled();
 fireEvent.click(screen.getByRole('checkbox',{name:'Publicar recuperação de Ana'}));fetchMock.mockResolvedValueOnce({ok:false,status:409,json:async()=>({error:'Gere nova prévia'})});fireEvent.click(screen.getByText('Confirmar publicação da recuperação'));await screen.findByRole('alert');expect(screen.queryByText('Confirmar publicação da recuperação')).not.toBeInTheDocument();
});
it('trocar contexto descarta prévia anterior e não reaplica resposta atrasada',async()=>{
 let resolve;fetchMock.mockImplementationOnce(()=>new Promise(r=>{resolve=r;}));const {rerender}=render(<PublicarRecuperacaoPortal user={user} conjuntoId="c"/>);fireEvent.click(screen.getByText('Conferir e publicar recuperação'));await waitFor(()=>expect(fetchMock).toHaveBeenCalledTimes(1));rerender(<PublicarRecuperacaoPortal user={{...user,uid:'q'}} conjuntoId="outro"/>);resolve({ok:true,json:async()=>previa});await waitFor(()=>expect(screen.queryByText('Ana')).not.toBeInTheDocument());expect(screen.queryByText('Confirmar publicação da recuperação')).not.toBeInTheDocument();
});
