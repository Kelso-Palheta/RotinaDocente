import {describe,expect,it,vi} from 'vitest';
import {AulaGamificadaService} from '@/aplicacao/aula-gamificada/AulaGamificadaService';
import {criarHandlerAulaGamificada} from '@/infraestrutura/aula-gamificada/httpServidor';
const body={modo:'criacao',disciplina:'Arte',anoEscolar:'1º ano EM',anoLetivo:2027,tipo:'normal',solicitacao:'Planeje experiências de leitura, criação e contextualização artística durante os quatro bimestres.'};
function fixture(){
  const ia={gerar:vi.fn(async()=>({bimestres:[1,2,3,4].map(numero=>({numero,conteudos:[`Tema ${numero}`],objetivo:'Comparar produções'}))}))};
  const store={get:vi.fn(()=>{throw Error('Não ler banco');}),transaction:vi.fn(()=>{throw Error('Não gravar');})};
  const service=new AulaGamificadaService({store,ia});
  const handler=criarHandlerAulaGamificada({service,autenticar:async request=>{if(request.headers.get('authorization')!=='Bearer docente')throw Object.assign(Error('Não autorizado'),{status:401});return {tipo:'professor',uid:'p1'};}});
  const chamar=(entrada=body,extra={})=>handler(new Request('https://site.test/api/aula-gamificada/planos/gerar-anual',{method:'POST',headers:{origin:'https://site.test',authorization:'Bearer docente','content-type':'application/json','x-user-ai-provider':'gemini','x-user-ai-key':'segredo','x-user-ai-model':'selecionado',...extra},body:JSON.stringify(entrada)}),{params:{partes:['planos','gerar-anual']}});
  return {ia,store,chamar};
}
describe('Criação anual por IA sem persistência implícita',()=>{
  it('autentica contexto e retorna rascunho sem ler/gravar planos',async()=>{
    const f=fixture(),r=await f.chamar();expect(r.status).toBe(200);expect(r.headers.get('cache-control')).toContain('no-store');
    const resultado=await r.json();expect(resultado.rascunho.etapas).toHaveLength(4);expect(JSON.stringify(resultado)).not.toContain('segredo');
    expect(f.store.get).not.toHaveBeenCalled();expect(f.store.transaction).not.toHaveBeenCalled();
    expect(f.ia.gerar.mock.calls[0][0].userConfig.model).toBe('selecionado');
  });
  it('recusa modo desconhecido, sessão/origem/chave inválida antes de gerar',async()=>{
    const f=fixture();expect((await f.chamar({...body,modo:'desconhecido'})).status).toBe(422);
    expect((await f.chamar(body,{authorization:''})).status).toBe(401);
    expect((await f.chamar(body,{origin:'https://outro.test'})).status).toBe(403);
    expect((await f.chamar(body,{'x-user-ai-key':''})).status).toBe(400);expect(f.ia.gerar).not.toHaveBeenCalled();
  });
});
