import { obterRuntimeFormularios } from '@/infraestrutura/formularios/runtimeServidor';

export async function GET(request) {
  return obterRuntimeFormularios().aplicacoes.listar(request);
}
