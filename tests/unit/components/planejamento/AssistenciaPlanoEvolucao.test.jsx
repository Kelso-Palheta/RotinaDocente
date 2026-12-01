import React from 'react';
import {render,screen,fireEvent,waitFor,cleanup} from '@testing-library/react';
import {describe,it,expect,vi,afterEach} from 'vitest';
import {AssistenciaPlano} from '@/components/assistencia-ia/AssistenciaPlano';

const plano={
  tipo:'normal',
  abrangencia:'conteudo',
  escala:'aula',
  disciplina:'Arte',
  anoEscolar:'1º ano EM',
  conteudo:'Cores e Pintura',
  objetivo:'Objetivo prévio do docente',
  contexto:{avaliacao:''},
  etapas:[
    {id:'e1',titulo:'Apresentação',orientacao:'Expor obras'},
    {id:'e2',titulo:'Atividade Prática',orientacao:''}
  ]
};

afterEach(()=>{cleanup();});

const credenciais=async()=>({
  headers:{'x-user-ai-key':'chave-teste'},
  contaId:'prof-1',
  contaAtual:()=>'prof-1'
});

describe('AU-15 e AU-16 — Correções: confirmação explícita, revisão de vazios, fila e travas por destino',()=>{
  it('proposta para texto preenchido inicia confirmação desmarcada e aplicar desabilitado; nova proposta exige novo aceite',async()=>{
    let chamada=0;
    const requisitar=vi.fn(async(url,op)=>({
      ok:true,
      json:async()=>({sugestao:{contexto:JSON.parse(op.body).contexto,texto:`Sugestão ${++chamada}`}})
    }));
    const aplicar=vi.fn();

    render(
      <AssistenciaPlano
        obterCredenciais={credenciais}
        plano={plano}
        onAplicar={aplicar}
        obterToken={async()=>'token'}
        requisitar={requisitar}
      />
    );

    // Dispara 1ª sugestão para 'objetivo' (preenchido com 'Objetivo prévio do docente')
    fireEvent.click(screen.getByLabelText(/Revisei o recorte/));
    fireEvent.click(screen.getByRole('button',{name:/sugerir com ia/i}));

    await screen.findByText('Sugestão 1');
    const checkSubstituir=screen.getByRole('checkbox',{name:/confirmar substituição/i});
    
    // 1. CONFIRMAÇÃO DEVE INICIAR DESMARCADA
    expect(checkSubstituir).not.toBeChecked();

    // 2. BOTÃO DE APLICAR DEVE ESTAR DESABILITADO ENQUANTO NÃO CONFIRMADO
    const botaoAplicar=screen.getByRole('button',{name:/aplicar no rascunho/i});
    expect(botaoAplicar).toBeDisabled();

    // 3. Marca confirmação e aplica
    fireEvent.click(checkSubstituir);
    expect(checkSubstituir).toBeChecked();
    expect(botaoAplicar).not.toBeDisabled();
    fireEvent.click(botaoAplicar);
    expect(aplicar).toHaveBeenCalledTimes(1);
    expect(aplicar.mock.calls[0][0].objetivo).toBe('Sugestão 1');

    // 4. Nova proposta para campo que continua preenchido deve reiniciar desmarcada
    fireEvent.click(screen.getByLabelText(/Revisei o recorte/));
    fireEvent.click(screen.getByRole('button',{name:/sugerir com ia/i}));
    await screen.findByText('Sugestão 2');
    const checkSubstituir2=screen.getByRole('checkbox',{name:/confirmar substituição/i});
    expect(checkSubstituir2).not.toBeChecked();
    expect(screen.getByRole('button',{name:/aplicar no rascunho/i})).toBeDisabled();
  });

  it('vazios sem revisão: zero chamadas; alteração de destinos ou plano revoga revisão',async()=>{
    const requisitar=vi.fn();
    const obterToken=vi.fn(async()=>'token');
    const obterCreds=vi.fn(credenciais);

    const {rerender}=render(
      <AssistenciaPlano
        obterCredenciais={obterCreds}
        plano={plano}
        onAplicar={vi.fn()}
        obterToken={obterToken}
        requisitar={requisitar}
      />
    );

    fireEvent.click(screen.getByRole('button',{name:/preencher campos vazios/i}));

    // Sem marcar revisão: botão desabilitado
    const botaoConsultar=screen.getByRole('button',{name:/consultar ia para vazios/i});
    expect(botaoConsultar).toBeDisabled();

    // Tentar acionar não executa nenhuma chamada de credenciais/token/fetch
    fireEvent.click(botaoConsultar);
    expect(obterCreds).not.toHaveBeenCalled();
    expect(obterToken).not.toHaveBeenCalled();
    expect(requisitar).not.toHaveBeenCalled();

    // Marca revisão
    const checkRevisaoVazios=screen.getByLabelText(/Revisei o recorte e confirmo/i);
    fireEvent.click(checkRevisaoVazios);
    expect(checkRevisaoVazios).toBeChecked();
    expect(botaoConsultar).not.toBeDisabled();

    // Altera seleção de destinos: deve revogar revisão
    const checkEtapa2=screen.getByLabelText(/Orientação: Atividade Prática/i);
    fireEvent.click(checkEtapa2); // desmarca etapa 2
    expect(checkRevisaoVazios).not.toBeChecked();
    expect(botaoConsultar).toBeDisabled();

    // Re-marca e depois plano muda externamente: deve revogar revisão
    fireEvent.click(checkRevisaoVazios);
    expect(checkRevisaoVazios).toBeChecked();
    rerender(
      <AssistenciaPlano
        obterCredenciais={obterCreds}
        plano={{...plano,conteudo:'Outro conteúdo'}}
        onAplicar={vi.fn()}
        obterToken={obterToken}
        requisitar={requisitar}
      />
    );
    expect(screen.getByLabelText(/Revisei o recorte e confirmo/i)).not.toBeChecked();
  });

  it('dois destinos vazios: processa ambos em fila de prévias, respeita orçamento e aplicar um preserva o outro',async()=>{
    const requisitar=vi.fn(async(url,op)=>{
      const ctx=JSON.parse(op.body).contexto;
      const texto=ctx.campo==='orientacao'?`Orientar prática para ${ctx.etapa}`:`Critérios para ${ctx.disciplina}`;
      return {ok:true,json:async()=>({sugestao:{contexto:ctx,texto}})};
    });
    const aplicar=vi.fn();

    render(
      <AssistenciaPlano
        obterCredenciais={credenciais}
        plano={plano}
        onAplicar={aplicar}
        obterToken={async()=>'token'}
        requisitar={requisitar}
      />
    );

    fireEvent.click(screen.getByRole('button',{name:/preencher campos vazios/i}));
    
    // Há 2 vazios: e2 (Atividade Prática) e avaliacao
    expect(screen.getByText(/Orçamento: 2 consultas/i)).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText(/Revisei o recorte e confirmo/i));
    fireEvent.click(screen.getByRole('button',{name:/consultar ia para vazios/i}));

    // Ambas as sugestões devem ser recebidas em fila (exatamente 2 requisições, sem break indevido)
    await waitFor(()=>{
      expect(requisitar).toHaveBeenCalledTimes(2);
      expect(screen.getByText('Orientar prática para Atividade Prática')).toBeInTheDocument();
      expect(screen.getByText('Critérios para Arte')).toBeInTheDocument();
    });

    // Nenhuma aplicação automática no rascunho
    expect(aplicar).not.toHaveBeenCalled();

    // Aplica o primeiro item da fila (Atividade Prática)
    const botoesAplicar=screen.getAllByRole('button',{name:/aplicar no rascunho/i});
    fireEvent.click(botoesAplicar[0]);

    // O primeiro foi aplicado
    expect(aplicar).toHaveBeenCalledTimes(1);
    expect(aplicar.mock.calls[0][0].etapas.find(e=>e.id==='e2').orientacao).toBe('Orientar prática para Atividade Prática');

    // O segundo item ('Critérios para Arte') continua visível e disponível na fila
    expect(screen.getByText('Critérios para Arte')).toBeInTheDocument();
  });

  it('gateway fechado no primeiro destino interrompe imediatamente: exatamente 1 chamada e rascunho preservado',async()=>{
    const requisitar=vi.fn(async()=>({
      ok:false,
      status:503,
      json:async()=>({message:'Revisão dos termos pendente (IA-03)'})
    }));

    render(
      <AssistenciaPlano
        obterCredenciais={credenciais}
        plano={plano}
        onAplicar={vi.fn()}
        obterToken={async()=>'token'}
        requisitar={requisitar}
      />
    );

    fireEvent.click(screen.getByRole('button',{name:/preencher campos vazios/i}));
    fireEvent.click(screen.getByLabelText(/Revisei o recorte e confirmo/i));
    fireEvent.click(screen.getByRole('button',{name:/consultar ia para vazios/i}));

    await waitFor(()=>{
      // Interrompe na primeira falha: exatamente 1 chamada, não continua para o segundo destino
      expect(requisitar).toHaveBeenCalledTimes(1);
      expect(screen.getByRole('alert')).toHaveTextContent(/Revisão dos termos pendente/i);
    });
    // Rascunho intacto
    expect(plano.objetivo).toBe('Objetivo prévio do docente');
    expect(plano.etapas[0].orientacao).toBe('Expor obras');
    expect(plano.etapas[1].orientacao).toBe('');
    expect(plano.contexto.avaliacao).toBe('');
  });

  it('proposta usa trava do próprio destino e não do seletor da tela; trava em objetivo não bloqueia avaliação',async()=>{
    const aplicar=vi.fn();
    const requisitar=vi.fn(async(url,op)=>({
      ok:true,
      json:async()=>({sugestao:{contexto:JSON.parse(op.body).contexto,texto:'Avaliação gerada'}})
    }));

    render(
      <AssistenciaPlano
        obterCredenciais={credenciais}
        plano={plano}
        onAplicar={aplicar}
        obterToken={async()=>'token'}
        requisitar={requisitar}
      />
    );

    // 1. Trava o objetivo
    fireEvent.click(screen.getByRole('checkbox',{name:/travar campo contra alterações/i}));
    expect(screen.getByText(/campo travado contra alterações automáticas/i)).toBeInTheDocument();

    // 2. Vai para preenchimento de vazios e seleciona somente avaliação (vazia e destravada)
    fireEvent.click(screen.getByRole('button',{name:/preencher campos vazios/i}));
    // Desmarca etapa 2, deixa só avaliação
    fireEvent.click(screen.getByLabelText(/Orientação: Atividade Prática/i));
    fireEvent.click(screen.getByLabelText(/Revisei o recorte e confirmo/i));
    fireEvent.click(screen.getByRole('button',{name:/consultar ia para vazios/i}));

    await screen.findByText('Avaliação gerada');

    // 3. O seletor da tela continua em 'objetivo' (que está travado), mas a proposta é para 'avaliacao'.
    // O botão de aplicar da avaliação NÃO deve estar bloqueado pela trava do objetivo!
    const botaoAplicarAv=screen.getByRole('button',{name:/aplicar no rascunho/i});
    expect(botaoAplicarAv).not.toBeDisabled();

    fireEvent.click(botaoAplicarAv);
    expect(aplicar).toHaveBeenCalledTimes(1);
    expect(aplicar.mock.calls[0][0].contexto.avaliacao).toBe('Avaliação gerada');
  });

  it('invalidação durante fila: troca de conta impede aplicação de resultados anteriores',async()=>{
    let conta='prof-1';
    let resolver;
    const requisitar=vi.fn(()=>new Promise(r=>{resolver=r;}));
    const obterCreds=async()=>({headers:{'x-user-ai-key':'k'},contaId:conta,contaAtual:()=>conta});
    const aplicar=vi.fn();

    render(
      <AssistenciaPlano
        obterCredenciais={obterCreds}
        plano={plano}
        onAplicar={aplicar}
        obterToken={async()=>'token'}
        requisitar={requisitar}
      />
    );

    fireEvent.click(screen.getByRole('button',{name:/preencher campos vazios/i}));
    fireEvent.click(screen.getByLabelText(/Revisei o recorte e confirmo/i));
    fireEvent.click(screen.getByRole('button',{name:/consultar ia para vazios/i}));

    await waitFor(()=>expect(requisitar).toHaveBeenCalled());

    // Troca de conta enquanto requisição estava pendente
    conta='prof-2';
    resolver({
      ok:true,
      json:async()=>({sugestao:{contexto:JSON.parse(requisitar.mock.calls[0][1].body).contexto,texto:'Texto de prof-1'}})
    });

    await waitFor(()=>expect(screen.queryByText('Texto de prof-1')).toBeNull());
    expect(aplicar).not.toHaveBeenCalled();
  });
});
