import { render, screen, cleanup, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { IndicadorEnvios, ConsultaEnviosConcluida } from '@/components/envios/IndicadorEnvios';
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  sessionStorage.clear();
});
it('agrupa cards em uma consulta, mostra novos e zero distintamente', async () => {
  const fetcher = vi.fn(async (_url, op) => {
    const b = JSON.parse(op.body);
    return {
      ok: true,
      json: async () => ({
        uid: 'p',
        itens: b.recursos.map((r, i) => ({
          recurso: r,
          estado: 'ok',
          total: 5,
          novos: i ? 0 : 3,
          corte: 123,
          rotulo: 'envios'
        }))
      })
    };
  });
  vi.stubGlobal('fetch', fetcher);
  render(<><IndicadorEnvios conta="firebase:p" recurso={{
      tipo: 'atividade',
      id: 'a'
    }} obterToken={async () => 't'} /><IndicadorEnvios conta="firebase:p" recurso={{
      tipo: 'atividade',
      id: 'b'
    }} obterToken={async () => 't'} /></>);
  await screen.findByText('3 novos envios');
  expect(screen.getByText('Sem novos envios')).toBeInTheDocument();
  expect(fetcher).toHaveBeenCalledTimes(1);
});
it('erro permanece indisponível e não vira zero', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => ({
    ok: false
  })));
  render(<IndicadorEnvios conta="firebase:q" recurso={{
    tipo: 'formulario',
    id: 'f'
  }} obterToken={async () => 't'} />);
  await screen.findByText('Envios indisponíveis');
  expect(screen.queryByText('Sem novos envios')).not.toBeInTheDocument();
});
it('sem corte observado ou detalhe carregado não marca visto', async () => {
  const fetcher = vi.fn();
  vi.stubGlobal('fetch', fetcher);
  const {
    rerender
  } = render(<ConsultaEnviosConcluida conta="firebase:z" recurso={{
    tipo: 'atividade',
    id: 'a'
  }} pronto={false} obterToken={async () => 't'} />);
  rerender(<ConsultaEnviosConcluida conta="firebase:z" recurso={{
    tipo: 'atividade',
    id: 'a'
  }} pronto obterToken={async () => 't'} />);
  await waitFor(() => expect(fetcher).not.toHaveBeenCalled());
});
