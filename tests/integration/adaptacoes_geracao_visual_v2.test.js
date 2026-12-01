import { comRevisaoAdaptacoes } from '../fixtures/revisaoConteudoIA';
import {expect,it,vi} from 'vitest';
const verificarTokenDocente=async(token,checkRevoked)=>{if(token==='token-docente-teste'&&checkRevoked===true)return {uid:'prof-v2',email:'prof@escola.test'};throw new Error('INVALID_TOKEN');};
vi.mock('@/lib/firebase-admin',()=>({getAdminApp:()=>({})}));
vi.mock('firebase-admin/auth',()=>({getAuth:()=>({verifyIdToken:verificarTokenDocente})}));
vi.mock('../../frontend/node_modules/firebase-admin/lib/esm/auth/index.js',()=>({getAuth:()=>({verifyIdToken:verificarTokenDocente})}));
vi.mock('@/lib/ai-provider-central',()=>({extractUserAIConfigFromHeaders:()=>({provider:'gemini',apiKey:'fake'}),callAI:vi.fn()}));
import {callAI} from '@/lib/ai-provider-central';
import {POST} from '@/app/api/adaptacoes/gerar/route';
const request=()=>new Request('http://localhost/api/adaptacoes/gerar',{method:'POST',headers:{origin:'http://localhost',authorization:'Bearer token-docente-teste'},body:JSON.stringify(comRevisaoAdaptacoes({versaoVisual:2,modo:'criar',tema:'Ciências',quantidadeQuestoes:1,aluno:{necessidades:['tea']}}))});
it('v2 não transforma resposta inválida da IA em atividade bem-sucedida',async()=>{
 callAI.mockResolvedValue('Resposta interrompida sem JSON');const r=await POST(request());expect(r.status).toBe(502);expect((await r.json()).sucesso).not.toBe(true);
});
it('v2 rejeita objetiva sem gabarito ou guia incompleto',async()=>{
 callAI.mockResolvedValue(JSON.stringify({sucesso:true,atividadeAdaptada:{questoes:[{enunciado:'Qual?',tipo:'multipla_escolha',alternativas:['A) Uma','B) Duas']}]}}));expect((await POST(request())).status).toBe(502);
});
