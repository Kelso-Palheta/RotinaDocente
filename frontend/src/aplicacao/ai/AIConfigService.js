import {marcarCofreEsquecido,cofreFoiEsquecido} from '@/infraestrutura/ai/revogacaoCofreCliente';
import {executarOperacaoCofreIA} from '@/infraestrutura/ai/transporteClienteCofre';
import {obterContaAtualIA,obterVersaoSessaoIA} from '@/infraestrutura/ai/sessaoClienteIA';
import {obterRevisaoIA} from '@/infraestrutura/ai/revisaoAbasIA';
import {revogarConexaoIA} from '../../infraestrutura/ai/revisaoAbasIA';
import { AIConfig } from '../../dominio/ai/AIConfig';
import { AIConfigContaRepository } from '../../infraestrutura/ai/AIConfigContaRepository';
import { obterHeadersAutenticadosIA } from '@/utils/aiHeaders';

/**
 * Serviço de Aplicação: Casos de Uso de Configuração de IA
 */
export class AIConfigService {
  constructor(repository = null, {cofre = executarOperacaoCofreIA} = {}) {
    this.cofre = cofre;
    this.repository = repository || new AIConfigContaRepository();
  }

  /**
   * Obtém a configuração ativa de IA do professor.
   * @param {string} [userId]
   * @returns {Promise<AIConfig | null>}
   */
  async obterConfiguracao(userId = null) {
    if (!userId) return null;
    const local = this.repository.carregarLocal(userId);
    return local?.isValid() ? local : null;
  }

  /**
   * Valida e persiste uma nova configuração de IA.
   * @param {string} userId
   * @param {{ provider: string, apiKey: string, model?: string }} dados
   * @returns {Promise<AIConfig>}
   */
  contextoCofre(userId,{ignorarRevisao=false}={}) {
    const epoch=obterVersaoSessaoIA(),rev=obterRevisaoIA(userId);
    const conferir=()=>{if(!userId||obterContaAtualIA()!==userId||obterVersaoSessaoIA()!==epoch||(!ignorarRevisao&&obterRevisaoIA(userId)!==rev))throw Error('A sessão ou conexão docente mudou. Atualize e tente novamente.');};
    conferir();return conferir;
  }
  async salvarConfiguracao(userId, dados) {
    if(dados?.manterConectada===true) {
      const conferir=this.contextoCofre(userId),atual=this.repository.carregarLocal(userId);
      const salva=atual?.mode==='cofre'?atual:(await this.cofre(userId,{operacao:'consultar'})).config;
      conferir();
      const resposta=await this.cofre(userId,{operacao:'salvar',provider:dados.provider||'gemini',apiKey:dados.apiKey,model:dados.model,versaoEsperada:salva?.version||null});
      conferir();const publica=AIConfig.fromJSON(resposta.config);
      if(publica?.mode!=='cofre')throw Error('O cofre não confirmou a conexão. Tente novamente.');
      if(revogarConexaoIA(userId)===false)throw Error('A chave foi salva na conta. Feche as outras abas e entre novamente para restaurar a conexão.');
      this.repository.salvarLocal(publica,userId);return publica;
    }
    const config = new AIConfig(dados);
    if (revogarConexaoIA(userId) === false) throw Error('Não foi possível atualizar a conexão. Feche as outras abas e tente novamente.');
    this.repository.salvarLocal(config, userId);
    return config;
  }

  /**
   * Remove a configuração de IA do professor.
   * @param {string} [userId]
   */
  async consultarChaveSalva(userId) {
    const conferir=this.contextoCofre(userId,{ignorarRevisao:true});
    const resposta=await this.cofre(userId,{operacao:'consultar'});conferir();
    if(resposta.config===null)return null;
    const config=AIConfig.fromJSON(resposta.config);
    if(config?.mode!=='cofre')throw Error('Não foi possível consultar a chave salva.');
    if(cofreFoiEsquecido(userId,config.version))return null;
    return config;
  }
  async esquecerChaveSalva(userId,version) {
    const conferir=this.contextoCofre(userId,{ignorarRevisao:true});
    const antes=this.repository.carregarLocal?.(userId);
    if(antes?.mode==='cofre'&&antes.version!==version)throw Error('A conexão salva mudou. Atualize e tente novamente.');
    await this.cofre(userId,{operacao:'esquecer',versaoEsperada:version});conferir();
    const atual=this.repository.carregarLocal?.(userId);
    const marcou=marcarCofreEsquecido(userId,version);
    if(atual?.mode==='cofre'&&atual.version===version)this.repository.limparLocal(userId);
    if(marcou===false)throw Error('A chave foi excluída do cofre. Atualize as outras abas para concluir a desconexão.');
  }
  async removerConfiguracao(userId = null,opcoes={}) {
    const atual=this.repository.carregarLocal?.(userId);
    if(opcoes.versaoEsperada!==undefined)return this.esquecerChaveSalva(userId,opcoes.versaoEsperada);
    if(atual?.mode==='cofre')return this.esquecerChaveSalva(userId,atual.version);
    const revogada = revogarConexaoIA(userId);
    this.repository.limparLocal(userId);
    if (revogada === false) throw Error('A conexão desta aba foi removida. Feche as outras abas para concluir a desconexão.');
  }

  /**
   * Testa a conectividade com o provedor via API endpoint autenticado.
   * @param {object} config
   * @param {{ contaEsperada?: string, signal?: AbortSignal }} [opcoes]
   * @returns {Promise<{ ok: boolean, message: string, latencyMs?: number }>}
   */
  async testarConexao(config, opcoes = {}) {
    const authHeaders = await obterHeadersAutenticadosIA({
      permitirSemChave: true,
      contaEsperada: opcoes.contaEsperada,
      signal: opcoes.signal,
    });

    const usarCofre=config?.mode==='cofre'&&!config.apiKey;
    const res = await fetch('/api/ai/test', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        authorization: authHeaders.authorization,
        'x-user-ai-auth-provider': authHeaders['x-user-ai-auth-provider'],
        ...(usarCofre?{'x-user-ai-vault-version':config.version}:{}),
      },
      body: JSON.stringify(usarCofre?{usarCofre:true}:{
        provider: config.provider,
        apiKey: config.apiKey,
        model: config.model,
      }),
      ...(opcoes.signal ? { signal: opcoes.signal } : {}),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      throw new Error(data?.error || data?.erro || 'Falha ao testar conexão com o provedor.');
    }

    return data;
  }
}
