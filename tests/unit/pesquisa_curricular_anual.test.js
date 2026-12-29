import {describe,expect,it,vi} from 'vitest';
import {montarPromptCriacaoPesquisada,normalizarAnualPesquisado,validarEntradaPesquisaCurricular,validarFontesPesquisadas} from '@/dominio/aula-gamificada/criacaoAnual';
import {normalizarPlano} from '@/dominio/aula-gamificada/planos';
import {PesquisaCurricularAnualGateway} from '@/infraestrutura/aula-gamificada/PesquisaCurricularAnualGateway';

const fonte={id:'fonte_1',titulo:'Currículo de Arte',publicador:'curriculo.gov.br',url:'https://curriculo.gov.br/arte',consultadaEm:'2026-12-28'};
const entrada={modo:'pesquisa',disciplina:'Arte',anoEscolar:'1º ano do Ensino Médio',anoLetivo:2027};
const resposta=()=>({bimestres:[1,2,3,4].map(numero=>({numero,conteudos:[{texto:`Conteúdo ${numero}`,fontes:['fonte_1']}],objetivo:'Analisar e produzir'}))});

describe('Pesquisa curricular anual com citações reais',()=>{
 it('valida a consulta sem aceitar identidade, turma ou chave do cliente',()=>{
  const e=validarEntradaPesquisaCurricular({...entrada,uid:'outro',turma:'101',apiKey:'segredo'});
  expect(e).toEqual({...entrada,localidade:''});expect(e).not.toHaveProperty('apiKey');
 });
 it('aceita somente referências HTTPS públicas, sem credenciais ou parâmetros de chave',()=>{
  expect(validarFontesPesquisadas([fonte])[0]).toMatchObject({id:'fonte_1',url:fonte.url});
  for(const url of ['http://curriculo.gov.br','https://user:pass@curriculo.gov.br','https://curriculo.gov.br/?key=secret','https://127.0.0.1/a'])expect(()=>validarFontesPesquisadas([{...fonte,url}])).toThrow();
 });
 it('gera um rascunho com referência cruzada em cada conteúdo e bibliografia no contexto',()=>{
  const dados=resposta();const r=normalizarAnualPesquisado(dados,{...entrada,tipo:'normal',fontes:[fonte],sintese:'Síntese pesquisada'});
  expect(r.rascunho.etapas).toHaveLength(4);
  expect(r.rascunho.etapas[0].curriculo.fontesPorConteudo).toEqual([{conteudo:'Conteúdo 1',referencias:['fonte_1']}]);
  expect(r.rascunho.contexto.referenciasBibliograficas[0]).toMatchObject({titulo:fonte.titulo,url:fonte.url});
  expect(r.rascunho).not.toHaveProperty('id');
 });
 it.each([
  ['sem conteúdo citado',json=>{json.bimestres[0].conteudos[0].fontes=[];}],
  ['fonte desconhecida',json=>{json.bimestres[0].conteudos[0].fontes=['fonte_99'];}],
  ['bimestre sem conteúdo',json=>{json.bimestres[2].conteudos=[];}],
 ])('recusa %s',(_nome,mudar)=>{const json=resposta();mudar(json);expect(()=>normalizarAnualPesquisado(json,{...entrada,tipo:'normal',fontes:[fonte],sintese:'x'})).toThrow();});
 it('usa somente IDs selecionados e não inventa referência no prompt',()=>{
  const prompt=montarPromptCriacaoPesquisada({...entrada,fontes:[fonte],sintese:'Síntese real'});
  expect(prompt.prompt).toContain('fonte_1');expect(prompt.prompt).toContain(fonte.url);expect(prompt.systemPrompt).toMatch(/exclusivamente/i);expect(prompt.systemPrompt).toMatch(/ID conhecido/i);
 });
 it('preserva associações válidas ao editar plano e descarta associações de assunto removido',()=>{
  const plano=normalizarAnualPesquisado(resposta(),{...entrada,tipo:'normal',fontes:[fonte],sintese:'x'}).rascunho;
  const atualizado=normalizarPlano({...plano,etapas:plano.etapas.map((e,i)=>i?e:{...e,curriculo:{...e.curriculo,conteudos:'Conteúdo 1\nNovo conteúdo',fontesPorConteudo:e.curriculo.fontesPorConteudo}})});
  expect(atualizado.etapas[0].curriculo.fontesPorConteudo).toEqual([{conteudo:'Conteúdo 1',referencias:['fonte_1']}]);
  expect(atualizado.contexto.referenciasBibliograficas).toHaveLength(1);
 });
 it('não permite URL bibliográfica insegura nem associação para conteúdo inexistente',()=>{
  const plano=normalizarAnualPesquisado(resposta(),{...entrada,tipo:'normal',fontes:[fonte],sintese:'x'}).rascunho;
  expect(()=>normalizarPlano({...plano,contexto:{...plano.contexto,referenciasBibliograficas:[{...fonte,url:'http://unsafe.test'}]}})).toThrow();
  expect(()=>normalizarPlano({...plano,etapas:plano.etapas.map((e,i)=>i?e:{...e,curriculo:{...e.curriculo,fontesPorConteudo:[{conteudo:'Não existe',referencias:['fonte_1']}]}})})).toThrow();
 });
});

describe('Gateway Google Search Grounding',()=>{
 const payload=()=>({steps:[{type:'model_output',content:[{type:'text',text:'A BNCC orienta o currículo.',annotations:[{type:'url_citation',title:'Base Nacional Comum Curricular',url:'https://basenacionalcomum.mec.gov.br/'}]}]}]});
 it('extrai apenas URLs de url_citation e gera data de consulta',async()=>{
  const fetch=vi.fn(async()=>new Response(JSON.stringify(payload()),{status:200}));const gateway=new PesquisaCurricularAnualGateway({fetch,agora:()=>new Date('2026-12-28T18:00:00Z')});
  const r=await gateway.pesquisar({prompt:'pesquisar Arte',userConfig:{provider:'gemini',apiKey:'privada',model:'models/gemini-3.1-pro'}});
  expect(r.referencias).toEqual([{id:'fonte_1',titulo:'Base Nacional Comum Curricular',publicador:'basenacionalcomum.mec.gov.br',url:'https://basenacionalcomum.mec.gov.br/',consultadaEm:'2026-12-28'}]);
  const options=fetch.mock.calls[0][1];expect(options.headers['x-goog-api-key']).toBe('privada');expect(options.headers['Api-Revision']).toBe('2026-05-20');expect(JSON.parse(options.body).tools).toEqual([{type:'google_search'}]);expect(options.redirect).toBe('error');
 });
 it('recusa provedor/modelo sem grounding, citação vazia e nunca repete erro HTTP',async()=>{
  const fetch=vi.fn(async()=>new Response(JSON.stringify(payload()),{status:200}));const gateway=new PesquisaCurricularAnualGateway({fetch});
  await expect(gateway.pesquisar({prompt:'x',userConfig:{provider:'openai',apiKey:'k',model:'x'}})).rejects.toThrow();expect(fetch).not.toHaveBeenCalled();
  await expect(gateway.pesquisar({prompt:'x',userConfig:{provider:'gemini',apiKey:'k',model:'gemini-2.5-pro'}})).rejects.toThrow();expect(fetch).not.toHaveBeenCalled();
  const semCitacao=new PesquisaCurricularAnualGateway({fetch:async()=>new Response(JSON.stringify({steps:[{type:'model_output',content:[{type:'text',text:'Sem fonte.'}]}]}),{status:200})});
  await expect(semCitacao.pesquisar({prompt:'x',userConfig:{provider:'gemini',apiKey:'k',model:'gemini-3.1-pro'}})).rejects.toThrow(/citações verificáveis/);
  const falhaHTTP=vi.fn(async()=>new Response('private upstream body',{status:503}));const falhaGateway=new PesquisaCurricularAnualGateway({fetch:falhaHTTP});
  await expect(falhaGateway.pesquisar({prompt:'x',userConfig:{provider:'gemini',apiKey:'k',model:'gemini-3.1-pro'}})).rejects.toThrow(/HTTP 503/);expect(falhaHTTP).toHaveBeenCalledTimes(1);
 });
});
