import React from 'react';
import {describe,it,expect,vi,afterEach} from 'vitest';
import {render,screen,fireEvent,cleanup,act} from '@testing-library/react';
import PlayerSlides from '@/components/apresentacoes/PlayerSlides';
import {criarApresentacao} from '@/dominio/apresentacoes/modelo';
vi.mock('@/components/apresentacoes/Solido3D',()=>({default:()=> <p>Sólido 3D</p>}));
afterEach(()=>{cleanup();vi.useRealTimers();});
describe('Player docente',()=>{
 it('avança ideias antes do próximo slide e não expõe notas',()=>{const p=criarApresentacao('Teste');p.slides[0]={...p.slides[1],id:'primeiro',notas:'SEGREDO_DOCENTE'};render(<PlayerSlides projeto={p} onFechar={()=>{}}/>);expect(screen.getByText('Observe um exemplo.')).toBeVisible();expect(screen.queryByText('Compare e explique.')).not.toBeInTheDocument();expect(screen.queryByText('SEGREDO_DOCENTE')).not.toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'Avançar etapa'}));expect(screen.getByText('Compare e explique.')).toBeVisible();expect(screen.getByText('1 / 2')).toBeVisible();});
 it('reprodução automática respeita pausa',()=>{vi.useFakeTimers();const p=criarApresentacao();p.slides=[{...p.slides[1],id:'um'}];render(<PlayerSlides projeto={p} onFechar={()=>{}}/>);fireEvent.click(screen.getByRole('button',{name:'Reprodução automática'}));act(()=>vi.advanceTimersByTime(6500));expect(screen.getByText('Compare e explique.')).toBeVisible();fireEvent.click(screen.getByRole('button',{name:'Pausar'}));act(()=>vi.advanceTimersByTime(13000));expect(screen.queryByText('Aplique o que aprendeu.')).not.toBeInTheDocument();});
 it('quiz revela gabarito somente por ação e não envia respostas',()=>{const p={...criarApresentacao(),slides:[{id:'q',layout:'quiz',titulo:'Pense',pontos:[],midia:{},quiz:{pergunta:'Quanto é 2 + 2?',alternativas:['3','4','5','6'],correta:1,explicacao:'Somamos duas unidades a duas.'}}]};render(<PlayerSlides projeto={p} onFechar={()=>{}}/>);expect(screen.queryByText(/Resposta: B/)).not.toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'Revelar resposta'}));expect(screen.getByText(/Resposta: B/)).toBeVisible();});
});
