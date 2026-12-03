import { describe, expect, it } from 'vitest';
import { classificarSituacaoAluno } from '@/dominio/formularios/estados';

describe('Revisão independente: destinatário publicado sem envio', () => {
  const agora = 1_700_000_000_000;
  const destinatario = { enviadoEmMs: null, revogado: false };

  it('aplicação aberta sem resposta permanece pendente', () => {
    expect(classificarSituacaoAluno({
      aplicacao: { estado: 'aberta', prazoEmMs: agora + 60_000 },
      destinatario,
      resposta: null,
      rascunho: null,
    }, agora)).toBe('pendente');
  });

  it('aplicação encerrada sem resposta permanece encerrada, nunca enviada', () => {
    expect(classificarSituacaoAluno({
      aplicacao: { estado: 'encerrada', prazoEmMs: agora - 60_000 },
      destinatario,
      resposta: null,
      rascunho: null,
    }, agora)).toBe('encerrada');
  });
});
