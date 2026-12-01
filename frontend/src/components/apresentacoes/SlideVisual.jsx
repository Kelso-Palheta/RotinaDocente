'use client';
import React,{useEffect,useRef} from 'react';
import {motion,useReducedMotion} from 'framer-motion';
import dynamic from 'next/dynamic';
import {TEMAS} from '@/dominio/apresentacoes/modelo';
const Solido3D=dynamic(()=>import('./Solido3D'),{ssr:false,loading:()=> <p>Preparando sólido...</p>});
export default function SlideVisual({slide,tema='vibrante',etapa=5,revelar=false,numero=1,total=1}){
 const video=useRef(null);useEffect(()=>{const elemento=video.current;return()=>elemento?.pause();},[slide.id,slide.midia.video]);
 const t=TEMAS[tema]||TEMAS.vibrante,reduzido=useReducedMotion(),pontos=slide.pontos.slice(0,etapa),capa=slide.layout==='capa';
 return <article className="relative isolate flex min-h-[430px] flex-col overflow-hidden rounded-3xl p-6 shadow-sm sm:min-h-[550px] sm:p-10" style={{background:capa?t.acento:t.fundo,color:capa?'#fff':t.texto}} aria-label={`Slide ${numero}: ${slide.titulo}`}>
 <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-20 -z-10 h-64 w-64 rounded-full opacity-30" style={{background:t.destaque}}/>
 <header className="flex items-center justify-between gap-4 text-xs font-black uppercase tracking-[.18em]"><span className="rounded-full px-3 py-2" style={{background:t.destaque,color:t.texto}}>{slide.layout==='quiz'?'Pense e responda':slide.layout==='solido'?'Explore em 3D':'Conecte as ideias'}</span><span>{numero} / {total}</span></header>
 <motion.h2 key={slide.id+'titulo'} initial={reduzido?false:{opacity:0.15,y:18}} animate={{opacity:1,y:0}} transition={{duration:.35}} className={`mt-8 max-w-5xl font-black leading-[1.1] tracking-tight ${capa?'text-4xl sm:text-6xl':'text-3xl sm:text-5xl'}`}>{slide.titulo}</motion.h2>
 {slide.subtitulo&&<p className="mt-4 max-w-4xl text-lg opacity-85 sm:text-xl">{slide.subtitulo}</p>}
 <div className={`mt-6 grid flex-1 items-center gap-6 ${(slide.midia.imagem||slide.solido)?'md:grid-cols-2':''}`}>
 <div className={`grid gap-3 ${slide.layout==='comparacao'?'sm:grid-cols-2':''}`}>
 {pontos.map((p,i)=><motion.div key={`${slide.id}_${i}`} initial={reduzido?false:{opacity:0.15,x:-15,scale:.98}} animate={{opacity:1,x:0,scale:1}} transition={{duration:.3,delay:reduzido?0:i*.05}} className="flex items-start gap-3 rounded-2xl border p-4 sm:p-5" style={{borderColor:capa?'#ffffff40':t.acento+'30',background:capa?'#ffffff15':t.acento+'08'}}><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-black" style={{background:t.destaque,color:t.texto}}>{i+1}</span><p className="min-w-0 whitespace-pre-wrap break-words text-lg font-semibold sm:text-xl">{p}</p></motion.div>)}
 {slide.grafico&&<div className="space-y-3" role="img" aria-label={`Gráfico: ${slide.grafico.rotulos.map((r,i)=>`${r}: ${slide.grafico.valores[i]} ${slide.grafico.unidade}`).join('; ')}`}>
 {slide.grafico.rotulos.map((r,i)=><div key={i}><p className="mb-1 text-sm font-bold">{r} · {slide.grafico.valores[i]} {slide.grafico.unidade}</p><div className="h-5 overflow-hidden rounded-full bg-[#F3EDFF]"><motion.div initial={reduzido?false:{width:0}} animate={{width:`${Math.max(0,slide.grafico.valores[i]/Math.max(1,...slide.grafico.valores)*100)}%`}} className="h-full rounded-full" style={{background:t.acento}}/></div></div>)}<p className="text-xs">{slide.grafico.fonte}</p></div>}
 {slide.quiz&&<div className="space-y-3"><p className="text-xl font-bold">{slide.quiz.pergunta}</p>{slide.quiz.alternativas.map((a,i)=><div key={i} className="rounded-xl border-2 p-3 font-semibold" style={{borderColor:revelar&&slide.quiz.correta===i?'#16a34a':t.acento+'30',background:revelar&&slide.quiz.correta===i?'#dcfce7':'#ffffff'}}><strong className="mr-3">{'ABCD'[i]}</strong>{a}{revelar&&slide.quiz.correta===i&&' ✓'}</div>)}{revelar&&<p role="status" className="rounded-xl bg-green-50 p-3 text-green-900">Resposta: {'ABCD'[slide.quiz.correta]} · {slide.quiz.explicacao}</p>}</div>}
 </div>
 {slide.midia.imagem&&<figure><img src={slide.midia.imagem} alt={slide.midia.alt||'Imagem da aula'} className="max-h-[380px] w-full rounded-3xl object-contain"/></figure>}
 {slide.solido&&<Solido3D solido={slide.solido}/>}
 </div>
 {slide.midia.video&&<video ref={video} key={slide.midia.video.slice(-60)} controls preload="none" className="mt-4 max-h-72 w-full rounded-2xl" src={slide.midia.video} aria-label="Vídeo anexado pelo professor"/>}
 <footer aria-hidden="true" className="mt-6 flex gap-1">{Array.from({length:total},(_,i)=><span key={i} className="h-1 flex-1 rounded-full" style={{background:i+1===numero?t.destaque:(capa?'#ffffff40':t.acento+'20')}}/>)}</footer>
 </article>;
}
