import { obterRuntimeFormularios } from '@/infraestrutura/formularios/runtimeServidor';

export async function GET(request) {
  return obterRuntimeFormularios().formularios.turmas(request);
}
