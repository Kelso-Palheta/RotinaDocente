import {falhaApresentacao,idValido,normalizarEntradaGeracao,montarPrompt,normalizarApresentacao} from '@/dominio/apresentacoes/modelo';
import {pcmParaWav} from '@/dominio/apresentacoes/audio';
const docente=ator=>{if(ator?.tipo!=='professor')throw falhaApresentacao(403,'Acesso exclusivo do professor.');return idValido(ator.uid);};
const texto=v=>typeof v==='string'?v:'';
export class ApresentacoesService {
 constructor({ia,store}){Object.assign(this,{ia,store});}
 async gerar(ator,body,config,{signal}={}){
  const uid=docente(ator),e=normalizarEntradaGeracao(body);let origem;
  if(e.planoId){
   const p=await this.store.get(`aulaGamificadaDocentes/${uid}/planos/${e.planoId}`);
   if(!p)throw falhaApresentacao(404,'Planejamento não encontrado nesta conta.');
   const etapas=(p.etapas||[]).filter(t=>e.etapaIds.includes(t.id));
   if(etapas.length!==e.etapaIds.length)throw falhaApresentacao(422,'Selecione etapas que pertençam ao planejamento.');
   // Lista positiva: não serializar plano inteiro, contexto de turma ou identidades.
   const recorte=etapas.map(t=>({titulo:texto(t.titulo),descricao:texto(t.orientacao||t.descricao),conteudos:texto(t.curriculo?.conteudos),objetivos:texto(t.curriculo?.objetivos)}));
   e.material=[e.material,JSON.stringify(recorte)].filter(Boolean).join('\n');
   if(e.material.length>24000)throw falhaApresentacao(422,'O recorte excede 24 mil caracteres. Selecione menos etapas.');
   e.disciplina=texto(p.disciplina).slice(0,100);e.anoEscolar=texto(p.anoEscolar).slice(0,80);
   origem={planoId:e.planoId,titulo:texto(p.titulo).slice(0,180),revision:p.revision||0,etapaIds:e.etapaIds};
  }
  const json=await this.ia.gerar(montarPrompt(e),config,{signal});
  if(!Array.isArray(json?.slides)||json.slides.length!==e.quantidade)throw falhaApresentacao(422,'Gemini retornou quantidade diferente da solicitada. O rascunho anterior foi preservado.');
  return normalizarApresentacao({...json,id:crypto.randomUUID(),disciplina:e.disciplina,anoEscolar:e.anoEscolar,temaVisual:e.temaVisual,origem,slides:json.slides.map((s,i)=>({...s,id:`slide_${i+1}`,midia:{}}))});
 }
 async narrar(ator,body,config,{signal}={}){docente(ator);return pcmParaWav(await this.ia.narrar(body?.texto,config,{signal}));}
}
