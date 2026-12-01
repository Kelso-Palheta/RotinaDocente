const fs=require('fs'),path=require('path'),crypto=require('crypto');
const raiz=path.resolve(__dirname,'../../..');
const parser=require(path.join(raiz,'frontend/node_modules/@babel/parser'));
const sha=v=>crypto.createHash('sha256').update(v).digest('hex');
const arquivos=JSON.parse(fs.readFileSync(path.join(__dirname,'arquivos-autorizados.json'),'utf8'));
const descartadas=new Set(['loc','start','end','extra','comments','leadingComments','trailingComments','innerComments']);
const limpar=(k,v)=>descartadas.has(k)?undefined:v;
function cadeiaExpect(n){if(!n)return false;if(n.type==='Identifier')return n.name==='expect';if(n.type==='MemberExpression'||n.type==='OptionalMemberExpression')return cadeiaExpect(n.object);if(n.type==='CallExpression')return cadeiaExpect(n.callee);return false;}
function analisar(arquivo){
 const original=fs.readFileSync(arquivo,'utf8');
 // Somente as três expectativas de preparador autorizadas são normalizadas virtualmente.
 let texto=original;
 if(arquivo.endsWith('/atividades/MaterialVisual.test.jsx'))texto=texto.replace("expect(prepararArquivoLocalParaRevisao).toHaveBeenCalledWith(file,expect.objectContaining({finalidade:'documento'}));", "expect(extractTextFromDocument).toHaveBeenCalledWith(file,{allowImages:true});");
 if(arquivo.endsWith('/calendario/ImportPlanejamentoSeguro.test.jsx'))texto=texto.replace("expect(mocks.extrair).toHaveBeenCalledWith(arquivo,expect.objectContaining({finalidade:'documento'}));", "expect(mocks.extrair).toHaveBeenCalledWith(arquivo,{allowImages:true});");
 if(arquivo.endsWith('/aula-gamificada/GeradorIA.test.jsx'))texto=texto.replace("expect(mocks.extractTextFromDocument).toHaveBeenCalledWith(arquivo, expect.objectContaining({ finalidade: 'documento' }));", "expect(mocks.extractTextFromDocument).toHaveBeenCalledWith(arquivo, expect.objectContaining({ allowImages: true }));");
 const ast=parser.parse(texto,{sourceType:'unambiguous',plugins:['jsx']});const assertivas=[];
 function visitar(n){if(!n||typeof n!=='object')return;if(n.type==='CallExpression'&&cadeiaExpect(n.callee))assertivas.push(sha(JSON.stringify(n,limpar)));
  for(const [k,v]of Object.entries(n)){if(descartadas.has(k))continue;if(Array.isArray(v))v.forEach(visitar);else if(v&&typeof v==='object')visitar(v);}}
 visitar(ast);return {sha256:sha(original),assertivas};
}
const destino=path.join(__dirname,'baseline-assertivas.json');
if(process.argv.includes('--registrar')){if(fs.existsSync(destino))throw Error('Baseline já existe; não sobrescrever.');const baseline=Object.fromEntries(arquivos.map(f=>[f,analisar(f)]));fs.writeFileSync(destino,JSON.stringify(baseline,null,2)+'\n');console.log('Baseline criado para '+arquivos.length+' arquivos.');}
else {
 const baseline=JSON.parse(fs.readFileSync(destino,'utf8'));let falhas=0,alterados=0;
 for(const f of arquivos){const atual=analisar(f),antes=baseline[f];if(atual.sha256!==antes.sha256)alterados++;if(JSON.stringify(atual.assertivas)!==JSON.stringify(antes.assertivas)){falhas++;console.error('ASSERTIVAS ALTERADAS: '+path.relative(raiz,f));}}
 console.log(JSON.stringify({arquivos:arquivos.length,arquivosAlterados:alterados,arquivosComAssertivasAlteradas:falhas}));
 if(falhas)process.exitCode=1;
}
