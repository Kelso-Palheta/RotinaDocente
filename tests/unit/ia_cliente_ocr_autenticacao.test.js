/**
 * Testes Unitários — Pacote A: Cliente Fail-Closed (obterHeadersAutenticadosIA),
 * Invariância de Conta/Chave/Cancelamento e Composição Segura no OCR.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const estadoMock = vi.hoisted(() => ({
  firebaseUser: null,
  tokensDjango: { access: null, refresh: null },
}));

vi.mock('@/lib/firebase', () => ({
  get auth() {
    return { currentUser: estadoMock.firebaseUser };
  },
}));

vi.mock('@/lib/api-client', () => ({
  api: {
    getTokens: () => ({ ...estadoMock.tokensDjango }),
  },
}));

import { AIConfig } from '@/dominio/ai/AIConfig';
import { AIConfigContaRepository } from '@/infraestrutura/ai/AIConfigContaRepository';
import {
  registrarContaFirebaseIA,
  registrarContaDjangoIA,
  encerrarContaIA,
} from '@/infraestrutura/ai/sessaoClienteIA';
import { obterHeadersAutenticadosIA, comporHeadersOCR } from '@/utils/aiHeaders';
import { AIConfigService } from '@/aplicacao/ai/AIConfigService';
import { extractTextFromImageVision, extractTextFromPDFDocument } from '@/utils/atividades/visionExtractor';
import { extrairPDFVisual, extrairImagemDocumento } from '@/infraestrutura/documentos/extracaoVisual';
import { corrigirAtividade } from '@/utils/atividades/correcaoIA';
import { extrairNotasSimulado } from '@/utils/diario/importarSimuladoIA';

function criarSessionStorageMemoria() {
  const mapa = new Map();
  return {
    getItem: (k) => (mapa.has(k) ? mapa.get(k) : null),
    setItem: (k, v) => mapa.set(k, String(v)),
    removeItem: (k) => mapa.delete(k),
    clear: () => mapa.clear(),
  };
}

describe('Pacote A: Cliente Fail-Closed e Composição Segura de OCR', () => {
  const fetchOriginal = globalThis.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('sessionStorage', criarSessionStorageMemoria());
    estadoMock.firebaseUser = null;
    estadoMock.tokensDjango = { access: null, refresh: null };
    encerrarContaIA();
  });

  afterEach(() => {
    encerrarContaIA();
    globalThis.fetch = fetchOriginal;
    vi.unstubAllGlobals();
  });

  describe('1. obterHeadersAutenticadosIA — fail-closed e invariância de conta', () => {
    it('troca de conta durante getIdToken NÃO retorna chave antiga nem prossegue sem Bearer', async () => {
      let resolverTokenA;
      estadoMock.firebaseUser = {
        uid: 'A',
        getIdToken: () => new Promise((resolve) => { resolverTokenA = resolve; }),
      };
      registrarContaFirebaseIA('A');
      const repo = new AIConfigContaRepository();
      repo.salvarLocal(
        new AIConfig({ provider: 'openai', apiKey: 'segredo-ficticio-A', model: 'gpt-4o' }),
        'firebase:A'
      );

      const pedido = obterHeadersAutenticadosIA();

      // Conta muda para B enquanto getIdToken de A ainda está pendente
      estadoMock.firebaseUser = {
        uid: 'B',
        getIdToken: async () => 'token-novo-B',
      };
      registrarContaFirebaseIA('B');
      resolverTokenA('token-antigo-A');

      let erroCapturado = null;
      let resultado;
      try {
        resultado = await pedido;
      } catch (err) {
        erroCapturado = err;
      }

      expect(resultado).toBeUndefined();
      expect(erroCapturado).toBeTruthy();
      expect(String(erroCapturado.message)).not.toContain('segredo-ficticio-A');
      expect(String(erroCapturado.message)).not.toContain('token-antigo-A');
    });

    it('rejeita quando não há sessão ativa, sem retornar segredos e com zero fetch nos consumidores', async () => {
      const fetchMock = vi.fn();
      globalThis.fetch = fetchMock;

      await expect(obterHeadersAutenticadosIA()).rejects.toThrow(/sessão/i);

      await expect(
        corrigirAtividade({
          questoes: [{ id: 'q1', tipo: 'discursiva', enunciado: 'Explique.', notaMaxima: 2 }],
          respostas: { q1: { resposta: 'Resposta.' } },
        })
      ).rejects.toThrow(/sessão/i);

      await expect(
        extrairNotasSimulado([{ name: 'notas.pdf', type: 'application/pdf' }], { bimestre: 1 })
      ).rejects.toThrow(/sessão/i);

      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('respeita AbortSignal cancelado antes ou durante getIdToken e sanitiza erro do SDK', async () => {
      let resolverToken;
      estadoMock.firebaseUser = {
        uid: 'prof1',
        getIdToken: () => new Promise((resolve) => { resolverToken = resolve; }),
      };
      registrarContaFirebaseIA('prof1');
      new AIConfigContaRepository().salvarLocal(
        new AIConfig({ provider: 'gemini', apiKey: 'AIza-segredo-1', model: 'gemini-3.6-flash' }),
        'firebase:prof1'
      );

      const controller = new AbortController();
      const promessa = obterHeadersAutenticadosIA({ signal: controller.signal });
      controller.abort();
      resolverToken('token-apos-abort');

      await expect(promessa).rejects.toMatchObject({ name: 'AbortError' });

      // Erro do SDK contendo token não vaza na mensagem pública
      estadoMock.firebaseUser = {
        uid: 'prof1',
        getIdToken: async () => {
          throw new Error('Firebase SDK internal failure token=eyJhbGciOiJSUzI1NiJ9.SEGREDO');
        },
      };
      let erroSdk = null;
      try {
        await obterHeadersAutenticadosIA();
      } catch (e) {
        erroSdk = e;
      }
      expect(erroSdk).toBeTruthy();
      expect(erroSdk.message).not.toContain('eyJhbGciOiJSUzI1NiJ9.SEGREDO');
      expect(erroSdk.message).not.toContain('AIza-segredo-1');
    });

    it('retorna headers completos para Firebase e Django válidos e falha fechado se token Django divergir', async () => {
      estadoMock.tokensDjango = { access: 'jwt-django-ativo', refresh: 'ref-1' };
      registrarContaDjangoIA('42', 'jwt-django-ativo');
      new AIConfigContaRepository().salvarLocal(
        new AIConfig({ provider: 'openai', apiKey: 'sk-django-42', model: 'gpt-4o-mini' }),
        'django:42'
      );

      const headersDj = await obterHeadersAutenticadosIA({ contaEsperada: '42' });
      expect(headersDj).toEqual({
        'x-user-ai-provider': 'openai',
        'x-user-ai-key': 'sk-django-42',
        'x-user-ai-model': 'gpt-4o-mini',
        authorization: 'Bearer jwt-django-ativo',
        'x-user-ai-auth-provider': 'django',
      });

      // Se o token no api-client mudar sem reconfirmação do perfil, falha fechado
      estadoMock.tokensDjango = { access: 'jwt-outro-usuario', refresh: 'ref-2' };
      await expect(obterHeadersAutenticadosIA()).rejects.toThrow(/sessão/i);
    });

    it('AIConfigService.testarConexao funciona antes de salvar chave na sessão e aborta com zero fetch se a conta mudar', async () => {
      let resolverTokenA;
      estadoMock.firebaseUser = {
        uid: 'A',
        getIdToken: () => new Promise((resolve) => { resolverTokenA = resolve; }),
      };
      registrarContaFirebaseIA('A');

      const fetchMock = vi.fn(async () =>
        Response.json({ ok: true, provider: 'openai', model: 'gpt-4o-mini', latencyMs: 12, message: 'OK' })
      );
      globalThis.fetch = fetchMock;

      const svc = new AIConfigService();
      const tentativaTrocada = svc.testarConexao(
        { provider: 'openai', apiKey: 'sk-candidata-A', model: 'gpt-4o-mini' },
        { contaEsperada: 'firebase:A' }
      );

      // Troca conta para B antes de resolver token
      estadoMock.firebaseUser = { uid: 'B', getIdToken: async () => 'token-B' };
      registrarContaFirebaseIA('B');
      resolverTokenA('token-A');

      await expect(tentativaTrocada).rejects.toThrow(/conta|sessão/i);
      expect(fetchMock).not.toHaveBeenCalled();

      // Agora na conta B estável, mesmo sem chave previamente salva no sessionStorage:
      const ok = await svc.testarConexao(
        { provider: 'openai', apiKey: 'sk-candidata-B', model: 'gpt-4o-mini' },
        { contaEsperada: 'firebase:B' }
      );
      expect(ok.ok).toBe(true);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(fetchMock.mock.calls[0][1].headers.authorization).toBe('Bearer token-B');
      expect(fetchMock.mock.calls[0][1].headers['x-user-ai-auth-provider']).toBe('firebase');
    });
  });

  describe('2. Composição segura de headers no OCR (visionExtractor e extracaoVisual)', () => {
    it('headers BYOK explícitos NÃO dispensam autenticação e NÃO sobrescrevem Authorization/emissor', async () => {
      estadoMock.firebaseUser = {
        uid: 'docente1',
        getIdToken: async () => 'token-firebase-verificado',
      };
      registrarContaFirebaseIA('docente1');
      new AIConfigContaRepository().salvarLocal(
        new AIConfig({ provider: 'gemini', apiKey: 'segredo-ficticio', model: 'gemini-3.6-flash' }),
        'firebase:docente1'
      );

      const fetchMock = vi.fn(async () => Response.json({ text: 'Texto transcrito com segurança.' }));
      globalThis.fetch = fetchMock;

      const texto = await extractTextFromImageVision('aW1hZ2Vt', {
        headers: {
          'x-user-ai-key': 'segredo-ficticio',
          authorization: 'Bearer TENTATIVA-DE-SPOOF',
          'x-user-ai-auth-provider': 'django',
        },
      });

      expect(texto).toBe('Texto transcrito com segurança.');
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const sentHeaders = fetchMock.mock.calls[0][1].headers;
      expect(sentHeaders.authorization).toBe('Bearer token-firebase-verificado');
      expect(sentHeaders['x-user-ai-auth-provider']).toBe('firebase');
      expect(sentHeaders['x-user-ai-key']).toBe('segredo-ficticio');
    });

    it('bloqueia chave BYOK explícita pertencente a outra conta ou sem sessão ativa (zero fetch)', async () => {
      const fetchMock = vi.fn();
      globalThis.fetch = fetchMock;

      // Sem sessão ativa
      await expect(
        extractTextFromImageVision('aW1hZ2Vt', { headers: { 'x-user-ai-key': 'chave-solta' } })
      ).rejects.toThrow(/sessão/i);
      expect(fetchMock).not.toHaveBeenCalled();

      // Conta B ativa possui outra chave (ou nenhuma chave), enquanto options.headers traz chave da Conta A
      estadoMock.firebaseUser = { uid: 'B', getIdToken: async () => 'token-B' };
      registrarContaFirebaseIA('B');
      new AIConfigContaRepository().salvarLocal(
        new AIConfig({ provider: 'gemini', apiKey: 'chave-legitima-B', model: 'gemini-3.6-flash' }),
        'firebase:B'
      );

      await expect(
        extractTextFromImageVision('aW1hZ2Vt', { headers: { 'x-user-ai-key': 'chave-antiga-A' } })
      ).rejects.toThrow(/chave|conta|sessão/i);

      const fileImg = {
        name: 'pagina.png',
        type: 'image/png',
        size: 6,
        arrayBuffer: async () => new TextEncoder().encode('imagem').buffer,
      };
      await expect(
        extrairImagemDocumento(fileImg, { headers: { 'x-user-ai-key': 'chave-antiga-A' } })
      ).rejects.toThrow(/chave|conta|sessão/i);

      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('preserva semântica de headers:{} no Studio (não usa chave da sessão nem chama IA automaticamente)', async () => {
      // Mesmo com professor autenticado e chave salva na sessão:
      estadoMock.firebaseUser = { uid: 'profStudio', getIdToken: async () => 'token-studio' };
      registrarContaFirebaseIA('profStudio');
      new AIConfigContaRepository().salvarLocal(
        new AIConfig({ provider: 'gemini', apiKey: 'chave-salva-na-sessao', model: 'gemini-3.6-flash' }),
        'firebase:profStudio'
      );

      const fetchMock = vi.fn();
      const renderPage = vi.fn(async () => 'data:image/jpeg;base64,aW1hZ2Vt');
      globalThis.fetch = fetchMock;

      const textoDigital = 'Conteúdo digital extenso da apostila com mais de cinquenta caracteres válidos.';
      const pdfDigital = {
        numPages: 1,
        getPage: async () => ({ getTextContent: async () => ({ items: [{ str: textoDigital }] }) }),
      };
      await expect(extrairPDFVisual(pdfDigital, { headers: {} })).resolves.toBe(textoDigital);
      expect(fetchMock).not.toHaveBeenCalled();

      const pdfEscaneado = {
        numPages: 1,
        getPage: async () => ({ getTextContent: async () => ({ items: [] }) }),
      };
      await expect(extrairPDFVisual(pdfEscaneado, { headers: {}, renderPage })).rejects.toThrow(/AI_KEY_REQUIRED/);
      await expect(extractTextFromPDFDocument(pdfEscaneado, { headers: {}, renderPage })).rejects.toThrow(/AI_KEY_REQUIRED/);
      await expect(extractTextFromImageVision('aW1hZ2Vt', { headers: {} })).rejects.toThrow(/AI_KEY_REQUIRED/);
      expect(renderPage).not.toHaveBeenCalled();
      expect(fetchMock).not.toHaveBeenCalled();

      expect(await comporHeadersOCR({})).toEqual({});
    });
  });
});
