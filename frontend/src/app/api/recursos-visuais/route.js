import {getStorage} from 'firebase-admin/storage';
import {getAdminApp,getAdminDb} from '@/lib/firebase-admin';
import {autenticarAulaGamificada} from '@/infraestrutura/aula-gamificada/acessoServidor';
import {FirestoreStore} from '@/infraestrutura/aula-gamificada/FirestoreStore';
import {ArquivosVisuais} from '@/infraestrutura/recursos-visuais/ArquivosVisuais';
import {RecursosVisuaisService} from '@/aplicacao/recursos-visuais/RecursosVisuaisService';
import {criarHandlerRecursosVisuais} from '@/infraestrutura/recursos-visuais/http';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
async function atender(request){
  // Construção preguiçosa: autenticação precede qualquer acesso ao banco/Storage.
  const obter=()=>new RecursosVisuaisService({store:new FirestoreStore(getAdminDb({ modulo: 'recursos-visuais' })),arquivos:new ArquivosVisuais(getStorage(getAdminApp()).bucket(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET))});
  const service=Object.fromEntries(['listar','obter','salvar','excluir'].map(m=>[m,(...args)=>obter()[m](...args)]));
  return criarHandlerRecursosVisuais({autenticar:autenticarAulaGamificada,service,desativado:process.env.ESTUDIO_PEDAGOGICO_DESATIVADO==='1'})(request);
}
export const GET=atender;
export const POST=atender;
