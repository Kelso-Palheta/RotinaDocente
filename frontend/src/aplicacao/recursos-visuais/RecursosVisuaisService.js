import {normalizarCena,identificador,erroVisual} from '@/dominio/recursos-visuais/cena';
import {createHash} from 'node:crypto';
const dono=ator=>{if(ator?.tipo!=='professor')throw erroVisual(403,'Acesso exclusivo do professor.');return identificador(ator.uid);};
const raiz=uid=>`recursosVisuaisDocentes/${uid}`;
const caminho=(uid,id)=>`${raiz(uid)}/recursos/${identificador(id)}`;
const indice=uid=>`${raiz(uid)}/biblioteca/indice`;
const resumo=({id,titulo,planoId,revision,atualizadoEm})=>({id,titulo,planoId,revision,atualizadoEm});
export class RecursosVisuaisService {
  constructor({store,arquivos,agora=Date.now}){Object.assign(this,{store,arquivos,agora});}
  async listar(ator){const uid=dono(ator);return ((await this.store.get(indice(uid)))?.recursos||[]).sort((a,b)=>b.atualizadoEm-a.atualizadoEm);}
  async obter(ator,id){
    const uid=dono(ator);
    for(let tentativa=0;tentativa<3;tentativa++){
      const meta=await this.store.get(caminho(uid,id));
      if(!meta)throw erroVisual(404,'Quadro não encontrado.');
      try{
        const cena=normalizarCena(await this.arquivos.ler(meta.objeto,uid));
        return {...resumo(meta),criadoEm:meta.criadoEm,cena};
      }catch(e){
        const atual=await this.store.get(caminho(uid,id));
        if(atual?.objeto===meta.objeto)throw e;
      }
    }
    throw erroVisual(409,'O quadro mudou durante a abertura. Tente abrir novamente.');
  }
  async limpar(objeto,uid){if(!objeto)return;try{await this.arquivos.excluir(objeto,uid);}catch{console.warn('Estúdio: limpeza de objeto não referenciado pendente.');}}
  async salvar(ator,body){
    const uid=dono(ator),id=identificador(body?.id),requestId=identificador(body?.requestId);
    const titulo=typeof body.titulo==='string'?body.titulo.trim():'';
    if(!titulo||titulo.length>120)throw erroVisual(422,'Informe um título de até 120 caracteres.');
    if(!Number.isInteger(body.expectedRevision)||body.expectedRevision<0)throw erroVisual(422,'Revisão inválida.');
    const planoId=body.planoId?identificador(body.planoId):'';
    const cena=normalizarCena(body.cena);
    const contentHash=createHash('sha256').update(JSON.stringify({titulo,planoId,cena,expectedRevision:body.expectedRevision})).digest('hex');
    const objeto=await this.arquivos.salvar(uid,id,cena);
    let resultado;
    try {
      resultado=await this.store.transaction(async tx=>{
        const atual=await tx.get(caminho(uid,id)),lista=await tx.get(indice(uid));
        if(atual?.lastRequestId===requestId){if(atual.contentHash!==contentHash)throw erroVisual(409,'Identificador de salvamento já usado com outro conteúdo.');return {meta:atual,repetido:true};}
        if((atual?.revision||0)!==body.expectedRevision)throw erroVisual(409,'O quadro mudou. Reabra a versão atual antes de salvar.');
        if(planoId&&!(await tx.get(`aulaGamificadaDocentes/${uid}/planos/${planoId}`)))throw erroVisual(404,'Planejamento não encontrado nesta conta.');
        const recursos=lista?.recursos||[];
        if(!atual&&recursos.length>=100)throw erroVisual(422,'Limite de 100 quadros atingido.');
        const meta={id,titulo,planoId,revision:(atual?.revision||0)+1,atualizadoEm:this.agora(),criadoEm:atual?.criadoEm||this.agora(),objeto,lastRequestId:requestId,contentHash};
        tx.set(caminho(uid,id),meta);tx.set(indice(uid),{recursos:[resumo(meta),...recursos.filter(r=>r.id!==id)]});
        return {meta,anterior:atual?.objeto};
      });
    }catch(e){
      // Erro de transporte pode ocorrer depois do commit. Preservar o objeto
      // nesse caso: apagar seria capaz de destruir uma cena já confirmada.
      if(e.publica&&[404,409,422].includes(e.status))await this.limpar(objeto,uid);
      throw e;
    }
    if(resultado.repetido)await this.limpar(objeto,uid);else await this.limpar(resultado.anterior,uid);
    return resumo(resultado.meta);
  }
  async excluir(ator,body){
    const uid=dono(ator),id=identificador(body?.id);
    const objeto=await this.store.transaction(async tx=>{
      const atual=await tx.get(caminho(uid,id)),lista=await tx.get(indice(uid));
      if(!atual)throw erroVisual(404,'Quadro não encontrado.');
      if(atual.revision!==body.expectedRevision)throw erroVisual(409,'O quadro mudou. Reabra antes de excluir.');
      tx.delete(caminho(uid,id));tx.set(indice(uid),{recursos:(lista?.recursos||[]).filter(r=>r.id!==id)});return atual.objeto;
    });
    await this.limpar(objeto,uid);return {excluido:true};
  }
}
