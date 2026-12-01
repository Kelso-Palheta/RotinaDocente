import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ts = require('../../../frontend/node_modules/typescript');

const ROOT = process.cwd();
const BASELINE_DIR = path.join(ROOT, 'docs/evidencias/2026-11-29-ia03-b3-3b3b/baseline');
const OUT_PATH = path.join(ROOT, 'docs/evidencias/2026-11-29-ia03-b3-3b3b-terceira-revisao/verificacao-ast.txt');

const ARQUIVOS_AUTORIZADOS = [
  'tests/unit/components/agentes/AgentesHistoricoRevisao.test.jsx',
  'tests/unit/components/agentes/AgentesHistoricoRobustez.test.jsx',
  'tests/unit/components/agentes/AgentesHistoricoRevisaoIndependente.test.jsx',
  'tests/unit/components/agentes/AgentesHistoricoDesmontagemRetry.test.jsx',
  'tests/unit/components/agentes/IsolamentoHistoricoB33b3.test.jsx',
  'tests/integration/agentes_api_revisao.test.js',
  'tests/integration/agentes_api_validacao.test.js',
  'tests/integration/ia_rotas_autenticacao.test.js',
];

function extrairExpectsAST(codigo, nomeArquivo) {
  const kind = nomeArquivo.endsWith('.jsx') ? ts.ScriptKind.JSX : ts.ScriptKind.JS;
  const sf = ts.createSourceFile(nomeArquivo, codigo, ts.ScriptTarget.Latest, true, kind);
  const printer = ts.createPrinter({ removeComments: true });
  const expects = [];

  function visitar(node) {
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === 'expect'
    ) {
      let raiz = node;
      while (raiz.parent && ts.isPropertyAccessExpression(raiz.parent)) {
        if (ts.isCallExpression(raiz.parent.parent)) {
          raiz = raiz.parent.parent;
        } else {
          raiz = raiz.parent;
        }
      }
      const impresso = printer
        .printNode(ts.EmitHint.Unspecified, raiz, sf)
        .replace(/\s+/g, ' ')
        .trim();
      expects.push(impresso);
    }
    ts.forEachChild(node, visitar);
  }

  visitar(sf);
  return expects;
}

async function main() {
  const linhas = [
    '# Verificação AST das Asserções Preservadas (8 Testes Autorizados — IA-03 B3.3b3b)',
    '',
    'Zero normalização aplicada às asserções expect(...): todas devem ser idênticas ao baseline.',
    '',
  ];
  let totalAssercoes = 0;

  for (const relPath of ARQUIVOS_AUTORIZADOS) {
    const baseFile = path.join(BASELINE_DIR, path.basename(relPath));
    const curFile = path.join(ROOT, relPath);
    const [baseSrc, curSrc] = await Promise.all([
      fs.readFile(baseFile, 'utf8'),
      fs.readFile(curFile, 'utf8'),
    ]);

    const expBase = extrairExpectsAST(baseSrc, relPath);
    const expCur = extrairExpectsAST(curSrc, relPath);

    assert.equal(
      expBase.length,
      expCur.length,
      `Quantidade de asserções AST divergiu em ${relPath}: baseline=${expBase.length}, atual=${expCur.length}`,
    );

    for (let i = 0; i < expBase.length; i += 1) {
      if (expBase[i] !== expCur[i]) {
        throw new Error(
          `Asserção AST divergente em ${relPath} (#${i + 1}):\n  baseline: ${expBase[i]}\n  atual:    ${expCur[i]}`,
        );
      }
    }

    totalAssercoes += expBase.length;
    linhas.push(`- [OK] ${relPath}: ${expBase.length}/${expCur.length} asserções AST idênticas (0 inversões)`);
  }

  linhas.push('', `Total: ${totalAssercoes}/${totalAssercoes} cadeias expect(...) preservadas (0 inversões).`);
  const saida = linhas.join('\n') + '\n';
  await fs.writeFile(OUT_PATH, saida, 'utf8');
  console.log(saida);
}

main().catch((err) => {
  console.error('FALHA VERIFICAÇÃO AST:', err?.message || err);
  process.exitCode = 1;
});
