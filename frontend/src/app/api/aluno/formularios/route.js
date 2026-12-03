import { obterRuntimeFormularios } from '@/infraestrutura/formularios/runtimeServidor';

export async function GET(request) {
  return obterRuntimeFormularios().aluno.listar(request);
}
