import {falhaApresentacao} from './modelo';
/** Gemini TTS entrega PCM little-endian, mono, 16 bits, 24 kHz. */
export function pcmParaWav(pcm){
 if(!(pcm instanceof Uint8Array)||!pcm.length||pcm.length%2||pcm.length>2_250_000)throw falhaApresentacao(422,'Áudio PCM inválido ou muito longo.');
 const wav=new Uint8Array(44+pcm.length),view=new DataView(wav.buffer);
 const txt=(p,t)=>{for(let i=0;i<t.length;i++)wav[p+i]=t.charCodeAt(i);};
 txt(0,'RIFF');view.setUint32(4,36+pcm.length,true);txt(8,'WAVE');txt(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,24000,true);view.setUint32(28,48000,true);view.setUint16(32,2,true);view.setUint16(34,16,true);txt(36,'data');view.setUint32(40,pcm.length,true);wav.set(pcm,44);return wav;
}
