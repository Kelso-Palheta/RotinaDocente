import React from 'react';
import {it,expect,afterEach,vi} from 'vitest';
import {render,screen,within,cleanup} from '@testing-library/react';
import SlideVisual from '@/components/apresentacoes/SlideVisual';
import {normalizarApresentacao} from '@/dominio/apresentacoes/modelo';
vi.mock('next/dynamic',()=>({default:()=>()=> <div>3D simulado</div>}));
afterEach(cleanup);
it('reproduz mudança de coluna quando avança etapa da comparação',()=>{
 const slide={id:'comp',layout:'comparacao',titulo:'Compare',pontos:['A1','A2','B1','B2'],midia:{}};
 const {rerender}=render(<SlideVisual slide={slide} etapa={2}/>);
 expect(within(screen.getByRole('region',{name:'Frente B'})).getByText('A2')).toBeTruthy();
 rerender(<SlideVisual slide={slide} etapa={4}/>);
 expect(within(screen.getByRole('region',{name:'Frente A'})).getByText('A2')).toBeTruthy();
 console.log('REPRO_COMPARACAO: A2 migra de Frente B para Frente A ao revelar outros pontos');
});
it.each(['quiz','solido'])('reproduz imagem validada mas invisível no layout %s',layout=>{
 const p=normalizarApresentacao({titulo:'P',slides:[{id:'s1',layout,titulo:'Slide',subtitulo:'Subtitulo preservado',pontos:['Ponto preservado'],midia:{imagem:'data:image/png;base64,iVBORw0KGgo=',alt:'Imagem pedagógica'},...(layout==='quiz'?{quiz:{pergunta:'Pergunta',alternativas:['A','B','C','D'],correta:0,explicacao:'Explicação'}}:{solido:{forma:'cubo',cor:'#6315D9'}})}]});
 render(<SlideVisual slide={p.slides[0]}/>);
 expect(p.slides[0].midia.imagem).toBeTruthy();
 expect(screen.queryByAltText('Imagem pedagógica')).toBeNull();
 if(layout==='quiz') {expect(screen.queryByText('Subtitulo preservado')).toBeNull();expect(screen.queryByText('Ponto preservado')).toBeNull();}
 console.log('REPRO_MIDIA',layout,'imagem validada ausente do palco');
});
