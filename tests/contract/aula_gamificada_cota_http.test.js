import { beforeEach, describe, expect, it, vi } from 'vitest';
import { criarHandlerAulaGamificada } from '@/infraestrutura/aula-gamificada/httpServidor';

const professor = { tipo: 'professor', uid: 'prof-1' };
const aluno = { tipo: 'aluno', loginKey: 'b'.repeat(64) };

const requisicao = (caminho, { metodo = 'GET', headers = {}, body } = {}) =>
  new Request(`http://localhost/api/aula-gamificada${caminho}`, {
    method: metodo,
    headers: {
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

const contexto = (partes) => ({ params: Promise.resolve({ partes }) });

describe('contrato HTTP /api/aula-gamificada — detecção conservadora de quota (Lote A)', () => {
  let service;
  let autenticar;
  let handler;

  beforeEach(() => {
    vi.restoreAllMocks();
    service = {
      catalogo: vi.fn(async () => ({ modalidades: [], turmas: [], questoes: [], salas: [] })),
      gerar: vi.fn(),
      entrar: vi.fn(),
      estado: vi.fn(),
      comandar: vi.fn(),
      responder: vi.fn(),
    };
    autenticar = vi.fn(async (request) => {
      if (request.headers.get('authorization') === 'Bearer prof') return professor;
      if (request.headers.get('cookie')?.includes('aluno_session=ok')) return aluno;
      throw Object.assign(new Error('Sessão inválida ou expirada.'), { status: 401 });
    });
    handler = criarHandlerAulaGamificada({ service, autenticar });
  });

  it('mapeia code=8 com Quota exceeded, resource-exhausted e cause para 503 SERVICE_QUOTA_EXCEEDED + Retry-After: 60', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const errosCota = [
      Object.assign(new Error('8 RESOURCE_EXHAUSTED: Quota exceeded.'), {
        code: 8,
        details: 'Quota exceeded.',
      }),
      Object.assign(new Error('Resource has been exhausted (e.g. check quota).'), {
        code: 'resource-exhausted',
      }),
      Object.assign(new Error('Firestore falhou na leitura.'), {
        cause: Object.assign(new Error('Quota exceeded.'), {
          code: 'firestore/resource-exhausted',
        }),
      }),
    ];

    for (const erro of errosCota) {
      service.estado.mockRejectedValueOnce(erro);
      const resposta = await handler(
        requisicao('/salas/SALA99/estado', {
          headers: {
            cookie: 'aluno_session=ok',
            'x-user-ai-key': 'sk-segredo-nao-vazar',
          },
        }),
        contexto(['salas', 'SALA99', 'estado']),
      );

      expect(resposta.status).toBe(503);
      expect(resposta.headers.get('retry-after')).toBe('60');
      expect(resposta.headers.get('cache-control')).toBe('private, no-store');
      expect(resposta.headers.get('x-content-type-options')).toBe('nosniff');

      const textoBruto = await resposta.text();
      expect(textoBruto).not.toContain('sk-segredo-nao-vazar');
      expect(textoBruto).not.toContain('SALA99');
      expect(textoBruto).not.toContain('RESOURCE_EXHAUSTED');
      expect(textoBruto).not.toMatch(/at\s+\w+\s*\(/);

      const corpo = JSON.parse(textoBruto);
      expect(corpo.error).toBe('SERVICE_QUOTA_EXCEEDED');
      expect(corpo.message).toMatch(/limite|temporariamente|instantes/i);
    }

    const logSerializado = warnSpy.mock.calls.flat().map((v) => JSON.stringify(v)).join(' ');
    expect(logSerializado).toContain('SERVICE_QUOTA_EXCEEDED');
    expect(logSerializado).toContain('/salas/:codigo/estado');
    expect(logSerializado).not.toContain('SALA99');
    expect(logSerializado).not.toContain('sk-segredo-nao-vazar');
    expect(logSerializado).not.toContain(aluno.loginKey);
  });

  it('classifica erro de quota de forma conservadora sem converter outros erros internos ou code=8 sem quota em 503', async () => {
    const outrosErros = [
      new Error('Falha genérica inesperada'),
      Object.assign(new Error('Internal failure'), { code: 13 }),
      Object.assign(new Error('Falha numérica sem relação com limite'), { code: 8 }),
    ];

    for (const erro of outrosErros) {
      service.catalogo.mockRejectedValueOnce(erro);
      const resposta = await handler(
        requisicao('/catalogo', { headers: { authorization: 'Bearer prof' } }),
        contexto(['catalogo']),
      );
      expect(resposta.status).toBe(500);
      expect(resposta.headers.get('retry-after')).toBeNull();
      const corpo = await resposta.json();
      expect(corpo.error).not.toBe('SERVICE_QUOTA_EXCEEDED');
    }
  });

  it('mantém autenticação antes do serviço e preserva erros públicos de domínio', async () => {
    const naoAutenticado = await handler(
      requisicao('/salas/SALA99/estado'),
      contexto(['salas', 'SALA99', 'estado']),
    );
    expect(naoAutenticado.status).toBe(401);
    expect(service.estado).not.toHaveBeenCalled();

    service.comandar.mockRejectedValueOnce(
      Object.assign(new Error('A sala mudou. Atualize antes de comandar.'), {
        status: 409,
        publica: true,
      }),
    );
    const conflito = await handler(
      requisicao('/salas/SALA99/comandos', {
        metodo: 'POST',
        headers: { authorization: 'Bearer prof', origin: 'http://localhost' },
        body: { acao: 'iniciar', requestId: 'cmd-1' },
      }),
      contexto(['salas', 'SALA99', 'comandos']),
    );
    expect(conflito.status).toBe(409);
    expect(await conflito.json()).toEqual({
      error: 'A sala mudou. Atualize antes de comandar.',
      message: 'A sala mudou. Atualize antes de comandar.',
    });
  });
});
