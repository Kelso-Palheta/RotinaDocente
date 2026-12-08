import {AIConfig} from '@/dominio/ai/AIConfig';
const identidade=config=>config?.mode==='cofre'?`cofre:${config.version}`:config?.apiKey?`temporaria:${config.provider}:${config.model}:${config.apiKey}`:null;
/** Consulta única em voo. Somente metadados públicos podem ser restaurados. */
export function criarBootstrapCofreIA({conta,repository,consultar,ativa,revisao,aoAtualizar=()=>{}}) {
  let aberto=true,pendente=null;
  const controller=new AbortController();
  async function recuperar() {
    if(!aberto||!ativa())return null;
    const inicial=repository.carregarLocal(conta);
    if(inicial?.isValid?.()&&inicial.mode!=='cofre')return inicial;
    if(pendente)return pendente;
    const rev=revisao(),anterior=identidade(inicial);
    const executar=async()=>{
      try {
        const dados=await consultar(conta,{signal:controller.signal});
        if(!aberto||!ativa()||revisao()!==rev||identidade(repository.carregarLocal(conta))!==anterior)return null;
        if(dados.config===null){if(inicial?.mode==='cofre'){repository.limparLocal(conta);aoAtualizar();}return null;}
        const config=AIConfig.fromJSON(dados.config);
        if(config?.mode!=='cofre'||!config.isValid())return null;
        repository.salvarLocal(config,conta);aoAtualizar();return config;
      }catch{return null;}
    };
    pendente=executar();
    try{return await pendente;}finally{pendente=null;}
  }
  return {recuperar,encerrar(){aberto=false;controller.abort();}};
}
