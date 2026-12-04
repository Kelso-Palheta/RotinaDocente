/** Homologação isolada: componente real, API e alunos inteiramente sintéticos. */
import { createRequire } from 'node:module';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
const root = process.cwd();
const frontend = path.join(root, 'frontend');
const require = createRequire(path.join(frontend, 'package.json'));
const { createServer } = await import(require.resolve('vite'));
const fixture = await mkdtemp(path.join(tmpdir(), 'rotina-envio-visual-'));
await writeFile(path.join(fixture, 'index.html'), '<html lang="pt-BR"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/main.jsx"></script></html>');
await writeFile(path.join(fixture, 'link.jsx'), 'import React from "react"; export default function Link(props) { return <a {...props}/>; }');
await writeFile(path.join(fixture, 'main.jsx'), `
import React from 'react';
import { createRoot } from 'react-dom/client';
import { EnvioNotasDiario } from '/@fs/${frontend}/src/components/formularios/EnvioNotasDiario.jsx';
import '/@fs/${frontend}/src/app/globals.css';
const alunos = Array.from({length:30}, (_,i) => ({alunoId:'a'+i,nome:'Estudante sintético '+(i+1),situacao:i===1?'nao_enviado':'disponivel'}));
const contexto = { contexto:{turmaId:'t',turmaNome:'103 · Homologação sintética',anoLetivo:2026},alunos,bimestres:[{bimestre:'1',config:{simuladoMaxLanca:10,simuladoMaxFinal:4},atividades:[{id:'at',nome:'Autoavaliação',max:2}]}]};
window.homologacao = { requests: [] };
window.fetch = async (url, options) => {
  const body = options?.body ? JSON.parse(options.body) : null;
  window.homologacao.requests.push({url,body});
  if(url.endsWith('/destinos')) return Response.json(contexto);
  if(url.includes('/envios')) return Response.json({envios:[],proximoCursor:null});
  const plano = { planoId:'plano-sintetico',hash:'hash-sintetico',expiraEmMs:Date.now()+1800000,turmaNome:contexto.contexto.turmaNome,anoLetivo:2026,bimestre:'1',destino:{nome:'Autoavaliação',max:2},alteracoes:1,substituicoes:0,alertaTeto:false,linhas:[{alunoId:'a0',nome:alunos[0].nome,situacao:'apto',notaOrigem:7.2,valorMaximoOrigem:10,aproveitamento:.72,notaAtual:null,notaNova:1.44,totalAntes:null,totalDepois:1.44,acao:'lancar'}] };
  return Response.json(url.endsWith('/confirmar')?{recibo:{id:'recibo-sintetico',tipo:'envio',...plano}}:plano);
};
const obterHeaders = async () => ({Authorization:'Bearer SINTETICO_SEM_VALIDACAO_REAL'});
createRoot(document.getElementById('root')).render(<EnvioNotasDiario contaUid="sintetico" aplicacao={{id:'sintetica',revisao:1,calculoNota:{revisao:1}}} recebidos={29} obterHeaders={obterHeaders}/>);
`);
const server = await createServer({
  configFile: false, root: fixture,
  resolve: { alias: { '@': path.join(frontend, 'src'), 'next/link': path.join(fixture, 'link.jsx'), 'react-dom': path.join(frontend, 'node_modules/react-dom'), react: path.join(frontend, 'node_modules/react') } },
  css: { postcss: { plugins: [require('@tailwindcss/postcss')({ base: frontend })] } },
  server: { host: '127.0.0.1', port: 5187, strictPort: true, fs: { allow: [root, fixture] } },
});
await server.listen();
console.log('Fixture sintética http://127.0.0.1:5187');
