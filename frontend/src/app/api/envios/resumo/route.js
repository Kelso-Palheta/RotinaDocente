import { NextResponse } from 'next/server';
import { autenticarCentralFormularios, lerCorpoJsonLimitado, validarOrigemMutacao } from '@/infraestrutura/formularios/acessoServidor';
import { criarNovosEnvios } from '@/infraestrutura/envios/servidor';
export async function POST(request) {
  const headers = {
    'Cache-Control': 'private, no-store'
  };
  try {
    const ator = await autenticarCentralFormularios(request);
    if (ator.tipo !== 'professor') return NextResponse.json({
      error: 'Acesso docente obrigatório.'
    }, {
      status: 403,
      headers
    });
    validarOrigemMutacao(request);
    const body = await lerCorpoJsonLimitado(request, 16384);
    return NextResponse.json(await criarNovosEnvios().executar(ator.uid, body), {
      headers
    });
  } catch (e) {
    const status = [400, 401, 403, 413].includes(e.status) ? e.status : 500;
    return NextResponse.json({
      error: status === 500 ? 'Não foi possível consultar os envios.' : e.message
    }, {
      status,
      headers
    });
  }
}
