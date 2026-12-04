import { EnvioDiarioRepository } from './EnvioDiarioRepository';
import { EnvioNotasDiarioService } from '@/aplicacao/formularios/EnvioNotasDiarioService';
import { getAdminDb } from '@/lib/firebase-admin';
import {
  derivarIdentidadeAtor,
  executarComContextoConsumo,
} from '@/infraestrutura/consumo/contextoServidor';
import { autenticarCentralFormularios } from './acessoServidor';
import { FirestoreFormulariosStore } from './FirestoreStore';
import { FormulariosService } from '@/aplicacao/formularios/FormulariosService';
import { AplicacoesService } from '@/aplicacao/formularios/AplicacoesService';
import { RespostasAlunoService } from '@/aplicacao/formularios/RespostasAlunoService';
import {
  criarHandlerEnvioDiario,
  criarHandlerFormularios,
  criarHandlerAplicacoes,
  criarHandlerAlunoFormularios,
} from './http';

export function obterRuntimeFormularios() {
  const db = getAdminDb({ modulo: 'atividades' });
  const store = new FirestoreFormulariosStore({ db });
  const autenticarComContexto = async (request) => {
    const ator = await autenticarCentralFormularios(request);
    return ator;
  };
  const formulariosService = new FormulariosService({ store });
  const aplicacoesService = new AplicacoesService({ store });
  const alunoService = new RespostasAlunoService({ store });

  const envolver = (handlers, { papel }) =>
    Object.fromEntries(
      Object.entries(handlers).map(([k, fn]) => [
        k,
        async (req, ...args) => {
          const ator = await autenticarCentralFormularios(req).catch(
            () => null,
          );
          const ctx = derivarIdentidadeAtor(ator);
          return executarComContextoConsumo(ctx, () => fn(req, ...args));
        },
      ]),
    );

  return {
    envioDiario: envolver(
      criarHandlerEnvioDiario({
        autenticar: autenticarComContexto,
        service: new EnvioNotasDiarioService({
          repository: new EnvioDiarioRepository({
            db: getAdminDb({ modulo: 'diario' }),
          }),
        }),
      }),
      { papel: 'professor' },
    ),
    formularios: envolver(
      criarHandlerFormularios({
        autenticar: autenticarComContexto,
        service: formulariosService,
      }),
      { papel: 'professor' },
    ),
    aplicacoes: envolver(
      criarHandlerAplicacoes({
        autenticar: autenticarComContexto,
        service: aplicacoesService,
      }),
      { papel: 'professor' },
    ),
    aluno: envolver(
      criarHandlerAlunoFormularios({
        autenticar: autenticarComContexto,
        service: alunoService,
      }),
      { papel: 'aluno' },
    ),
  };
}
