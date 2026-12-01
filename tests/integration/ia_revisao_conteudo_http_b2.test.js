/**
 * Testes de Integração HTTP — IA-03 B2.1: Fronteira das Rotas de Geração
 * (`POST /api/adaptacoes/gerar` e `POST /api/corrigir` + `criarHandlerCorrigir`).
 *
 * Verifica:
 * - Autenticação independente preservada (401 sem sessão mesmo com revisaoConteudo válida);
 * - Cópia revisada efetivamente enviada a `callAI` (sem sentinela original, sem PII/clínico B1);
 * - Confirmar snapshot A e enviar B: rejeição pré-provedor nas duas rotas, sem expor conteúdo na mensagem;
 * - Sem revisão: rejeição pré-provedor no contrato ativado (`POST /api/adaptacoes/gerar` ativo por padrão
 *   e `criarHandlerCorrigir({ exigirRevisaoConteudo: true })` para redação);
 * - Caminho legado `imageBase64` em `/api/corrigir`: zero bypass no contrato ativado (rejeitado 409 pré-provedor)
 *   e rejeitado quando combinado com `revisaoConteudo` mesmo no modo preparatório;
 * - Declaração comprova apenas correspondência ao snapshot, NÃO anonimização ou consentimento legal.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const estadoAuth = vi.hoisted(() => ({
  contas: new Map([
    ['token-docente-a', { uid: 'docente-a', email: 'docentea@escola.test' }],
  ]),
}));

vi.mock('@/lib/firebase-admin', () => ({
  getAdminApp: () => ({}),
}));
vi.mock('firebase-admin/auth', () => ({
  getAuth: () => ({
    verifyIdToken: async (token, checkRevoked) => {
      if (checkRevoked !== true || !estadoAuth.contas.has(token)) {
        throw new Error('INVALID_TOKEN');
      }
      return estadoAuth.contas.get(token);
    },
  }),
}));
vi.mock('../../frontend/node_modules/firebase-admin/lib/esm/auth/index.js', () => ({
  getAuth: () => ({
    verifyIdToken: async (token, checkRevoked) => {
      if (checkRevoked !== true || !estadoAuth.contas.has(token)) {
        throw new Error('INVALID_TOKEN');
      }
      return estadoAuth.contas.get(token);
    },
  }),
}));

import * as provedorCentral from '@/lib/ai-provider-central';
import {
  criarRascunhoRevisaoRedacao,
  criarRascunhoRevisaoAdaptacoes,
  atualizarCampoCopiaRevisao,
  definirConfirmacaoRevisao,
  construirPedidoExternoRedacaoRevisado,
  construirPedidoExternoAdaptacoesRevisado,
} from '@/dominio/ai/revisaoConteudoIA';
import { POST as postAdaptacoes } from '@/app/api/adaptacoes/gerar/route';
import { POST as postCorrigir } from '@/app/api/corrigir/route';
import { criarHandlerCorrigir } from '@/infraestrutura/ai/handlersGeracaoRevisadaIA';

const RESPOSTA_CORRECAO_COMPLETA =
  '```json\n{"c1":160,"c2":160,"c3":160,"c4":160,"c5":200,"total":840,"anulada":false,"motivoAnulacao":null}\n```\n### Devolutiva\nBoa argumentação.';

const RESPOSTA_ADAPTACAO_VALIDA = JSON.stringify({
  sucesso: true,
  titulo: 'Atividade: Ciclo da Água',
  disciplina: 'Ciências',
  anoEscolar: '6º Ano',
  aluno: { nome: 'INVENTADO_PELO_MODELO', necessidades: ['cegueira'] },
  diretrizesHarmonizadas: ['Passos curtos e literais'],
  atividadeAdaptada: {
    instrucoesAluno: 'Responda com calma.',
    questoes: [
      {
        numero: 1,
        enunciado: 'Qual etapa transforma água líquida em vapor?',
        tipo: 'multipla_escolha',
        alternativas: ['A) Evaporação', 'B) Solidificação', 'C) Fusão'],
        gabarito: 'A',
      },
    ],
  },
  guiaMediacao: {
    objetivoPedagogicoInalterado: 'Compreender mudanças de estado físico no ciclo hidrológico.',
    tempoEstimado: '25 minutos',
    passoAPassoProfessor: ['Apresente esquema simples antes da leitura.'],
  },
});

function montarRequest(url, body, { token = 'token-docente-a', apiKey = 'sk-docente-a-ficticia' } = {}) {
  const headers = new Headers({
    'content-type': 'application/json',
    host: 'localhost:3000',
    origin: 'http://localhost:3000',
  });
  if (token) headers.set('authorization', `Bearer ${token}`);
  if (apiKey) {
    headers.set('x-user-ai-provider', 'openai');
    headers.set('x-user-ai-key', apiKey);
    headers.set('x-user-ai-model', 'gpt-4o-mini');
  }
  return new Request(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
}

describe('IA-03 B2.1 — Verificação da Declaração de Revisão nas Rotas HTTP', () => {
  const fetchOriginal = globalThis.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = fetchOriginal;
    vi.restoreAllMocks();
  });

  it('POST /api/adaptacoes/gerar (contrato ativado): rejeita pré-provedor ausência de revisão, divergência A->B e falta de sessão (401)', async () => {
    const spyCallAI = vi.spyOn(provedorCentral, 'callAI');
    const gatewayFetch = vi.fn();
    globalThis.fetch = gatewayFetch;

    // 1. Sem revisão -> rejeição 400 antes do provedor, sem ecoar o conteúdo enviado
    const segredoConteudo = 'CONTEUDO_SENSIVEL_NAO_ECOADO_NO_ERRO_7788';
    const semRevisao = await postAdaptacoes(
      montarRequest('http://localhost:3000/api/adaptacoes/gerar', {
        modo: 'adaptar',
        conteudoBase: segredoConteudo,
        disciplina: 'Ciências',
        anoEscolar: '6º Ano',
        aluno: { nome: 'Lucas', necessidades: ['tea'] },
      })
    );
    expect(semRevisao.status).toBe(400);
    expect(semRevisao.headers.get('cache-control')).toContain('no-store');
    const erroSemRevisao = await semRevisao.json();
    expect(erroSemRevisao.error).toBe('CONTENT_REVIEW_REQUIRED');
    expect(JSON.stringify(erroSemRevisao)).not.toContain(segredoConteudo);
    expect(spyCallAI).not.toHaveBeenCalled();
    expect(gatewayFetch).not.toHaveBeenCalled();

    // 2. Confirmar snapshot A e enviar conteúdo B -> rejeição 400 antes do provedor
    let rascunhoA = criarRascunhoRevisaoAdaptacoes({
      versaoVisual: 2,
      modo: 'adaptar',
      conteudoBase: 'Texto revisado A.',
      disciplina: 'Ciências',
      anoEscolar: '6º Ano',
      necessidades: ['tea'],
    });
    rascunhoA = definirConfirmacaoRevisao(rascunhoA, true);
    const pedidoConfirmadoA = construirPedidoExternoAdaptacoesRevisado(rascunhoA, {
      alunoLocal: { nome: 'Lucas', necessidades: ['tea'] },
    });

    const divergenteB = await postAdaptacoes(
      montarRequest('http://localhost:3000/api/adaptacoes/gerar', {
        ...pedidoConfirmadoA,
        conteudoBase: `Texto adulterado B (${segredoConteudo})`,
      })
    );
    expect(divergenteB.status).toBe(400);
    const erroDivergente = await divergenteB.json();
    expect(erroDivergente.error).toBe('CONTENT_REVIEW_MISMATCH');
    expect(JSON.stringify(erroDivergente)).not.toContain(segredoConteudo);
    expect(spyCallAI).not.toHaveBeenCalled();

    // 3. Declaração válida NÃO substitui autenticação: sem sessão continua 401
    const semSessaoComRevisao = await postAdaptacoes(
      montarRequest('http://localhost:3000/api/adaptacoes/gerar', pedidoConfirmadoA, {
        token: null,
      })
    );
    expect(semSessaoComRevisao.status).toBe(401);
    expect(spyCallAI).not.toHaveBeenCalled();
  });

  it('POST /api/adaptacoes/gerar: encaminha apenas cópia revisada e apoios B1 ao provedor, preservando associação local', async () => {
    const spyCallAI = vi.spyOn(provedorCentral, 'callAI');
    globalThis.fetch = vi.fn(async () =>
      Response.json({
        choices: [{ message: { content: RESPOSTA_ADAPTACAO_VALIDA }, finish_reason: 'stop' }],
      })
    );

    const fonteBruta = {
      contaId: 'docente-a',
      versaoVisual: 2,
      modo: 'adaptar',
      conteudoBase: 'Escola Municipal Y — Aluno SENTINELA_LUCAS_909: Explique a evaporação.',
      disciplina: 'Ciências',
      anoEscolar: '6º Ano',
      quantidadeQuestoes: 1,
      tiposQuestoes: ['multipla_escolha'],
      aluno: {
        nome: 'SENTINELA_LUCAS_909',
        necessidades: ['tea', 'di'],
        hiperfoco: 'SENTINELA_HIPERFOCO_AVIOES',
        observacoes: 'SENTINELA_LAUDO_CLINICO',
      },
    };
    const fonteSnapshot = structuredClone(fonteBruta);

    let rascunho = criarRascunhoRevisaoAdaptacoes(fonteBruta);
    rascunho = atualizarCampoCopiaRevisao(rascunho, 'conteudoBase', 'Explique a evaporação.');
    rascunho = definirConfirmacaoRevisao(rascunho, true);

    const pedido = construirPedidoExternoAdaptacoesRevisado(rascunho, {
      alunoLocal: fonteBruta.aluno,
    });

    const res = await postAdaptacoes(
      montarRequest('http://localhost:3000/api/adaptacoes/gerar', pedido)
    );
    expect(res.status).toBe(200);
    expect(fonteBruta).toEqual(fonteSnapshot);

    expect(spyCallAI).toHaveBeenCalledTimes(1);
    const argsCallAI = JSON.stringify(spyCallAI.mock.calls[0]);
    expect(argsCallAI).toContain('Explique a evaporação.');
    expect(argsCallAI).not.toContain('SENTINELA_LUCAS_909');
    expect(argsCallAI).not.toContain('SENTINELA_HIPERFOCO_AVIOES');
    expect(argsCallAI).not.toContain('SENTINELA_LAUDO_CLINICO');
    expect(argsCallAI).not.toContain('TEA');

    const json = await res.json();
    expect(json.aluno).toEqual({
      nome: 'SENTINELA_LUCAS_909',
      necessidades: ['tea', 'di'],
    });
  });

  it('POST /api/corrigir e criarHandlerCorrigir: valida divergência A->B, bloqueia imageBase64 sem bypass no contrato ativado e encaminha só cópia revisada', async () => {
    const spyCallAI = vi.spyOn(provedorCentral, 'callAI');
    const gatewayFetch = vi.fn(async () =>
      Response.json({
        choices: [{ message: { content: RESPOSTA_CORRECAO_COMPLETA }, finish_reason: 'stop' }],
      })
    );
    globalThis.fetch = gatewayFetch;

    const corrigirContratoAtivado = criarHandlerCorrigir({ exigirRevisaoConteudo: true });

    // 1. Contrato ativado sem revisão -> 400 antes do provedor
    const semRevisao = await corrigirContratoAtivado(
      montarRequest('http://localhost:3000/api/corrigir', {
        text: 'Redação sem declaração de revisão.',
        essayTheme: 'Educação',
      })
    );
    expect(semRevisao.status).toBe(400);
    expect((await semRevisao.json()).error).toBe('CONTENT_REVIEW_REQUIRED');
    expect(spyCallAI).not.toHaveBeenCalled();

    // 2. Contrato ativado com imageBase64 -> ZERO bypass (409 DIRECT_IMAGE_REQUIRES_B2_2 antes de OCR/callAI)
    const imagemDireta = await corrigirContratoAtivado(
      montarRequest('http://localhost:3000/api/corrigir', {
        imageBase64: 'cGl4ZWxz',
        essayTheme: 'Educação',
      })
    );
    expect(imagemDireta.status).toBe(409);
    expect((await imagemDireta.json()).error).toBe('DIRECT_IMAGE_REQUIRES_B2_2');
    expect(spyCallAI).not.toHaveBeenCalled();
    expect(gatewayFetch).not.toHaveBeenCalled();

    // 3. Na rota POST padrão, confirmar snapshot A e enviar texto/opção B -> rejeição 400 antes de callAI
    let rascunhoRedacao = criarRascunhoRevisaoRedacao({
      contaId: 'docente-a',
      nome: 'SENTINELA_ESTUDANTE_JULIA',
      turmaNome: 'SENTINELA_TURMA_301',
      texto: 'Redação original de SENTINELA_ESTUDANTE_JULIA sobre meio ambiente.',
      tema: 'Preservação ambiental',
      motivador: 'Texto motivador oficial.',
      depth: 'analyzed',
      competencias: ['c1', 'c2', 'c3', 'c4', 'c5'],
    });
    rascunhoRedacao = atualizarCampoCopiaRevisao(
      rascunhoRedacao,
      'texto',
      'Redação dissertativa sobre meio ambiente.'
    );
    rascunhoRedacao = definirConfirmacaoRevisao(rascunhoRedacao, true);
    const pedidoRevisado = construirPedidoExternoRedacaoRevisado(rascunhoRedacao, {
      loginAluno: 'julia1205',
    });

    const adulterado = await postCorrigir(
      montarRequest('http://localhost:3000/api/corrigir', {
        ...pedidoRevisado,
        text: 'Texto não revisado injetado B',
      })
    );
    expect(adulterado.status).toBe(400);
    expect((await adulterado.json()).error).toBe('CONTENT_REVIEW_MISMATCH');
    expect(spyCallAI).not.toHaveBeenCalled();

    // Tentar injetar imageBase64 junto com revisaoConteudo na rota padrão também falha pré-provedor
    const conflitoImagem = await postCorrigir(
      montarRequest('http://localhost:3000/api/corrigir', {
        ...pedidoRevisado,
        imageBase64: 'cGl4ZWxz',
      })
    );
    expect(conflitoImagem.status).toBe(409);
    expect((await conflitoImagem.json()).error).toBe('DIRECT_IMAGE_REQUIRES_B2_2');
    expect(spyCallAI).not.toHaveBeenCalled();

    // 4. Sem sessão com revisaoConteudo válida -> 401
    const semSessao = await postCorrigir(
      montarRequest('http://localhost:3000/api/corrigir', pedidoRevisado, { token: null })
    );
    expect(semSessao.status).toBe(401);
    expect(spyCallAI).not.toHaveBeenCalled();

    // 5. Envio íntegro da cópia revisada -> 200, sem sentinelas no callAI/fetch, preservando associação local
    const ok = await corrigirContratoAtivado(
      montarRequest('http://localhost:3000/api/corrigir', pedidoRevisado)
    );
    expect(ok.status).toBe(200);
    const bodyOk = await ok.json();
    expect(bodyOk.scores.total).toBe(840);
    expect(bodyOk.login).toBe('julia1205');

    expect(spyCallAI).toHaveBeenCalledTimes(1);
    const enviadoCallAI = JSON.stringify(spyCallAI.mock.calls[0]);
    expect(enviadoCallAI).toContain('Redação dissertativa sobre meio ambiente.');
    expect(enviadoCallAI).not.toContain('SENTINELA_ESTUDANTE_JULIA');
    expect(enviadoCallAI).not.toContain('SENTINELA_TURMA_301');
  });

  it('documenta honestamente que confirmação de revisão NÃO comprova anonimato caso docente mantenha dados no texto', async () => {
    const spyCallAI = vi.spyOn(provedorCentral, 'callAI');
    globalThis.fetch = vi.fn(async () =>
      Response.json({
        choices: [{ message: { content: RESPOSTA_CORRECAO_COMPLETA }, finish_reason: 'stop' }],
      })
    );

    const corrigirContratoAtivado = criarHandlerCorrigir({ exigirRevisaoConteudo: true });
    let rascunho = criarRascunhoRevisaoRedacao({
      contaId: 'docente-a',
      texto: 'Assinado voluntariamente no corpo: Rafael Souza.',
      tema: 'Ética',
    });
    rascunho = definirConfirmacaoRevisao(rascunho, true);
    const pedido = construirPedidoExternoRedacaoRevisado(rascunho);

    const res = await corrigirContratoAtivado(
      montarRequest('http://localhost:3000/api/corrigir', pedido)
    );
    expect(res.status).toBe(200);
    expect(JSON.stringify(spyCallAI.mock.calls[0])).toContain('Rafael Souza');
  });
});
