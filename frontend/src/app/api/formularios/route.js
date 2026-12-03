import { obterRuntimeFormularios } from '@/infraestrutura/formularios/runtimeServidor';

export async function GET(request) {
  return obterRuntimeFormularios().formularios.listar(request);
}

export async function POST(request) {
  return obterRuntimeFormularios().formularios.criar(request);
}
