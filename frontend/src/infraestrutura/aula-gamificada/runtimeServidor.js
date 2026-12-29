import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { getAdminDb } from '@/lib/firebase-admin';
import { AulaGamificadaService } from '@/aplicacao/aula-gamificada/AulaGamificadaService';
import { callAI } from '@/lib/ai-provider-central';
import { extrairJsonIA } from '@/utils/extrairJsonIA';
import { FirestoreStore } from './FirestoreStore';
import { GeminiVariantesGateway } from './GeminiVariantesGateway';
import { GeracaoAnualGateway } from './GeracaoAnualGateway';
import {falha} from '@/dominio/aula-gamificada/comum';

const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Adaptador de IA sob demanda (BYOK). A chave chega apenas no header da
 * requisição e nunca é persistida nem devolvida.
 */
const ia = {
  gerarAnual: entrada => new GeracaoAnualGateway().gerar(entrada),
  pesquisarAnual: () => {throw falha(410,'A pesquisa web foi substituída pelo acervo gratuito. Search Grounding exige API paga no Gemini 3 ou posterior. Atualize a página e escolha Acervo curricular gratuito.');},
  async gerar({ systemPrompt, prompt, userConfig }) {
    const texto = await callAI({
      systemPrompt,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.4,
      maxTokens: 8000,
      userConfig,
    });
    return extrairJsonIA(texto);
  },
};

const iaVariantes = new GeminiVariantesGateway({
  chamarIA: ({ prompt, config, signal }) =>
    callAI({
      systemPrompt: 'Responda apenas com JSON válido.',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      maxTokens: 4000,
      userConfig: config,
      signal,
    }),
});

/** Instâncias não guardam autoridade: estado real vive em documentos/transações. */
export function getAulaGamificadaService() {
  return new AulaGamificadaService({
    store: new FirestoreStore(getAdminDb({ modulo: 'jogos' })),
    ia,
    iaVariantes,
    diagnostico: (codigo) => console.warn(`AULA_GAMIFICADA_${codigo}`),
    gerarCodigo: () =>
      [...randomBytes(8)].map((b) => ALFABETO[b % ALFABETO.length]).join(''),
    gerarId: () => randomUUID(),
    idParticipante: (turmaId, alunoId) =>
      createHash('sha256')
        .update(JSON.stringify([turmaId, alunoId]))
        .digest('hex'),
  });
}
