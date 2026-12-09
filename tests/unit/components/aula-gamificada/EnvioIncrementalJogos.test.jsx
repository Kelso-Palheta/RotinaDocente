import React from 'react';
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,within} from '@testing-library/react';
import RelatorioAvaliacao from '@/components/aula-gamificada/RelatorioAvaliacao';
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
const relatorio={revision:1,sala:{codigo:'INC123',modoAplicacao:'remota',finalidade:'avaliativa',fase:'pergunta'},configuracaoCongelada:{bimestre:2,valorMaximo:10},resumoTurma:{concluidos:1,pendentes:0},alunos:[{participanteId:'p1',nome:'Ana',concluida:true,notaFinal:0,envioDiario:{situacao:'sem_alteracao',notaAtual:0}}]};
it('reabrir relatório com zero já enviado indica sem alteração e não oferece novo envio',()=>{
 const fetcher=vi.fn();vi.stubGlobal('fetch',fetcher);
 render(<RelatorioAvaliacao codigo="INC123" relatorioInicial={relatorio}/>);
 expect(within(screen.getByText('Ana').closest('tr')).getByText(/Já enviado.*sem alteração/i)).toBeInTheDocument();
 expect(screen.getByRole('button',{name:/Prévia dos concluídos/})).toBeDisabled();expect(fetcher).not.toHaveBeenCalled();
});
it('prévia sem alterações não permite confirmar nem realiza POST de envio',async()=>{
 const fetcher=vi.fn(async()=>({ok:true,json:async()=>({previa:{parcial:true,semAlteracoes:true,bimestre:2,alteracoes:[],linhasDetalhadas:[{alunoId:'a',alunoNome:'Ana',turmaId:'t',turmaNome:'Turma',colunaNome:'Jogo',valorMaximoColuna:10,notaAtual:0,notaNova:0,acao:'sem_alteracao'}]}})}));vi.stubGlobal('fetch',fetcher);
 const semConferencia={...relatorio,alunos:relatorio.alunos.map(({envioDiario,...a})=>a)};
 render(<RelatorioAvaliacao codigo="INC123" relatorioInicial={semConferencia} obterToken={async()=>'token-sintetico'}/>);
 fireEvent.click(screen.getByRole('button',{name:/Prévia dos concluídos/}));
 await screen.findByText(/Nenhuma nota nova ou alterada para enviar/);
 const confirmar=screen.getByRole('button',{name:'Confirmar sincronização no Diário'});expect(confirmar).toBeDisabled();fireEvent.click(confirmar);expect(fetcher).toHaveBeenCalledTimes(1);
});
it('lote misto identifica enviado e revisão pendente, sem bloquear prévia das mudanças',()=>{
 render(<RelatorioAvaliacao codigo="INC123" relatorioInicial={{...relatorio,alunos:[...relatorio.alunos,{participanteId:'p2',nome:'Bia',concluida:true,notaFinal:7,envioDiario:{situacao:'revisado',notaAtual:10}}]}}/>);
 expect(within(screen.getByText('Bia').closest('tr')).getByText('Nota alterada — conferir envio')).toBeInTheDocument();expect(screen.getByRole('button',{name:/Prévia dos concluídos/})).toBeEnabled();
});
it('contexto bloqueado não é apresentado como nota já enviada sem alteração',()=>{
 render(<RelatorioAvaliacao codigo="INC123" relatorioInicial={{...relatorio,alunos:[{...relatorio.alunos[0],envioDiario:{situacao:'bloqueado',motivo:'Escala incompatível.'}}]}}/>);
 expect(screen.getByRole('alert')).toHaveTextContent(/Há notas com envio bloqueado/);expect(screen.getByText('Escala incompatível.')).toBeInTheDocument();
 expect(screen.queryByText(/Nenhuma nota nova ou alterada para enviar/)).toBeNull();
});
it('revisão com a mesma nota já presente no Diário não exige reenvio só para limpar recibo',()=>{
 render(<RelatorioAvaliacao codigo="INC123" relatorioInicial={{...relatorio,sincronizacaoParcial:{sincronizadas:1,sincronizadaEmMs:1000,pendentesRevisao:['p1']}}}/>);
 expect(screen.queryByText(/Revisões pendentes de envio ao Diário:/)).toBeNull();expect(screen.getByRole('button',{name:/Prévia dos concluídos/})).toBeDisabled();
});
