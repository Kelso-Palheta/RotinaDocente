import {fetchComConsumoIA} from '@/infraestrutura/consumo/registroIA';
import {falha} from '@/dominio/aula-gamificada/comum';
import {validarFontesPesquisadas} from '@/dominio/aula-gamificada/criacaoAnual';

const LIMITE_BYTES=800_000;

/** Pesquisa grounding explícita: uma chamada Interactions por gesto, sem fallback. */
export class PesquisaCurricularAnualGateway{
  constructor({fetch=fetchComConsumoIA,agora=()=>new Date()}={}){this.fetch=fetch;this.agora=agora;}
  async pesquisar({prompt,userConfig,signal}){
    if(signal?.aborted)throw falha(503,'Pesquisa cancelada. Seus dados foram preservados.');
    const {provider,apiKey,model}=userConfig||{};
    if(provider!=='gemini'||!apiKey)throw falha(400,'A pesquisa curricular com fontes exige uma chave Gemini conectada.');
    const modelo=String(model||'').replace(/^models\//,'');
    if(!/^gemini-[34]\.[\w.-]{1,150}$/.test(modelo))throw falha(422,'Selecione um modelo Gemini 3 ou 4 para usar pesquisa com fontes. O modelo não será trocado automaticamente.');
    const timeout=AbortSignal.timeout(90_000),sinal=signal?AbortSignal.any([signal,timeout]):timeout;
    let response,json;
    try{
      response=await this.fetch('https://generativelanguage.googleapis.com/v1beta/interactions',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json','x-goog-api-key':apiKey,'Api-Revision':'2026-05-20'},body:JSON.stringify({model:modelo,input:prompt,tools:[{type:'google_search'}]}),signal:sinal});
      if(!response.ok){await response.body?.cancel().catch(()=>{});if(response.status===429)throw falha(429,'O Google recusou a pesquisa por limite ou indisponibilidade no plano da API. No Gemini 3 ou posterior, Search Grounding exige faturamento ativado; isso não significa necessariamente que você consumiu uma cota. Não houve repetição nem troca de modelo.');if([401,403].includes(response.status))throw falha(403,'O Google recusou a chave ou o acesso à pesquisa. Confira a conexão Gemini.');throw falha(503,`A pesquisa curricular não foi concluída (HTTP ${response.status}). Nenhuma nova tentativa foi feita.`);}
      const reader=response.body?.getReader();if(!reader)throw falha(422,'A pesquisa não retornou fontes.');const chunks=[];let size=0;
      try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>LIMITE_BYTES){await reader.cancel();throw falha(422,'A resposta da pesquisa excedeu o limite permitido.');}chunks.push(value);}}finally{reader.releaseLock();}
      json=JSON.parse(Buffer.concat(chunks,size).toString('utf8'));
    }catch(e){if(sinal.aborted)throw falha(503,signal?.aborted?'Pesquisa cancelada. Seus dados foram preservados.':'A pesquisa demorou mais de 90 segundos. Tente novamente mais tarde.');if(e.publica)throw e;throw falha(503,'Não foi possível receber a pesquisa curricular. Nenhuma nova tentativa foi feita.');}
    // Interactions API documenta os resultados em `steps`; não confundir com
    // responses de outros endpoints que usam `output`.
    const blocos=Array.isArray(json?.steps)?json.steps:[];
    const modelos=blocos.filter(x=>x?.type==='model_output');
    const textos=modelos.flatMap(x=>Array.isArray(x.content)?x.content:[]).filter(x=>x?.type==='text'&&typeof x.text==='string');
    const texto=textos.map(x=>x.text).join('\n').trim();
    if(!texto||texto.length>18_000)throw falha(422,'A pesquisa não retornou uma síntese utilizável. Tente novamente com outro recorte.');
    const citas=[];for(const trecho of textos)for(const a of (Array.isArray(trecho.annotations)?trecho.annotations:[]))if(a?.type==='url_citation'&&typeof a.url==='string')citas.push({url:a.url,titulo:a.title});
    const unicas=[];const urls=new Set();for(const c of citas){if(urls.has(c.url))continue;urls.add(c.url);unicas.push(c);if(unicas.length===12)break;}
    if(!unicas.length)throw falha(422,'O Google não devolveu citações verificáveis. A síntese não será usada como pesquisa.');
    const consultadaEm=this.agora().toISOString().slice(0,10);
    const referencias=validarFontesPesquisadas(unicas.map((c,i)=>{let hostname;try{hostname=new URL(c.url).hostname;}catch{throw falha(422,'A pesquisa retornou uma citação inválida.');}return {id:`fonte_${i+1}`,titulo:typeof c.titulo==='string'&&c.titulo.trim()?c.titulo.trim().slice(0,180):hostname,publicador:hostname,url:c.url,consultadaEm};}));
    return {sintese:texto,referencias,limites:['As fontes abaixo vieram das citações do Google Search Grounding; autoria e ano não foram presumidos.','A busca não confirma que o conteúdo seja o currículo adotado pela rede ou pela escola.']};
  }
}
