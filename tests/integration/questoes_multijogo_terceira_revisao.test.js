import { it, expect, vi } from 'vitest';
import { AdaptacaoVariantesService } from '@/aplicacao/aula-gamificada/AdaptacaoVariantesService';
import { normalizarQuestao } from '@/dominio/aula-gamificada/questoes';
import { gerarVariantesDeterministicas } from '@/dominio/aula-gamificada/variantes';
function ambiente() {
  const q=normalizarQuestao({id:'q1',tipo:'multipla_escolha',disciplina:'Biologia',anoEscolar:'1º ano EM',conteudo:'Ecologia',dificuldade:'facil',enunciado:'Quem realiza fotossíntese?',alternativas:[{id:'A',texto:'Produtores'},{id:'B',texto:'Consumidores'},{id:'C',texto:'Predadores'},{id:'D',texto:'Decompositores'}],respostaCorreta:'A'}, {professorId:'prof-1',gerarId:()=>'q1'});
  Object.assign(q,gerarVariantesDeterministicas(q));
  const path='aulaGamificadaDocentes/prof-1/questoes/q1'; const docs=new Map([[path,q]]);
  const get=async p=>docs.has(p)?structuredClone(docs.get(p)):null;
  let fila=Promise.resolve();
  const novoStore=()=>({get,list:async()=>[],transaction:fn=>{
    const exec=fila.then(async()=>{const staged=[];const res=await fn({get,set:(p,v)=>staged.push([p,structuredClone(v)])});for(const [p,v] of staged) docs.set(p,v);return res;});
    fila=exec.then(()=>{},()=>{});return exec;
  }});
  return {path,docs,novoStore};
}
const ator={tipo:'professor',uid:'prof-1'};
const pedido={questaoId:'q1',formatos:['pares'],requestId:'mesma-op',configIA:{apiKey:'sintetica'}};
const dados=texto=>({pares:{enunciado:texto,pares:[{esquerda:'Planta',direita:'Produtora'},{esquerda:'Animal',direita:'Consumidor'}]}});
it('geração antiga não sobrescreve tentativa que retomou reserva expirada', async()=>{
  const a=ambiente();let clock=1000;const resolvers=[];
  const ia={gerarVariantesAgrupadas:vi.fn(()=>new Promise(resolve=>resolvers.push(resolve)))};
  const antiga=new AdaptacaoVariantesService({store:a.novoStore(),ia,agora:()=>clock}).prepararVariantes(ator,pedido);
  await vi.waitFor(()=>expect(resolvers).toHaveLength(1));
  clock+=120001;
  const nova=new AdaptacaoVariantesService({store:a.novoStore(),ia,agora:()=>clock}).prepararVariantes(ator,pedido);
  await vi.waitFor(()=>expect(resolvers).toHaveLength(2));
  resolvers[1](dados('Conteúdo da tentativa nova autorizada.'));await nova;
  resolvers[0](dados('Conteúdo atrasado da tentativa antiga.'));await antiga;
  expect(a.docs.get(a.path).variantes.pares.dados.enunciado).toBe('Conteúdo da tentativa nova autorizada.');
});
it('mesmo requestId não confirma replay de nova revisão ainda sem variantes', async()=>{
  const a=ambiente();const ia={gerarVariantesAgrupadas:vi.fn(async()=>dados('Associe organismos às funções ecológicas.'))};
  const svc=new AdaptacaoVariantesService({store:a.novoStore(),ia});
  await svc.prepararVariantes(ator,pedido);
  const nova={...a.docs.get(a.path),revision:2,enunciado:'Como os produtores obtêm energia para sintetizar compostos orgânicos?'};
  Object.assign(nova,gerarVariantesDeterministicas(nova));a.docs.set(a.path,nova);
  await expect(svc.prepararVariantes(ator,pedido)).rejects.toMatchObject({status:409});
});
