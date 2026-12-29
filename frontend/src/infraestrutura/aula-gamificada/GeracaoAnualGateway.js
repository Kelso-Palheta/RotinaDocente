import {PROVIDER_ENDPOINTS} from '@/lib/ai-provider-central';
import {fetchComConsumoIA} from '@/infraestrutura/consumo/registroIA';
import {falha} from '@/dominio/aula-gamificada/comum';
import {extrairJsonIA} from '@/utils/extrairJsonIA';

/** Transporte anual isolado: uma geração por gesto, sem cascata de modelos. */
export class GeracaoAnualGateway {
  constructor({fetch=fetchComConsumoIA}={}){this.fetch=fetch;}
  async gerar({systemPrompt,prompt,userConfig,signal}){
    if(signal?.aborted)throw falha(503,'Pedido cancelado. Seu material foi preservado.');
    const {provider,apiKey,model}=userConfig||{};
    if(!apiKey||!Object.hasOwn(PROVIDER_ENDPOINTS,provider||''))throw falha(400,'Conecte sua chave de IA para continuar.');
    if(typeof model!=='string'||!model.trim()||model.length>200||/[\x00-\x1f]/.test(model))throw falha(422,'Selecione um modelo na conexão de IA antes de gerar o anual.');
    const spec=PROVIDER_ENDPOINTS[provider];let url=spec.baseUrl,headers=spec.headers(apiKey),body;
    const modeloGemini=provider==='gemini'?model.replace(/^models\//,''):null;
    if(provider==='gemini'&&!/^[\w.-]{1,150}$/.test(modeloGemini))throw falha(422,'Modelo Gemini inválido. Revise a conexão.');
    // Gemini 3 usa a mesma interface validada pelo teste de conexão do projeto.
    // A seleção ocorre antes do envio: não é fallback nem segunda tentativa.
    const geminiCompativel=provider==='gemini'&&modeloGemini.startsWith('gemini-3.');
    const geminiNativo=provider==='gemini'&&!geminiCompativel;
    if(provider==='gemini'){
      if(geminiCompativel)body={model:modeloGemini,max_tokens:12000,response_format:{type:'json_object'},messages:[{role:'system',content:systemPrompt},{role:'user',content:prompt}]};
      else{
        url=`https://generativelanguage.googleapis.com/v1beta/models/${modeloGemini}:generateContent`;
        headers={'Content-Type':'application/json','x-goog-api-key':apiKey};
        body={systemInstruction:{parts:[{text:systemPrompt}]},contents:[{role:'user',parts:[{text:prompt}]}],generationConfig:{temperature:0.3,maxOutputTokens:12000,responseMimeType:'application/json'}};
      }
    }else if(provider==='anthropic')body={model,max_tokens:8000,temperature:0.3,system:systemPrompt,messages:[{role:'user',content:prompt}]};
    else body={model,temperature:0.3,max_tokens:8000,response_format:{type:'json_object'},messages:[{role:'system',content:systemPrompt},{role:'user',content:prompt}]};
    const limite=AbortSignal.timeout(90_000),sinal=signal?AbortSignal.any([signal,limite]):limite;
    let response,json;
    try{
      response=await this.fetch(url,{method:'POST',headers,body:JSON.stringify(body),signal:sinal,redirect:'error'});
      if(!response.ok){
        await response.body?.cancel().catch(()=>{});
        if(response.status===429)throw falha(429,'Cota da IA atingida. Não houve nova tentativa nem troca de modelo. Aguarde e tente novamente.');
        if([401,403].includes(response.status))throw falha(403,'A IA recusou a conexão. Confira sua chave e o acesso ao modelo.');
        if(response.status===404)throw falha(503,'O modelo selecionado não está disponível. Escolha outro na conexão de IA e tente novamente.');
        throw falha(503,`A IA não concluiu a solicitação (HTTP ${response.status}). Seu material foi preservado; tente novamente mais tarde.`);
      }
      const reader=response.body?.getReader();if(!reader)throw falha(422,'A IA retornou uma resposta vazia.');
      const partes=[];let tamanho=0;
      try{for(;;){const {done,value}=await reader.read();if(done)break;tamanho+=value.byteLength;if(tamanho>800_000){await reader.cancel();throw falha(422,'A resposta da IA excedeu o limite. Reduza a solicitação.');}partes.push(value);}}finally{reader.releaseLock();}
      json=JSON.parse(Buffer.concat(partes,tamanho).toString('utf8'));
    }catch(e){
      if(sinal.aborted)throw falha(503,signal?.aborted?'Pedido cancelado. Seu material foi preservado.':'A IA demorou mais de 90 segundos. Seu material foi preservado. Tente novamente.');
      if(e.publica)throw e;throw falha(503,'Não foi possível receber a resposta da IA. Seu material foi preservado.');
    }
    let texto;
    if(geminiNativo){
      const candidato=json.candidates?.[0];if(candidato?.finishReason!=='STOP')throw falha(422,'A IA não concluiu o anual. Reduza o material ou a solicitação e tente novamente.');
      texto=(candidato.content?.parts||[]).filter(p=>!p.thought&&typeof p.text==='string').map(p=>p.text).join('');
    }else if(provider==='anthropic'){
      if(json.stop_reason==='max_tokens')throw falha(422,'A IA não concluiu o anual. Reduza a solicitação e tente novamente.');
      texto=(json.content||[]).filter(p=>p.type==='text').map(p=>p.text).join('');
    }else{
      if(json.choices?.[0]?.finish_reason==='length')throw falha(422,'A IA não concluiu o anual. Reduza a solicitação e tente novamente.');
      texto=json.choices?.[0]?.message?.content;
    }
    if(typeof texto!=='string'||!texto.trim())throw falha(422,'A IA retornou uma resposta vazia.');
    try{return extrairJsonIA(texto);}catch{throw falha(422,'A IA retornou um anual incompleto ou inválido. Revise a solicitação e tente novamente.');}
  }
}
