import { obterRuntimeFormularios } from '@/infraestrutura/formularios/runtimeServidor';

export async function GET(request, context) {
  const { id } = await context.params;
  return obterRuntimeFormularios().formularios.obter(request, id);
}

export async function PATCH(request, context) {
  const { id } = await context.params;
  return obterRuntimeFormularios().formularios.atualizar(request, id);
}
