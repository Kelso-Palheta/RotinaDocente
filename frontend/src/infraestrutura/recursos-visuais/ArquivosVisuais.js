import {randomUUID} from 'node:crypto';
import sharp from 'sharp';
import {erroVisual,identificador,LIMITE_CENA} from '@/dominio/recursos-visuais/cena';
/** Objetos privados, imutáveis e sem download tokens. Acesso somente pela API docente. */
export class ArquivosVisuais {
  constructor(bucket){this.bucket=bucket;}
  validar(caminho,uid){
    const prefixo=`professores/${identificador(uid)}/recursos-visuais/`;
    if(typeof caminho!=='string'||!caminho.startsWith(prefixo)||!new RegExp(`^${prefixo}[a-zA-Z0-9_-]+/[a-zA-Z0-9_-]+\\.json$`).test(caminho))throw erroVisual(403,'Arquivo não autorizado.');
    return this.bucket.file(caminho);
  }
  async salvar(uid,id,cena){
    for(const f of Object.values(cena.files||{})){
      const bytes=Buffer.from(f.dataURL.split(',')[1]||'','base64');
      try {
        const image=sharp(bytes,{limitInputPixels:16_000_000}),meta=await image.metadata();
        if(`image/${meta.format==='jpg'?'jpeg':meta.format}`!==f.mimeType||meta.pages>1)throw Error('Formato');
        await image.stats();
      }catch{throw erroVisual(422,'Imagem inválida ou muito grande. Use PNG, JPG ou WebP estático.');}
    }
    const caminho=`professores/${identificador(uid)}/recursos-visuais/${identificador(id)}/${randomUUID()}.json`;
    await this.validar(caminho,uid).save(Buffer.from(JSON.stringify(cena)),{resumable:false,metadata:{contentType:'application/json',cacheControl:'private, no-store'}});
    return caminho;
  }
  async ler(caminho,uid){
    const file=this.validar(caminho,uid),[metadata]=await file.getMetadata();
    if(Number(metadata.size)>LIMITE_CENA)throw erroVisual(413,'Quadro excede o tamanho permitido.');
    const [bytes]=await file.download();return JSON.parse(bytes.toString('utf8'));
  }
  async excluir(caminho,uid){await this.validar(caminho,uid).delete({ignoreNotFound:true});}
}
