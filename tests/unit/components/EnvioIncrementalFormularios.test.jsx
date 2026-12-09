import React from 'react';
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {EnvioNotasDiario} from '@/components/formularios/EnvioNotasDiario';
afterEach(()=>{cleanup();localStorage.clear();vi.restoreAllMocks();});
it('respostas pendentes não selecionáveis e prévia idêntica não confirma zero lançamentos',async()=>{
 const fetcher=vi.spyOn(globalThis,'fetch').mockImplementation(async url=>Response.json(url.endsWith('/destinos')?{contexto:{turmaId:'t',turmaNome:'103',anoLetivo:2026},alunos:[{alunoId:'a',nome:'Ana',situacao:'disponivel'},{alunoId:'b',nome:'Bia',situacao:'nao_enviado'}],bimestres:[{bimestre:'1',config:{},atividades:[{id:'at',nome:'Auto',max:2}]}]}:url.includes('/envios')?{envios:[],proximoCursor:null}:{planoId:'noop',hash:'hash',semAlteracoes:true,turmaNome:'103',anoLetivo:2026,bimestre:'1',destino:{nome:'Auto',max:2},alteracoes:0,substituicoes:0,alertaTeto:false,linhas:[{alunoId:'a',nome:'Ana',situacao:'apto',notaOrigem:0,valorMaximoOrigem:10,notaAtual:0,notaNova:0,acao:'sem_alteracao'}]}));
 render(<EnvioNotasDiario contaUid="p" aplicacao={{id:'ap',revisao:1,calculoNota:{revisao:1}}} recebidos={1} obterHeaders={async()=>({Authorization:'Bearer sintetico'})}/>);
 expect(fetcher).not.toHaveBeenCalled();fireEvent.click(screen.getByRole('button',{name:'Enviar notas ao Diário'}));await screen.findByLabelText('Bimestre');
 expect(screen.getByLabelText('Selecionar Bia')).toBeDisabled();
 fireEvent.change(screen.getByLabelText('Bimestre'),{target:{value:'1'}});fireEvent.change(screen.getByLabelText('Atividade existente'),{target:{value:'at'}});fireEvent.click(screen.getByLabelText('Selecionar Ana'));fireEvent.click(screen.getByRole('button',{name:'Gerar prévia'}));
 await screen.findByText(/Nenhuma nota nova ou alterada para enviar/);const confirmar=screen.getByRole('button',{name:'Confirmar lançamento de 0 notas'});expect(confirmar).toBeDisabled();fireEvent.click(confirmar);expect(fetcher.mock.calls.some(([url])=>url.endsWith('/confirmar'))).toBe(false);
});
