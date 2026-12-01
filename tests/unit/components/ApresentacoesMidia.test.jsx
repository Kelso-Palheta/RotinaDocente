import React from 'react';
import {it,expect,vi,afterEach} from 'vitest';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import PlayerSlides from '@/components/apresentacoes/PlayerSlides';
import {criarApresentacao} from '@/dominio/apresentacoes/modelo';
afterEach(()=>{cleanup();vi.restoreAllMocks();});
it('pausa os elementos antigos de áudio e vídeo ao mudar de slide',()=>{
 const parados=[];vi.spyOn(HTMLMediaElement.prototype,'pause').mockImplementation(function(){parados.push(this);});
 const p=criarApresentacao();p.slides=p.slides.map(s=>({...s,midia:{audio:'data:audio/wav;base64,AQIDBA==',video:'data:video/mp4;base64,AQIDBA=='}}));
 render(<PlayerSlides projeto={p} onFechar={()=>{}}/>);const audio=screen.getByLabelText('Narração deste slide'),video=screen.getByLabelText('Vídeo anexado pelo professor');
 fireEvent.click(screen.getByRole('button',{name:'Slide →'}));expect(parados).toContain(audio);expect(parados).toContain(video);
});
