import { it, expect, vi } from 'vitest';
import { questaoCompativelComModalidade } from '@/components/aula-gamificada/constantes';
import { normalizarQuestao } from '@/dominio/aula-gamificada/questoes';
import { gerarVariantesDeterministicas, validarPadraoQuatroAlternativas, hashFonteQuestao } from '@/dominio/aula-gamificada/variantes';
import { AulaGamificadaService } from '@/aplicacao/aula-gamificada/AulaGamificadaService';
import { AdaptacaoVariantesService } from '@/aplicacao/aula-gamificada/AdaptacaoVariantesService';
const meta = { id: 'q1', tipo: 'multipla_escolha', dificuldade: 'facil', disciplina: 'Biologia', anoEscolar: '1º ano EM', conteudo: 'Ecologia', enunciado: 'Quem produz matéria orgânica por fotossíntese?', alternativas: [{ id: 'A', texto: 'Produtores' }, { id: 'B', texto: 'Consumidores' }, { id: 'C', texto: 'Decompositores' }, { id: 'D', texto: 'Predadores' }], respostaCorreta: 'A', explicacao: 'Produtores realizam fotossíntese.' };
const base = patch => normalizarQuestao({ ...meta, ...patch }, { gerarId: (() => { let n=0; return () => `id-${++n}`; })(), professorId: 'prof-1' });
function memoria(q) {
  const docs = new Map(q ? [['aulaGamificadaDocentes/prof-1/questoes/q1', q]] : []);
  const get = async p => docs.has(p) ? structuredClone(docs.get(p)) : null;
  return { get, list: async () => [], transaction: async fn => fn({ get, set: (p,v) => docs.set(p,structuredClone(v)) }) };
}
it('padrão quatro aceita questão normalizada pelo schema real', () => {
  expect(() => validarPadraoQuatroAlternativas(base())).not.toThrow();
});
it('hash da fonte muda ao corrigir apenas o gabarito canônico', () => {
  const q = base();
  expect(hashFonteQuestao({ ...q, respostaCorreta: 'B' })).not.toBe(hashFonteQuestao(q));
});
it('pares normalizados reais produzem variante múltipla revisável com quatro alternativas', () => {
  const q = base({ tipo: 'pares', pares: [{ esquerda: 'Egito', direita: 'Nilo' }, { esquerda: 'China', direita: 'Amarelo' }, { esquerda: 'Índia', direita: 'Indo' }, { esquerda: 'Mesopotâmia', direita: 'Tigre' }] });
  expect(gerarVariantesDeterministicas(q).variantes.multipla_escolha.dados).not.toBeNull();
});
it('cadastro novo não aceita somente duas alternativas como padrão quatro', async () => {
  const svc = new AulaGamificadaService({ store: memoria(), gerarId: () => 'nova' });
  await expect(svc.salvarQuestao({ tipo: 'professor', uid: 'prof-1' }, { requestId: 'salvar-1', questao: { ...meta, alternativas: meta.alternativas.slice(0,2) } })).rejects.toMatchObject({ status: 422 });
});
it('variante IA múltipla válida no schema real chega à revisão docente', async () => {
  const origem = base({ tipo: 'pares', pares: [{ esquerda: 'Produtores', direita: 'Fotossíntese' }, { esquerda: 'Consumidores', direita: 'Ingestão' }] });
  const svc = new AdaptacaoVariantesService({ store: memoria(origem), ia: { gerarVariantesAgrupadas: async () => ({ multipla_escolha: meta }) } });
  const res = await svc.prepararVariantes({ tipo: 'professor', uid: 'prof-1' }, { questaoId: 'q1', formatos: ['multipla_escolha'], configIA: { apiKey: 'sintetica' }, requestId: 'adaptar-1' });
  expect(res.questao.variantes.multipla_escolha.status).toBe('aguardando_revisao');
});

it('seletor permite modalidade atendida por variante aprovada', () => {
  const q = base(); q.status = 'revisada';
  q.variantes = { pares: { status: 'pronta', aprovada: true, revisaoFonte: q.revision, hashFonte: hashFonteQuestao(q), dados: { enunciado: 'Associe os seres às funções.', pares: [{ esquerda: 'Planta', direita: 'Produtora' }, { esquerda: 'Animal', direita: 'Consumidor' }] } } };
  expect(questaoCompativelComModalidade(q, 'memoria')).toBe(true);
});
it('duas requisições concorrentes iguais geram somente uma chamada IA', async () => {
  const q = base(); q.variantes = gerarVariantesDeterministicas(q).variantes;
  const ia = { gerarVariantesAgrupadas: vi.fn(async () => ({ pares: { enunciado: 'Associe os seres às funções.', pares: [{ esquerda: 'Planta', direita: 'Produtora' }, { esquerda: 'Animal', direita: 'Consumidor' }], explicacao: 'Funções ecológicas.' } })) };
  const svc = new AdaptacaoVariantesService({ store: memoria(q), ia });
  const args = { questaoId: 'q1', formatos: ['pares'], configIA: { apiKey: 'sintetica' }, requestId: 'mesma-operacao' };
  await Promise.all([svc.prepararVariantes({ tipo: 'professor', uid: 'prof-1' }, args), svc.prepararVariantes({ tipo: 'professor', uid: 'prof-1' }, args)]);
  expect(ia.gerarVariantesAgrupadas).toHaveBeenCalledTimes(1);
});
