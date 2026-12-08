import {revogarConexaoIA} from '../../infraestrutura/ai/revisaoAbasIA';
import { AIConfig } from '../../dominio/ai/AIConfig';
import { AIConfigContaRepository } from '../../infraestrutura/ai/AIConfigContaRepository';
import { obterHeadersAutenticadosIA } from '@/utils/aiHeaders';

/**
 * Serviço de Aplicação: Casos de Uso de Configuração de IA
 */
export class AIConfigService {
  constructor(repository = null) {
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
  async salvarConfiguracao(userId, dados) {
    const config = new AIConfig(dados);
    if (revogarConexaoIA(userId) === false) throw Error('Não foi possível atualizar a conexão. Feche as outras abas e tente novamente.');
    this.repository.salvarLocal(config, userId);
    return config;
  }

  /**
   * Remove a configuração de IA do professor.
   * @param {string} [userId]
   */
  async removerConfiguracao(userId = null) {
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

    const res = await fetch('/api/ai/test', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        authorization: authHeaders.authorization,
        'x-user-ai-auth-provider': authHeaders['x-user-ai-auth-provider'],
      },
      body: JSON.stringify({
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
