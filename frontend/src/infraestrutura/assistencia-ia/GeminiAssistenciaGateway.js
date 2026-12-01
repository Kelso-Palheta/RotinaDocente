import {GeminiGratisGateway} from '@/infraestrutura/apresentacoes/GeminiGratisGateway';
import {MODELOS_TEXTO_GRATUITOS} from '@/dominio/apresentacoes/modelo';
/** Reutiliza só transporte limitado, sem schema de slides ou cascata do gateway legado. */
export class GeminiAssistenciaGateway extends GeminiGratisGateway {
  async gerar(prompt,config,{signal}={}) {
    if(!MODELOS_TEXTO_GRATUITOS.some(m=>m.id===config?.model)) throw Object.assign(new Error('Selecione um modelo Gemini do catálogo homologado.'),{status:422,publica:true});
    const parts=await this.chamar({contents:[{role:'user',parts:[{text:prompt}]}],generationConfig:{temperature:0.3,maxOutputTokens:2048,responseMimeType:'application/json',responseJsonSchema:{type:'object',properties:{texto:{type:'string'}},required:['texto'],additionalProperties:false}}},config,config.model,signal);
    try { return JSON.parse(parts.filter(p=>typeof p.text==='string'&&!p.thought).map(p=>p.text).join('')); }
    catch { throw Object.assign(new Error('Gemini não retornou uma sugestão válida.'),{status:422,publica:true}); }
  }
}
