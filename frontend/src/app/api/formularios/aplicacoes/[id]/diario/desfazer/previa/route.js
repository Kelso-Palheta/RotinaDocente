import { obterRuntimeFormularios } from '@/infraestrutura/formularios/runtimeServidor';

export async function POST(request, context) {
  const { id } = await context.params;
  return obterRuntimeFormularios().envioDiario.previaDesfazer(request, id);
}
