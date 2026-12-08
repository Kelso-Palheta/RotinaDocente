import {it,expect} from 'vitest';
import {randomUUID} from 'node:crypto';
import {descriptorCofre,normalizarCredencialCofre} from '../../frontend/src/dominio/ai/cofre/contrato';
const registro=()=>({schema:1,owner:'firebase:A',version:randomUUID(),provider:'gemini',model:'modelo',maskedKey:'sk-...abcd',updatedAt:'2026-12-08T00:00:00.000Z'});
it('metadata pública só admite máscara, nunca texto livre com aparência de chave',()=>{expect(()=>descriptorCofre({...registro(),maskedKey:'segredo-em-texto-livre'},'firebase:A')).toThrow();});
it('timestamp público tem limite e não permite payload arbitrário',()=>{expect(()=>descriptorCofre({...registro(),updatedAt:'2026-12-08'+' '.repeat(100)},'firebase:A')).toThrow();});
it('credencial de provedor obedece ao transporte de header ASCII',()=>{expect(()=>normalizarCredencialCofre({provider:'gemini',apiKey:'segredo-😀-teste'})).toThrow();});
