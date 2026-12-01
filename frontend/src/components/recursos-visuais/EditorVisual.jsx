'use client';
import React from 'react';
import dynamic from 'next/dynamic';
const Canvas=dynamic(()=>import('./ExcalidrawCanvas'),{ssr:false,loading:()=> <p className="p-6" role="status">Carregando ferramentas de desenho...</p>});
export default function EditorVisual(props){return <Canvas {...props}/>;}
