import {it,expect,vi} from 'vitest';
import JSZip from '../../../frontend/node_modules/jszip';
import {GeminiGratisGateway} from '@/infraestrutura/apresentacoes/GeminiGratisGateway';
import {MODELO_TEXTO_GRATUITO,MODELO_VOZ_GRATUITO,criarApresentacao} from '@/dominio/apresentacoes/modelo';
import {gerarDocx} from '@/components/apresentacoes/exportadores';
it('voz usa só TTS homologado; devolve PCM, sem retry e sem chave no corpo',async()=>{
 const fetch=vi.fn().mockResolvedValue(new Response(JSON.stringify({candidates:[{finishReason:'STOP',content:{parts:[{inlineData:{mimeType:'audio/L16;codec=pcm;rate=24000',data:'AQIDBA=='}}]}}]}))),gateway=new GeminiGratisGateway({fetch});
 const pcm=await gateway.narrar('Uma ideia começa com uma pergunta.',{provider:'gemini',apiKey:'chave',model:MODELO_TEXTO_GRATUITO});
 expect([...pcm]).toEqual([1,2,3,4]);expect(fetch).toHaveBeenCalledTimes(1);expect(fetch.mock.calls[0][0]).toContain(MODELO_VOZ_GRATUITO);expect(fetch.mock.calls[0][1].body).not.toContain('chave');
 await expect(gateway.narrar('x'.repeat(451),{provider:'gemini',apiKey:'chave'})).rejects.toMatchObject({status:422});expect(fetch).toHaveBeenCalledTimes(1);
});
it('Word mantém imagem raster anexada sem notas privadas',async()=>{
 const p=criarApresentacao();p.slides[0].midia={imagem:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==',alt:'Imagem de teste'};p.slides[0].notas='PRIVADO';
 const zip=await JSZip.loadAsync(await gerarDocx(p));expect(Object.keys(zip.files).some(n=>/^word\/media\/.+\.png$/.test(n))).toBe(true);expect(await zip.file('word/document.xml').async('text')).not.toContain('PRIVADO');
});
