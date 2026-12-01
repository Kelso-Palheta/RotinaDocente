'use client';
import React,{useEffect,useRef,useState} from 'react';
/** Geometria local, sem código IA, modelos remotos ou rotação imposta. */
export default function Solido3D({solido}){
 const host=useRef(null);const [erro,setErro]=useState(false);
 useEffect(()=>{let cancelado=false,dispose=()=>{};
  Promise.all([import('three'),import('three/addons/controls/OrbitControls.js')]).then(([T,{OrbitControls}])=>{
   if(cancelado||!host.current)return;
   let renderer,geometry,material,controls,observer;
   try{
    const el=host.current,scene=new T.Scene();scene.background=new T.Color('#EEE7FF');
    const camera=new T.PerspectiveCamera(38,1,0.1,100);camera.position.set(3,2.5,4);
    renderer=new T.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));el.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-label',`Modelo ${solido.forma}: arraste para girar, use pinça para aproximar`);renderer.domElement.setAttribute('role','img');
    geometry=solido.forma==='esfera'?new T.SphereGeometry(1,32,20):solido.forma==='cilindro'?new T.CylinderGeometry(.8,.8,1.8,32):new T.BoxGeometry(1.6,1.6,1.6);
    material=new T.MeshStandardMaterial({color:solido.cor,roughness:.3,metalness:.1});scene.add(new T.Mesh(geometry,material));scene.add(new T.HemisphereLight(0xffffff,0x25104a,3));const light=new T.DirectionalLight(0xffffff,4);light.position.set(3,5,4);scene.add(light);
    controls=new OrbitControls(camera,renderer.domElement);controls.enablePan=false;controls.minDistance=2.5;controls.maxDistance=8;
    const render=()=>{if(!cancelado)renderer.render(scene,camera);};controls.addEventListener('change',render);
    const resize=()=>{const w=el.clientWidth||400,h=el.clientHeight||300;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();render();};observer=new ResizeObserver(resize);observer.observe(el);resize();
    dispose=()=>{observer.disconnect();controls.dispose();geometry.dispose();material.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();};
   }catch{observer?.disconnect();controls?.dispose();geometry?.dispose();material?.dispose();renderer?.dispose();renderer?.domElement.remove();if(!cancelado)setErro(true);}
  }).catch(()=>{if(!cancelado)setErro(true);});
  return()=>{cancelado=true;dispose();};
 },[solido.forma,solido.cor]);
 return <div className="min-w-0"><div ref={host} className="h-[240px] w-full overflow-hidden rounded-3xl sm:h-[360px]">{erro&&<div role="img" aria-label={`Sólido ${solido.forma}`} className="grid h-full place-items-center bg-[#F3EDFF] text-8xl text-[#6315D9]">{solido.forma==='esfera'?'●':solido.forma==='cilindro'?'▥':'◆'}</div>}</div><p className="mt-2 text-center text-xs font-bold">{erro?'WebGL indisponível. Representação estática.':'Arraste para girar · pinça/rolagem para aproximar'}</p></div>;
}
