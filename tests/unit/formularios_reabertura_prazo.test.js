import { expect, it } from 'vitest';
import { aplicacaoParaDestinatario, classificarSituacaoAluno, reaberturaAtiva } from '@/dominio/formularios/estados';
const ap = {
    estado: 'encerrada',
    prazoEmMs: 500,
    geracaoAcesso: 2,
    reaberturaAteEmMs: 2000
  },
  dest = {
    reabertura: {
      prazoEmMs: 2000,
      geracao: 2
    }
  };
it('limite exato, geração, revogação e arquivamento prevalecem', () => {
  expect(reaberturaAtiva(ap, 1000)).toBe(true);
  expect(aplicacaoParaDestinatario(ap, dest, 1000)).toMatchObject({
    estado: 'aberta',
    prazoEmMs: 2000
  });
  for (const [a, d, t] of [[ap, dest, 2000], [{
    ...ap,
    geracaoAcesso: 3
  }, dest, 1000], [ap, {
    ...dest,
    revogado: true
  }, 1000], [ap, {
    ...dest,
    enviadoEmMs: 100
  }, 1000], [{
    ...ap,
    estado: 'arquivada'
  }, dest, 1000]]) expect(aplicacaoParaDestinatario(a, d, t).estado).not.toBe('aberta');
});
it('classificação individual conserva já enviados e rascunhos', () => {
  expect(classificarSituacaoAluno({
    aplicacao: ap,
    destinatario: dest,
    rascunho: {
      revisao: 2
    }
  }, 1000)).toBe('rascunho');
  expect(classificarSituacaoAluno({
    aplicacao: ap,
    destinatario: {
      ...dest,
      enviadoEmMs: 100
    }
  }, 1000)).toBe('enviada');
});
