import { it, expect, vi } from 'vitest';
import { normalizarQuestao } from '@/dominio/aula-gamificada/questoes';
import { gerarVariantesDeterministicas } from '@/dominio/aula-gamificada/variantes';
import { AulaGamificadaService } from '@/aplicacao/aula-gamificada/AulaGamificadaService';
import { AdaptacaoVariantesService } from '@/aplicacao/aula-gamificada/AdaptacaoVariantesService';
import { GeminiVariantesGateway } from '@/infraestrutura/aula-gamificada/GeminiVariantesGateway';
const origem = (n = 4) => normalizarQuestao({ id: 'q1', revision: 1, tipo: 'multipla_escolha', dificuldade: 'facil', disciplina: 'Biologia', anoEscolar: '1º ano EM', conteudo: 'Ecologia', enunciado: 'Quem produz matéria orgânica por fotossíntese?', alternativas: Array.from({ length:n }, (_,i) => ({ id: String.fromCharCode(65+i), texto: ['Produtores','Consumidores','Decompositores','Predadores','Parasitas','Detritívoros'][i] })), respostaCorreta: 'A', explicacao: 'Produtores realizam fotossíntese.' }, { professorId: 'prof-1', gerarId: () => 'q1' });
function storeMemoria(q) {
  const docs = new Map([['aulaGamificadaDocentes/prof-1/questoes/q1', q]]);
  const get = async p => docs.has(p) ? structuredClone(docs.get(p)) : null;
  return { get, list: async () => [], transaction: async fn => fn({ get, set: (p,v) => docs.set(p, structuredClone(v)) }) };
}
it('mesma operação em instâncias diferentes dispara somente uma chamada de IA', async () => {
  const q = origem(); q.variantes = gerarVariantesDeterministicas(q).variantes;
  const store = storeMemoria(q);
  const ia = { gerarVariantesAgrupadas: vi.fn(async () => ({ pares: { enunciado: 'Relacione os seres às funções.', pares: [{ esquerda:'Planta', direita:'Produção' },{ esquerda:'Animal',direita:'Consumo' }] } })) };
  const args = { questaoId:'q1', formatos:['pares'], configIA:{ apiKey:'sintetica' }, requestId:'mesma-op' };
  await Promise.all([new AdaptacaoVariantesService({store,ia}).prepararVariantes({tipo:'professor',uid:'prof-1'},args), new AdaptacaoVariantesService({store,ia}).prepararVariantes({tipo:'professor',uid:'prof-1'},args)]);
  expect(ia.gerarVariantesAgrupadas).toHaveBeenCalledTimes(1);
});
it('gateway transmite gabarito e critério canônicos ao preparar variantes', async () => {
  const chamarIA = vi.fn(async () => '{}');
  const q = { ...origem(), criterioOrdenacao:'Complexidade crescente' };
  await new GeminiVariantesGateway({ chamarIA }).gerarVariantesAgrupadas(q,['pares'],{apiKey:'sintetica'});
  const texto = chamarIA.mock.calls[0][0].prompt.split('Questão original: ')[1];
  const enviada = JSON.parse(texto);
  expect(enviada.respostaCorreta).toBe(q.respostaCorreta);
  expect(enviada.criterioOrdenacao).toBe(q.criterioOrdenacao);
});
it('edição de questão legada com seis alternativas preserva as seis', async () => {
  const q = origem(6);
  const svc = new AulaGamificadaService({ store: storeMemoria(q), gerarId: () => 'q1' });
  const res = await svc.salvarQuestao({tipo:'professor',uid:'prof-1'},{requestId:'editar-legado',expectedRevision:1,questao:{...q,enunciado:'Quem produz compostos orgânicos usando energia luminosa?'}});
  expect(res.questao.alternativas).toHaveLength(6);
});
it('aprovação não aceita variante substituída após a prévia sem nova confirmação', async () => {
  const q = origem(); q.variantes = gerarVariantesDeterministicas(q).variantes;
  const store = storeMemoria(q); const resolvers = [];
  const ia = { gerarVariantesAgrupadas: vi.fn(() => new Promise(resolve => resolvers.push(resolve))) };
  const svc = new AdaptacaoVariantesService({ store, ia });
  const ator = {tipo:'professor',uid:'prof-1'};
  const args = {questaoId:'q1',formatos:['pares'],configIA:{apiKey:'sintetica'}};
  const a = svc.prepararVariantes(ator,{...args,requestId:'op-a'});
  const b = svc.prepararVariantes(ator,{...args,requestId:'op-b'});
  await vi.waitFor(() => expect(resolvers).toHaveLength(2));
  const dados = texto => ({pares:{enunciado:texto,pares:[{esquerda:'Planta',direita:'Produtora'},{esquerda:'Animal',direita:'Consumidor'}]}});
  resolvers[0](dados('Relacione cada ser à sua função ecológica.'));
  const previaVista = (await a).questao;
  resolvers[1](dados('Associe cada organismo ao papel no ecossistema.'));
  await b;
  // Mesmo payload real do painel que só envia revisão da origem, sem versão da variante vista.
  await expect(svc.aprovarVariantes(ator,'q1',{requestId:'aprovar-vista',expectedRevision:previaVista.revision,formatos:['pares'],edicoes:{}})).rejects.toMatchObject({status:409});
});
it('SDK Firestore aceita localmente o novo payload canônico sem commit ou rede', async () => {
  const { createRequire } = await import('node:module');
  const requireFrontend = createRequire(new URL('../../frontend/package.json', import.meta.url));
  const { initializeApp, deleteApp } = requireFrontend('firebase-admin/app');
  const { getFirestore } = requireFrontend('firebase-admin/firestore');
  const app = initializeApp({projectId:'demo-multijogo-revisao-r1'},'revisao-payload-r1');
  try {
    const db = getFirestore(app); const q = origem();
    const payload = {...q,...gerarVariantesDeterministicas(q)};
    expect(() => db.batch().set(db.doc('aulaGamificadaDocentes/prof-1/questoes/q1'),payload)).not.toThrow();
  } finally { await deleteApp(app); }
});
