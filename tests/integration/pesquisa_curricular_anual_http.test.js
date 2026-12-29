import {describe,expect,it,vi} from 'vitest';
import {AulaGamificadaService} from '@/aplicacao/aula-gamificada/AulaGamificadaService';
import {criarHandlerAulaGamificada} from '@/infraestrutura/aula-gamificada/httpServidor';

const fonte={id:'fonte_1',titulo:'Currículo de Arte',publicador:'curriculo.gov.br',url:'https://curriculo.gov.br/arte',consultadaEm:'2026-12-28'};
const base={disciplina:'Arte',anoEscolar:'1º ano do Ensino Médio',anoLetivo:2027};
const bimestres=()=>({bimestres:[1,2,3,4].map(numero=>({numero,conteudos:[{texto:`Tema ${numero}`,fontes:['fonte_1']}],objetivo:'Produzir e refletir'}))});
function fixture(){
 const ia={pesquisarAnual:vi.fn(async()=>({sintese:'Currículo oficial consultado.',referencias:[fonte]})),gerarAnual:vi.fn(async()=>bimestres())};
 const store={get:vi.fn(()=>{throw Error('Pesquisa não lê banco');}),transaction:vi.fn(()=>{throw Error('Pesquisa não grava');})};
 const service=new AulaGamificadaService({store,ia});
 const handler=criarHandlerAulaGamificada({service,autenticar:async request=>request.headers.get('authorization')==='Bearer docente'?{tipo:'professor',uid:'p1'}:Object.assign(Error('Não autorizado'),{status:401})});
 const chamar=(partes,body,extra={})=>handler(new Request(`https://site.test/api/aula-gamificada/${partes.join('/')}`,{method:'POST',headers:{origin:'https://site.test',authorization:'Bearer docente','content-type':'application/json','x-user-ai-provider':'gemini','x-user-ai-key':'chave','x-user-ai-model':'gemini-3.1-pro',...extra},body:JSON.stringify(body)}),{params:{partes}});
 return {ia,store,chamar};
}

describe('Pesquisa anual autenticada com fontes e sem escrita',()=>{
 it('pesquisa apenas com Gemini e retorna citações sem tocar no banco',async()=>{
  const f=fixture();const r=await f.chamar(['planos','pesquisar-anual'],base);expect(r.status).toBe(200);expect((await r.json()).referencias).toEqual([fonte]);expect(f.ia.pesquisarAnual).toHaveBeenCalledWith(expect.objectContaining({userConfig:expect.objectContaining({provider:'gemini'})}));expect(f.store.get).not.toHaveBeenCalled();expect(f.store.transaction).not.toHaveBeenCalled();
 });
 it('gera rascunho com fontes selecionadas e crosswalk, sem salvar',async()=>{
  const f=fixture();const r=await f.chamar(['planos','gerar-anual'],{...base,modo:'criacao_pesquisada',tipo:'normal',fontesSelecionadas:['fonte_1'],pesquisa:{sintese:'Síntese real.',referencias:[fonte]}});expect(r.status).toBe(200);const out=await r.json();expect(out.rascunho.etapas[0].curriculo.fontesPorConteudo).toEqual([{conteudo:'Tema 1',referencias:['fonte_1']}]);expect(out.rascunho.contexto.referenciasBibliograficas[0].url).toBe(fonte.url);expect(f.store.get).not.toHaveBeenCalled();expect(f.store.transaction).not.toHaveBeenCalled();
 });
 it('preserva IDs quando o professor seleciona somente uma referência que não é a primeira',async()=>{
  const f=fixture(),outra={id:'fonte_2',titulo:'Currículo estadual',publicador:'educacao.gov.br',url:'https://educacao.gov.br/curriculo',consultadaEm:'2026-12-28'};
  f.ia.gerarAnual.mockResolvedValue({bimestres:[1,2,3,4].map(numero=>({numero,conteudos:[{texto:`Tema ${numero}`,fontes:['fonte_2']}],objetivo:'Produzir e refletir'}))});
  const r=await f.chamar(['planos','gerar-anual'],{...base,modo:'criacao_pesquisada',tipo:'normal',fontesSelecionadas:['fonte_2'],pesquisa:{sintese:'Currículo da rede.',referencias:[fonte,outra]}});
  expect(r.status).toBe(200);const out=await r.json();expect(out.rascunho.contexto.referenciasBibliograficas).toEqual([outra]);expect(out.rascunho.etapas[0].curriculo.fontesPorConteudo[0].referencias).toEqual(['fonte_2']);
 });
 it('exige autenticação e chave antes de consultar o gateway',async()=>{
  const f=fixture();const r=await f.chamar(['planos','pesquisar-anual'],base,{authorization:'', 'x-user-ai-key':''});expect([400,401,403]).toContain(r.status);expect(f.ia.pesquisarAnual).not.toHaveBeenCalled();
 });
});
