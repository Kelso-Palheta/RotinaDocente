import React,{useState} from 'react';
import {render,screen,fireEvent,waitFor,cleanup} from '@testing-library/react';
import {it,expect,vi,afterEach} from 'vitest';
import {AssistenciaPlano} from '@/components/assistencia-ia/AssistenciaPlano';
afterEach(cleanup);
const inicial={tipo:'normal',abrangencia:'conteudo',escala:'aula',disciplina:'Arte',anoEscolar:'1º ano EM',conteudo:'Cores',objetivo:'Comparar cores',contexto:{avaliacao:''},etapas:[{id:'e1',titulo:'Prática',orientacao:''}]};
it('aceitar orientação no editor com estado real preserva avaliação ainda não aceita',async()=>{
 const requisitar=vi.fn(async(_url,op)=>({ok:true,json:async()=>({sugestao:{texto:JSON.parse(op.body).contexto.campo==='orientacao'?'Orientação proposta':'Avaliação pendente'}})}));
 function Editor(){const [plano,setPlano]=useState(inicial);return <AssistenciaPlano plano={plano} onAplicar={setPlano} obterToken={async()=> 'token'} obterCredenciais={async()=>({headers:{'x-user-ai-key':'teste'},contaId:'A',contaAtual:()=> 'A'})} requisitar={requisitar}/>;}
 render(<Editor/>);
 fireEvent.click(screen.getByRole('button',{name:/preencher campos vazios/i}));
 fireEvent.click(screen.getByLabelText(/Revisei o recorte e confirmo/i));
 fireEvent.click(screen.getByRole('button',{name:/consultar ia para vazios/i}));
 await screen.findByText('Avaliação pendente');
 await waitFor(()=>expect(requisitar).toHaveBeenCalledTimes(2));
 fireEvent.click(screen.getAllByRole('button',{name:/aplicar no rascunho/i})[0]);
 expect(screen.getByText('Avaliação pendente')).toBeInTheDocument();
});
