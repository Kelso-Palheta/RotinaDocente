import { obterRuntimeFormularios } from '@/infraestrutura/formularios/runtimeServidor';

export async function GET(request, context) {
  const { id } = await context.params;
  return obterRuntimeFormularios().aplicacoes.respostas(request, id);
}
