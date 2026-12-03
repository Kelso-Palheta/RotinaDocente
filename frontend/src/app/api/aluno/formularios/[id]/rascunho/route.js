import { obterRuntimeFormularios } from '@/infraestrutura/formularios/runtimeServidor';

export async function PUT(request, context) {
  const { id } = await context.params;
  return obterRuntimeFormularios().aluno.rascunho(request, id);
}
