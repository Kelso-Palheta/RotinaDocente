import { obterRuntimeFormularios } from '@/infraestrutura/formularios/runtimeServidor';

export async function GET(request, context) {
  const { id } = await context.params;
  return obterRuntimeFormularios().aplicacoes.obter(request, id);
}

export async function DELETE(request, context) {
  const { id } = await context.params;
  return obterRuntimeFormularios().aplicacoes.excluir(request, id);
}
