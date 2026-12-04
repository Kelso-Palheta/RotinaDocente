import React from 'react';
import {it,expect,vi,afterEach} from 'vitest';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import {AcompanhamentoAplicacao} from '@/components/formularios/AcompanhamentoAplicacao';
import {criarModeloJogosEstudantes} from '@/dominio/formularios/modelosJogosEscolares';
afterEach(()=>{cleanup();vi.restoreAllMocks();});
it('salvar nota preserva estado efetivo e ação de encerrar aplicação aberta',async()=>{
 const ap={id:'ap',revisao:1,estado:'aberta'};
 vi.spyOn(globalThis,'fetch').mockImplementation(async(_url,opts)=>Response.json(opts?.method==='PUT'?{aplicacao:{...ap,revisao:2,calculoNota:{valorMaximo:2,revisao:1}}}:{aplicacao:{...ap,estadoEfetivo:'aberta'},versao:criarModeloJogosEstudantes(),contagens:{},destinatarios:[]}));
 render(<AcompanhamentoAplicacao aplicacaoId="ap" obterHeaders={async()=>({})}/>);
 fireEvent.click(await screen.findByRole('button',{name:'Ativar cálculo'}));
 await screen.findByText(/Cálculo ativo/);
 expect(screen.getByRole('button',{name:'Encerrar aplicação'})).toBeInTheDocument();
});
