import { criarAcessoAulaGamificada } from '@/infraestrutura/aula-gamificada/acessoServidor';
import { criarRegistroAcessoServidor } from '@/infraestrutura/alunos/registroServidor';
import { criarHttpRegistro } from '@/infraestrutura/alunos/httpRegistro';

const acesso = criarAcessoAulaGamificada();
export const POST = criarHttpRegistro({ autenticar: request => acesso.autenticar(request), obterRegistro: () => criarRegistroAcessoServidor() });
