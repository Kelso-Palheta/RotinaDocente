/** MVCC sintético: retries e snapshot consistente, sem acessar Firebase real. */
export class LoteBStore {
 constructor(entries=[]){this.docs=new Map(entries);this.version=0;this.zerar();}
 zerar(){this.custo={leituras:0,escritas:0,listas:0,tentativas:0,bytesLidos:0,bytesEscritos:0};}
 copiar(v){return v==null?null:structuredClone(v);}
 contar(v,n=1){this.custo.leituras+=n;this.custo.bytesLidos+=new TextEncoder().encode(JSON.stringify(v)).length;return this.copiar(v);}
 async get(p){return this.contar(this.docs.get(p)??null);}
 listar(docs,p,f=[]){return [...docs].filter(([k,v])=>k.startsWith(p+'/')&&!k.slice(p.length+1).includes('/')&&f.every(([c,,x])=>v[c]===x)).map(([k,v])=>({...this.copiar(v),id:k.slice(p.length+1)}));}
 async list(p,f=[]){this.custo.listas++;const a=this.listar(this.docs,p,f);return this.contar(a,Math.max(1,a.length));}
 async set(p,d){this.docs.set(p,this.copiar(d));this.version++;}
 reader(snapshot){return{get:async p=>this.contar(snapshot.get(p)??null),list:async(p,f=[])=>{this.custo.listas++;const a=this.listar(snapshot,p,f);return this.contar(a,Math.max(1,a.length));}};}
 async readOnly(fn){return fn(this.reader(new Map(this.docs)));}
 async transaction(fn){for(let i=0;i<20;i++){this.custo.tentativas++;const revision=this.version,snapshot=new Map(this.docs),writes=[],reader=this.reader(snapshot);const tx={...reader,set:(p,d)=>writes.push([p,this.copiar(d)]),create:(p,d)=>{if(snapshot.has(p))throw Error('Existe');writes.push([p,this.copiar(d)]);},delete:p=>writes.push([p,null])};const result=await fn(tx);if(this.version!==revision)continue;for(const[p,d]of writes){this.custo.escritas++;this.custo.bytesEscritos+=JSON.stringify(d).length;if(d===null)this.docs.delete(p);else this.docs.set(p,d);}if(writes.length)this.version++;return result;}throw Error('Contenção excessiva');}
}
