import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ImportPlanejamentoModal } from '@/components/calendario/ImportPlanejamentoModal';
const estado = vi.hoisted(() => ({ conta: 'firebase:prof-a', salvar: vi.fn() }));
vi.mock('@/infraestrutura/ai/sessaoClienteIA', () => ({ obterContaAtualIA: () => estado.conta }));
vi.mock('@/utils/aiHeaders', () => ({ obterHeadersAutenticadosIA: async () => ({ authorization: 'Bearer sintetico', 'x-user-ai-key': 'ficticia' }) }));
vi.mock('@/hooks/calendario/useCalendarioPedagogico', () => ({ useCalendarioPedagogico: () => ({ salvarPlanejamento: estado.salvar }) }));
vi.mock('@/hooks/ai/useRevisaoArquivoOCR', () => ({ useRevisaoArquivoOCR: () => ({ preparando: false, enviandoOCR: false, revisaoArquivo: null, propsPainel: null, limpar: vi.fn() }) }));
beforeEach(() => {
 estado.conta = 'firebase:prof-a';
 vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ topicos: [{ titulo: 'Tópico fictício', descricao: 'Contexto', duracaoEstimadaAulas: 1 }] }) })));
});
afterEach(() => { cleanup(); vi.clearAllMocks(); vi.unstubAllGlobals(); });
it.each([true, false])('troca de sessão antes de salvar impede iniciar persistência (callback próprio=%s)', async callbackProprio => {
 const onSalvar = vi.fn().mockResolvedValue(undefined);
 render(<ImportPlanejamentoModal isOpen turmaSelecionada={{ id: 't1', nome: '101', disciplina: 'Arte' }} anoLetivo={2027} onClose={vi.fn()} {...(callbackProprio ? { onSalvar } : {})} />);
 fireEvent.change(screen.getByLabelText('Texto do planejamento'), { target: { value: 'Plano fictício' } });
 fireEvent.click(screen.getByRole('button', { name: 'Extrair conteúdos' }));
 fireEvent.click(screen.getByRole('checkbox', { name: /conferi/i }));
 fireEvent.click(screen.getByRole('button', { name: 'Confirmar e organizar com IA' }));
 await screen.findByLabelText('Título do conteúdo 1');
 estado.conta = 'firebase:prof-b'; // sem rerender antes da ação de gravação
 fireEvent.click(screen.getByRole('button', { name: 'Salvar conteúdos' }));
 expect(onSalvar).not.toHaveBeenCalled();
 expect(estado.salvar).not.toHaveBeenCalled();
});
