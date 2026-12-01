import React from 'react';
import {render,screen,fireEvent,waitFor,cleanup,act} from '@testing-library/react';
import {it,expect,vi,afterEach} from 'vitest';
const m=vi.hoisted(()=>({uid:'A'}));
vi.mock('@/hooks/useAIConfig',()=>({useAIConfig:()=>({temChave:true,contaId:m.uid,getAIHeaders:()=>({'x-user-ai-provider':'gemini'})})}));
import {AssistenciaPlano} from '@/components/assistencia-ia/AssistenciaPlano';
const plano={tipo:'normal',abrangencia:'conteudo',escala:'aula',disciplina:'Arte',anoEscolar:'1º ano EM',conteudo:'Cores',objetivo:'Objetivo anterior',contexto:{},etapas:[{id:'e1',titulo:'Observar',orientacao:''}]};
afterEach(()=>{cleanup();m.uid='A';});
const credenciais=async()=>({headers:{'x-user-ai-key':'chave-teste'},contaId:'p1',contaAtual:()=> 'p1'});
const iniciar=()=>{fireEvent.click(screen.getByLabelText(/Revisei o recorte/));fireEvent.click(screen.getByRole('button',{name:'Sugerir com IA'}));};
it('AU prévia acessível não altera plano até aceite; payload não envia plano integral',async()=>{
 const aplicar=vi.fn(),requisitar=vi.fn(async(url,op)=>({ok:true,json:async()=>({sugestao:{contexto:JSON.parse(op.body).contexto,texto:'Comparar duas obras'}})}));
 render(<AssistenciaPlano obterCredenciais={credenciais} plano={plano} onAplicar={aplicar} obterToken={async()=> 'token'} requisitar={requisitar}/>);iniciar();
 await screen.findByText('Comparar duas obras');expect(aplicar).not.toHaveBeenCalled();fireEvent.click(screen.getByRole('checkbox',{name:/Confirmar substituição do texto existente/i}));fireEvent.click(screen.getByRole('button',{name:'Aplicar no rascunho'}));expect(aplicar.mock.calls[0][0].objetivo).toBe('Comparar duas obras');expect(plano.objetivo).toBe('Objetivo anterior');expect(requisitar.mock.calls[0][1].headers.authorization).toBe('Bearer token');
});
it('AU resposta tardia não reaparece após edição manual ou troca de conta',async()=>{
 let resolver;const requisitar=vi.fn(()=>new Promise(r=>{resolver=r;}));const aplicar=vi.fn();
 const props={obterCredenciais:credenciais,plano,onAplicar:aplicar,obterToken:async()=> 'token',requisitar};const {rerender}=render(<AssistenciaPlano {...props}/>);iniciar();await waitFor(()=>expect(requisitar).toHaveBeenCalled());
 rerender(<AssistenciaPlano {...props} plano={{...plano,objetivo:'Edição mais recente'}}/>);
 resolver({ok:true,json:async()=>({sugestao:{contexto:JSON.parse(requisitar.mock.calls[0][1].body).contexto,texto:'Retorno antigo'}})});
 await waitFor(()=>expect(screen.queryByText('Retorno antigo')).toBeNull());expect(aplicar).not.toHaveBeenCalled();
});
it('AU gate informa indisponibilidade sem perder o texto manual',async()=>{
 render(<AssistenciaPlano obterCredenciais={credenciais} plano={plano} onAplicar={vi.fn()} obterToken={async()=> 'token'} requisitar={async()=>({ok:false,json:async()=>({message:'Revisão dos termos pendente'})})}/>);iniciar();expect(await screen.findByRole('alert')).toHaveTextContent('Revisão dos termos pendente');expect(plano.objetivo).toBe('Objetivo anterior');
});
it('AU troca de conta descarta resposta mesmo sem alterar objeto do plano',async()=>{
 let conta='A',resolver;const requisitar=vi.fn(()=>new Promise(r=>{resolver=r;}));
 const obterCredenciais=async()=>({headers:{'x-user-ai-key':'chave-teste'},contaId:conta,contaAtual:()=>conta});
 render(<AssistenciaPlano obterCredenciais={obterCredenciais} plano={plano} onAplicar={vi.fn()} obterToken={async()=> 'token'} requisitar={requisitar}/>);iniciar();await waitFor(()=>expect(requisitar).toHaveBeenCalled());conta='B';
 await act(async()=>resolver({ok:true,json:async()=>({sugestao:{texto:'Conteúdo da conta A'}})}));expect(screen.queryByText('Conteúdo da conta A')).toBeNull();
});
