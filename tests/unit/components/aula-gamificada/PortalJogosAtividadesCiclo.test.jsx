import React from 'react';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import {afterEach,it,expect,vi} from 'vitest';
const mocks=vi.hoisted(()=>({router:{push:vi.fn(),replace:vi.fn()}}));
vi.mock('../../../../frontend/node_modules/next/navigation.js',()=>({useRouter:()=>mocks.router}));
vi.mock('@/lib/firebase-aluno',()=>({}));
vi.mock('@/lib/aluno/boletim-pdf',()=>({generateBoletimPDF:vi.fn()}));
import AlunoNotasPage from '@/app/aluno/notas/page';

function comFormulariosVazios(responderBoletim) {
  return (url, ...args) => {
    if (String(url).split('?')[0] === '/api/aluno/formularios') {
      return Promise.resolve({ ok: true, json: async () => ({ formularios: [], proximoCursor: null }) });
    }
    return responderBoletim(url, ...args);
  };
}

afterEach(()=>{cleanup();sessionStorage.clear();vi.unstubAllGlobals();});
it('portal integra jogos nas mesmas três abas, usando uma consulta de boletim',async()=>{
 sessionStorage.setItem('aluno_login',JSON.stringify({nome:'Ana',professorUid:'p',turmaId:'t',alunoId:'a'}));
 const fetcher=vi.fn(async()=>({ok:true,json:async()=>({notas:{},atividades:[],entregas:[],tokens:{},jogos:[
 {id:'g1',salaCodigo:'JG0001',titulo:'Jogo pendente',modoAplicacao:'remota',categoria:'pendentes'},
 {id:'g2',salaCodigo:'JG0002',titulo:'Jogo realizado',modoAplicacao:'ao_vivo',categoria:'realizadas',resultadoPublicado:true},
 {id:'g3',salaCodigo:'JG0003',titulo:'Jogo encerrado',modoAplicacao:'remota',categoria:'encerradas'}]})}));
 vi.stubGlobal('fetch', vi.fn(comFormulariosVazios(fetcher)));render(<AlunoNotasPage/>);
 expect(await screen.findByRole('link',{name:'Jogar atividade'})).toHaveAttribute('href','/aluno/aula-gamificada/JG0001');
 expect(screen.queryByText('Jogo realizado')).not.toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:/Realizadas/}));
 expect(screen.getByRole('link',{name:'Ver resultado'})).toHaveAttribute('href','/aluno/aula-gamificada?resultado=JG0002');
 fireEvent.click(screen.getByRole('button',{name:/Encerradas/}));
 expect(screen.getByText('Jogo encerrado')).toBeInTheDocument();
 expect(screen.queryByRole('link',{name:'Jogar atividade'})).not.toBeInTheDocument();
 expect(fetcher).toHaveBeenCalledTimes(1);
});
it('indisponibilidade dos jogos não vira lista vazia sem aviso',async()=>{
 sessionStorage.setItem('aluno_login',JSON.stringify({nome:'Ana',professorUid:'p',turmaId:'t',alunoId:'a'}));
 vi.stubGlobal('fetch', vi.fn(comFormulariosVazios(vi.fn(async()=>({ok:true,json:async()=>({notas:{},atividades:[],entregas:[],tokens:{},falhas:{jogos:true}})})))));
 render(<AlunoNotasPage/>);expect(await screen.findByText(/Não foi possível carregar os jogos avaliativos/)).toBeInTheDocument();
});
