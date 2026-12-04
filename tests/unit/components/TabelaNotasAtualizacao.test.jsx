import React from 'react';
import {it,expect,vi,afterEach} from 'vitest';
import {render,screen,fireEvent,cleanup,waitFor,act} from '@testing-library/react';
import {AcompanhamentoAplicacao} from '@/components/formularios/AcompanhamentoAplicacao';
afterEach(()=>{cleanup();vi.restoreAllMocks();});
it('atualização lenta invalida imediatamente notas antigas e lote em voo',async()=>{
 const dados={aplicacao:{id:'ap',revisao:1,calculoNota:{revisao:1,valorMaximo:10}},contagens:{},destinatarios:[{destId:'d',alunoNome:'Aluno',enviado:true}]};
 let leituras=0,liberarNotas;
 vi.spyOn(globalThis,'fetch').mockImplementation(url=>String(url).includes('/notas?')?new Promise(r=>{liberarNotas=r;}):++leituras===1?Promise.resolve(Response.json(dados)):new Promise(()=>{}));
 render(<AcompanhamentoAplicacao aplicacaoId="ap" obterHeaders={async()=>({})}/>);
 fireEvent.click(await screen.findByRole('button',{name:'Carregar notas'}));await waitFor(()=>expect(liberarNotas).toBeTruthy());
 fireEvent.click(screen.getByRole('button',{name:'Atualizar lista'}));
 await act(async()=>liberarNotas(Response.json({revisaoCalculo:1,valorMaximo:10,notas:[{destId:'d',notaCalculada:{estado:'calculada',nota:9,valorMaximo:10}}]})));
 expect(screen.queryByText('9,00 / 10,00')).toBeNull();
});
