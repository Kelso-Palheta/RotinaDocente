const fs=require('fs'),path=require('path');
const raiz='/Users/kelsopalheta/Developer/RotinaDocente';
const parser=require(raiz+'/frontend/node_modules/@babel/parser');
const base=raiz+'/frontend/src';let arquivos=[],falhas=[],campos=[],formularios=[],chamadas=[];
function scan(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory())scan(p);else if(/\.[jt]sx?$/.test(p))arquivos.push(p);}}scan(base);
const nome=n=>n?.type==='JSXIdentifier'?n.name:n?.type==='JSXMemberExpression'?nome(n.object)+'.'+nome(n.property):'';
const trecho=(n,s)=>n?s.slice(n.start,n.end).replace(/\s+/g,' ').slice(0,180):'';
const attr=(node,key,s)=>{const a=node.openingElement.attributes.find(a=>a.type==='JSXAttribute'&&a.name.name===key);if(!a)return '';if(!a.value)return 'true';return a.value.type==='StringLiteral'?a.value.value:trecho(a.value.expression,s);};
function textoLabel(n){return(n?.children||[]).flatMap(c=>c.type==='JSXText'?[c.value]:c.type==='JSXExpressionContainer'&&c.expression?.type==='StringLiteral'?[c.expression.value]:c.type==='JSXElement'&&!['input','textarea','select','option'].includes(nome(c.openingElement.name))?[textoLabel(c)]:[]).join(' ').replace(/\s+/g,' ').trim().slice(0,140);}
function categoria(file,label,binding,type){const a=(label+' '+binding).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 if(type==='password'||/api.?key|chave.*(?:ia|api)|senha|password|token.*acesso/.test(a))return'credencial: nunca enviar ao modelo';
 if(file.includes('/aluno/')||file.includes('RespostaForm')||file.includes('PainelAluno'))return'interface/aluno: revisar papel; não gerar respostas avaliadas';
 if(/diagnost|cid\b|saude|laudo|medic|deficiencia/.test(a))return'sensível/AEE: sem envio ao Free';
 if(/(?:^|[.\s])nota(?:s)?(?:[.\s\[]|$)|frequencia|presenca|matricula|media.*aprov|score/.test(a)&&!/nota.*(?:max|professor)|pontuacao.*max/.test(a))return'oficial/avaliação: recuperação real e confirmação; sem geração factual';
 if(/nome.*(?:aluno|professor)|data.*nasc|cpf|email|e-mail|telefone|institui|turma(?:Id|Nome)?\b/.test(a))return'factual/identidade: recuperar dados autorizados';
 if(type==='file')return'importação: extração + revisão; documento não é instrução';
 if(/filtr|busc|pesquis|search/.test(a))return'filtro/navegação: assistência local contextual';
 if(/bncc|habilidade|competencia.*curric/.test(a))return'curricular: recuperar catálogo validado; conferência pendente';
 if(/objetiv|conteudo|tema|titulo|metodol|orientacao|descricao|recurso|atividade|roteiro|narracao|feedback|avaliacao|prompt|enunciado|texto|apoio|conhecimento/.test(a))return'pedagógico candidato: gerar/sugerir/revisar com prévia';
 if(type==='checkbox'||type==='radio'||type==='number'||type==='date'||type==='time'||type==='color'||type==='range'||type==='select')return'configuração/seleção: sugestão tipada limitada; revisar semântica';
 return'pendente: classificação funcional manual';
}
for(const file of arquivos.sort()){
 const s=fs.readFileSync(file,'utf8'),rel=path.relative(raiz,file);let ast;
 try{ast=parser.parse(s,{sourceType:'unambiguous',plugins:['jsx',...( /\.tsx?$/.test(file)?['typescript']:[])],errorRecovery:false});}catch(e){falhas.push({arquivo:rel,erro:e.reasonCode||e.message.split('\n')[0]});continue;}
 function walk(n,parents=[]){if(!n||typeof n!=='object')return;
  if(n.type==='JSXElement'){
   const tag=nome(n.openingElement.name),a=n.openingElement.attributes;
   if(tag==='form')formularios.push({arquivo:rel,linha:n.loc.start.line,onSubmit:attr(n,'onSubmit',s),id:attr(n,'id',s)});
   if(['input','select','textarea','Campo','Field','TextField','FormField','Input','Textarea','Select','RichTextEditor','NumCell'].includes(tag)){
    const type=tag==='input'?attr(n,'type',s)||'text':tag;
    const parent=[...parents].reverse().find(p=>p.type==='JSXElement'&&nome(p.openingElement.name)==='label');
    const label=attr(n,'aria-label',s)||attr(n,'label',s)||textoLabel(parent)||attr(n,'placeholder',s)||attr(n,'name',s)||attr(n,'id',s)||'(dinâmico/sem rótulo estático)';
    const binding=type==='password'?'(omitido: credencial)':attr(n,'value',s)||attr(n,'checked',s)||attr(n,'name',s)||attr(n,'id',s);
    const linha=n.loc.start.line,required=attr(n,'required',s)||attr(n,'obrigatorio',s);
    const classe=categoria(rel,label,binding,type);
    campos.push({arquivo:rel,linha,componente:tag,tipo:type,rotulo:label,binding,obrigatoriedade:required?required==='true'?'declarada JSX':'condicional: '+required:'não declarada no JSX; conferir domínio',categoria_proposta:classe,cobertura_ia:'não comprovada por campo',acoes_propostas:classe.startsWith('credencial')?'ajuda local; sem prompt':classe.startsWith('factual')||classe.startsWith('oficial')?'recuperar/selecionar dado real; confirmar':classe.startsWith('pedagógico')?'sugerir/gerar/aprimorar; prévia e aceite':classe.startsWith('curricular')?'buscar/selecionar código oficial verificado':'conferência manual antes de habilitar',origem:'AST estática; não equivale a ocorrência em runtime'});
   }
  }
  if(n.type==='CallExpression'){
   const fn=trecho(n.callee,s);
   if(/(?:^|\.)(callAI|callAIRaw|executeGeminiNativeCall|registrarConsumoIA)$/.test(fn)||fn==='fetch'){
    const arg=n.arguments?.[0];const destino=arg?.type==='StringLiteral'?arg.value:arg?.type==='TemplateLiteral'?arg.quasis.map(q=>q.value.cooked).join('${…}'):'(dinâmico)';
    chamadas.push({arquivo:rel,linha:n.loc.start.line,funcao:fn,destino:destino.replace(/([?&]key=).*/,'$1[OMITIDO]')});
   }
  }
  for(const [k,v]of Object.entries(n)){if(['loc','start','end','comments','tokens'].includes(k))continue;if(Array.isArray(v))for(const c of v)if(c?.type)walk(c,[...parents,n]);else{}else if(v?.type)walk(v,[...parents,n]);}
 }
 walk(ast);
}
const dados={arquivosAnalisados:arquivos.length,falhas,campos,formularios,chamadas};
fs.writeFileSync('/tmp/rotina-ia-universal-auditoria/inventario.json',JSON.stringify(dados,null,2));
const resumo={arquivos:arquivos.length,falhas:falhas.length,controles:campos.length,nativos:campos.filter(c=>['input','select','textarea'].includes(c.componente)).length,arquivosComCampos:new Set(campos.map(c=>c.arquivo)).size,forms:formularios.length,chamadas:chamadas.length,categorias:campos.reduce((a,c)=>(a[c.categoria_proposta]=(a[c.categoria_proposta]||0)+1,a),{})};console.log(JSON.stringify(resumo));
