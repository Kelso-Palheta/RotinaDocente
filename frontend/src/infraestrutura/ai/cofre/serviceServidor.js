import {CofreIAService} from '@/aplicacao/ai/cofre/CofreIAService';
import {CofreIACrypto} from './CofreIACrypto';
import {FirestoreCofreIAStore} from './FirestoreCofreIAStore';
export function criarCofreIAServiceServidor() {return new CofreIAService({store:new FirestoreCofreIAStore(),crypto:new CofreIACrypto()});}
