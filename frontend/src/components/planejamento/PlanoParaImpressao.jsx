import React from 'react';
import {CAMPOS_PERIODO} from '@/dominio/aula-gamificada/planos';
import {CAMPOS_CONTEXTO,abrangenciaDoPlano,rotuloAbrangencia,rotuloDuracao} from './modelos';

export function PlanoParaImpressao({plano}) {
 if(!plano)return null;
 const abrangencia=abrangenciaDoPlano(plano),duracao=rotuloDuracao(plano.escala||'aula',abrangencia),legado=!plano.abrangencia;
 const fontePorId=new Map((plano.contexto?.referenciasBibliograficas||[]).map(f=>[f.id,f]));
 return <article className="plano-impressao hidden print:block text-black">
  <h1 className="text-3xl font-black">{plano.titulo}</h1>
  <p>{plano.tipo==='normal'?'Regular':'Gamificado'} · {legado?'Formato anterior':rotuloAbrangencia(abrangencia)} · {duracao}{legado?' (formato anterior)':''}{plano.anoLetivo?` · ${plano.anoLetivo}`:''}</p>
  <p>{plano.origem&&`Reaproveitado de ${plano.origem.titulo} · versão ${plano.origem.revision}`}</p>
  <p>{plano.disciplina} · {plano.anoEscolar}</p>
  {plano.vinculoAnual&&<section><h2 className="mt-4 font-bold">Planejamento anual de base</h2><p>{plano.vinculoAnual.titulo||plano.vinculoAnual.planoId} · versão {plano.vinculoAnual.revision}</p><ul>{plano.vinculoAnual.conteudos.map(c=><li key={`${c.etapaId}:${c.indice}`}>{c.texto}</li>)}</ul></section>}
  <h2 className="mt-6 text-xl font-bold">Conteúdos</h2><p className="whitespace-pre-wrap">{plano.conteudo}</p>
  <h2 className="mt-6 text-xl font-bold">Objetivos</h2><p className="whitespace-pre-wrap">{plano.objetivo}</p>
  {CAMPOS_CONTEXTO.filter(([key])=>plano.contexto?.[key]).map(([key,label])=><section key={key}><h2 className="mt-4 text-lg font-bold">{label}</h2><p className="whitespace-pre-wrap">{plano.contexto[key]}</p></section>)}
  <h2 className="mt-6 text-xl font-bold">{abrangencia==='planejamento'?'Períodos e conteúdos':'Etapas'}</h2>
  {plano.etapas.map(e=><section key={e.id} className="mt-4 break-inside-avoid"><h3 className="font-bold">{e.titulo} · {e.minutos!=null?`${e.minutos} minutos`:e.prazo}</h3><p className="whitespace-pre-wrap">{e.orientacao}</p>{CAMPOS_PERIODO.filter(([key])=>e.curriculo?.[key]).map(([key,label])=><div key={key}><h4 className="mt-3 font-bold">{label}</h4><p className="whitespace-pre-wrap">{e.curriculo[key]}</p></div>)}{e.curriculo?.fontesPorConteudo?.length>0&&<div><h4 className="mt-3 font-bold">Referências por conteúdo</h4><ul>{e.curriculo.fontesPorConteudo.map(item=><li key={item.conteudo}>{item.conteudo}: {item.referencias.map(id=>fontePorId.get(id)?.titulo||id).join('; ')}</li>)}</ul></div>}</section>)}
  {plano.contexto?.referenciasBibliograficas?.length>0&&<section className="mt-6 break-inside-avoid"><h2 className="text-xl font-bold">Referências bibliográficas</h2><ol>{plano.contexto.referenciasBibliograficas.map(f=><li key={f.id}>{f.autor?`${f.autor}. `:''}<strong>{f.titulo}</strong>{f.ano?` (${f.ano})`:''}. {f.publicador}. Disponível em: {f.url}. Acesso em: {f.consultadaEm}.</li>)}</ol></section>}
  <p className="mt-8 text-xs">Versão {plano.revision||1} · RotinaDocente</p>
 </article>;
}
