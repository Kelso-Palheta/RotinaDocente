import React,{useState} from 'react';
import {render,screen,fireEvent,waitFor,cleanup,act} from '@testing-library/react';
import {it,expect,vi,afterEach} from 'vitest';
import {AssistenciaPlano} from '@/components/assistencia-ia/AssistenciaPlano';
afterEach(cleanup);
const inicial={tipo:'normal',abrangencia:'conteudo',escala:'aula',disciplina:'Arte',anoEscolar:'1º ano EM',conteudo:'Cores',objetivo:'Comparar cores',contexto:{avaliacao:''},etapas:[{id:'e1',titulo:'Prática',orientacao:''}]};
it('aceitar durante carregamento da fila não deixa o painel preso em Consultando',async()=>{
 let resolverSegunda;
 const requisitar=vi.fn(async(_url,op)=>{
   if(JSON.parse(op.body).contexto.campo==='orientacao')return {ok:true,json:async()=>({sugestao:{texto:'Orientação recebida'}})};
   return new Promise(resolve=>{resolverSegunda=resolve;});
 });
 function Editor(){const [plano,setPlano]=useState(inicial);return <AssistenciaPlano plano={plano} onAplicar={setPlano} obterToken={async()=> 'token'} obterCredenciais={async()=>({headers:{'x-user-ai-key':'teste'},contaId:'A',contaAtual:()=> 'A'})} requisitar={requisitar}/>;}
 render(<Editor/>);
 fireEvent.click(screen.getByRole('button',{name:/preencher campos vazios/i}));
 fireEvent.click(screen.getByLabelText(/Revisei o recorte e confirmo/i));
 fireEvent.click(screen.getByRole('button',{name:/consultar ia para vazios/i}));
 await screen.findByText('Orientação recebida');
 await waitFor(()=>expect(requisitar).toHaveBeenCalledTimes(2));
 fireEvent.click(screen.getByRole('button',{name:/aplicar no rascunho/i}));
 await act(async()=>resolverSegunda({ok:true,json:async()=>({sugestao:{texto:'Avaliação recebida'}})}));
 expect(screen.getByRole('status')).not.toHaveTextContent('Aguardando sugestão');
 expect(screen.queryByRole('button',{name:'Consultando...'})).toBeNull();
});
