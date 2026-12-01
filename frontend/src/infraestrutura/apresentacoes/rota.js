import {getAdminDb} from '@/lib/firebase-admin';
import {autenticarAulaGamificada} from '@/infraestrutura/aula-gamificada/acessoServidor';
import {FirestoreStore} from '@/infraestrutura/aula-gamificada/FirestoreStore';
import {ApresentacoesService} from '@/aplicacao/apresentacoes/ApresentacoesService';
import {GeminiGratisGateway} from './GeminiGratisGateway';
import {criarHandlerApresentacoes} from './http';
export const rotaApresentacoes=tipo=>criarHandlerApresentacoes({tipo,autenticar:autenticarAulaGamificada,service:{[tipo]:(...args)=>new ApresentacoesService({ia:new GeminiGratisGateway(),store:{get:path=>new FirestoreStore(getAdminDb({ modulo: 'apresentacoes' })).get(path)}})[tipo](...args)}});
