import React from 'react';
import {it,expect,afterEach,vi} from 'vitest';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import PlayerSlides from '@/components/apresentacoes/PlayerSlides';
import {criarApresentacao} from '@/dominio/apresentacoes/modelo';
vi.mock('framer-motion',()=>({useReducedMotion:()=>true,motion:new Proxy({},{get:(_,tag)=>({children,initial,animate,transition,...props})=>React.createElement(tag,props,children)})}));
afterEach(cleanup);
it('setas continuam funcionando após foco nos controles; espaço não duplica ação nativa',()=>{
 const p=criarApresentacao();p.slides=[p.slides[1]];render(<PlayerSlides projeto={p} onFechar={()=>{}}/>);
 const b=screen.getByRole('button',{name:'Tela cheia'});b.focus();fireEvent.keyDown(b,{key:'ArrowRight'});expect(screen.getByText('Compare e explique.')).toBeVisible();fireEvent.keyDown(b,{key:' '});expect(screen.queryByText('Aplique o que aprendeu.')).not.toBeInTheDocument();
});
