import React from 'react';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import {afterEach,it,expect,vi} from 'vitest';
vi.mock('../../../../frontend/node_modules/next/navigation.js',()=>({useRouter:()=>({push:vi.fn(),replace:vi.fn()})}));
vi.mock('@/lib/firebase-aluno',()=>({}));
vi.mock('@/lib/aluno/boletim-pdf',()=>({generateBoletimPDF:vi.fn()}));
import AlunoNotasPage from '@/app/aluno/notas/page';
import {AtividadeJogoCard} from '@/components/aula-gamificada/AtividadeJogoCard';
afterEach(()=>{cleanup();sessionStorage.clear();vi.unstubAllGlobals();});
it('separa arquivos de todas as categorias e preserva aplicações com títulos iguais',async()=>{
 sessionStorage.setItem('aluno_login',JSON.stringify({nome:'Aluno Demo',professorUid:'p',turmaId:'t',alunoId:'a'}));
 const jogos=[
 {id:'ativo',salaCodigo:'JG0001',titulo:'Cores',categoria:'realizadas'},
 {id:'antigo',salaCodigo:'JG0002',titulo:'Cores',categoria:'realizadas',arquivada:true,criadoEmMs:Date.parse('2026-12-03T17:30:00Z')},
 {id:'parcial',salaCodigo:'JG0003',titulo:'Cores',categoria:'encerradas',arquivada:true,criadoEmMs:Date.parse('2026-12-02T17:30:00Z')},
 {id:'publicado',salaCodigo:'JG0004',titulo:'Publicado',categoria:'realizadas',arquivada:true,resultadoPublicado:true},
 {id:'pendente',salaCodigo:'JG0005',titulo:'Legado arquivado',categoria:'pendentes',arquivada:true}];
 vi.stubGlobal('fetch',vi.fn(async url=>({ok:true,json:async()=>String(url).includes('/formularios')?{formularios:[]}:{notas:{},atividades:[],entregas:[],tokens:{},jogos}})));
 render(<AlunoNotasPage/>);
 const historico=await screen.findByRole('button',{name:/Histórico/});
 expect(screen.queryByText('Legado arquivado')).not.toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:/Realizadas/}));
 expect(screen.getAllByText('Cores')).toHaveLength(1);
 fireEvent.click(screen.getByRole('button',{name:/Encerradas/}));
 expect(screen.queryByText('Cores')).not.toBeInTheDocument();
 fireEvent.click(historico);
 expect(screen.getAllByText('Cores')).toHaveLength(2);
 expect(screen.getAllByText('Aplicação arquivada')).toHaveLength(4);
 expect(screen.getByText(/03\/12\/2026.*14:30/)).toBeInTheDocument();
 expect(screen.getByText(/02\/12\/2026.*14:30/)).toBeInTheDocument();
 expect(screen.getByRole('link',{name:'Ver resultado'})).toHaveAttribute('href','/aluno/aula-gamificada?resultado=JG0004');
 expect(screen.getAllByRole('link',{name:'Ver participação'}).map(a=>a.getAttribute('href'))).toContain('/aluno/aula-gamificada/JG0003');
 expect(screen.queryByRole('link',{name:'Jogar atividade'})).not.toBeInTheDocument();
});
it('arquivo sem data não inventa data nem convida a jogar',()=>{
 render(<AtividadeJogoCard atividade={{titulo:'Legado',salaCodigo:'JG0001',arquivada:true,categoria:'encerradas'}}/>);
 expect(screen.getByText('Data de criação indisponível')).toBeInTheDocument();
 expect(screen.getByRole('link',{name:'Ver participação'})).toBeInTheDocument();
});
