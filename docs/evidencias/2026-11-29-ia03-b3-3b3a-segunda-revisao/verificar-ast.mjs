import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ts = require('../../../frontend/node_modules/typescript');

const ROOT = process.cwd();
const BASELINE_DIR = path.join(ROOT, 'docs/evidencias/2026-11-29-ia03-b3-3b3a/baseline');
const OUT_PATH = path.join(ROOT, 'docs/evidencias/2026-11-29-ia03-b3-3b3a-segunda-revisao/verificacao-ast.txt');

const ARQUIVOS_AUTORIZADOS = [
  'tests/unit/components/agentes/AgentesHistoricoRevisao.test.jsx',
  'tests/unit/components/agentes/AgentesHistoricoRobustez.test.jsx',
  'tests/unit/components/agentes/AgentesHistoricoRevisaoIndependente.test.jsx',
  'tests/unit/components/agentes/AgentesHistoricoDesmontagemRetry.test.jsx',
];

const NORMALIZACAO_CHAVES = new Map([
  ['agente_history_v2:firebase%3Aprof-teste:ensino-medio', 'agente_history_ensino-medio'],
  ['agente_history_v2:firebase%3Aprof-teste:fundamental-2', 'agente_history_fundamental-2'],
  ['agente_history_backup_v2:firebase%3Aprof-teste:ensino-medio', 'agente_history_backup_ensino-medio'],
]);

function normalizarLiteraisAutorizados(codigo, nomeArquivo, aplicarNormalizacao) {
  const sf = ts.createSourceFile(nomeArquivo, codigo, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
  if (!aplicarNormalizacao) return sf;

  const transformer = (context) => {
    const visit = (node) => {
      if (ts.isStringLiteral(node) && NORMALIZACAO_CHAVES.has(node.text)) {
        return ts.factory.createStringLiteral(NORMALIZACAO_CHAVES.get(node.text), true);
      }
      return ts.visitEachChild(node, visit, context);
    };
    return (rootNode) => ts.visitNode(rootNode, visit);
  };

  const result = ts.transform(sf, [transformer]);
  const printer = ts.createPrinter({ removeComments: true });
  const normalizedCode = printer.printFile(result.transformed[0]);
  result.dispose();
  return ts.createSourceFile(nomeArquivo, normalizedCode, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
}

function extrairExpectsAST(codigo, nomeArquivo, aplicarNormalizacao) {
  const sf = normalizarLiteraisAutorizados(codigo, nomeArquivo, aplicarNormalizacao);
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
  return { expects, sf };
}

async function main() {
  const linhas = [
    '# Verificação AST das Asserções Preservadas (4 Testes Autorizados — IA-03 B3.3b3a)',
    '',
    'Normalização virtual aplicada SOMENTE aos 3 literais de chave autorizados (`firebase:prof-teste` v2 -> global).',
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

    const baseRes = extrairExpectsAST(baseSrc, relPath, false);
    const curRes = extrairExpectsAST(curSrc, relPath, true);

    assert.equal(
      baseRes.expects.length,
      curRes.expects.length,
      `Quantidade de asserções AST divergiu em ${relPath}: baseline=${baseRes.expects.length}, atual=${curRes.expects.length}`,
    );

    for (let i = 0; i < baseRes.expects.length; i += 1) {
      if (baseRes.expects[i] !== curRes.expects[i]) {
        throw new Error(
          `Asserção AST divergente em ${relPath} (#${i + 1}):\n  baseline: ${baseRes.expects[i]}\n  atual:    ${curRes.expects[i]}`,
        );
      }
    }

    totalAssercoes += baseRes.expects.length;
    linhas.push(`- [OK] ${relPath}: ${baseRes.expects.length}/${curRes.expects.length} asserções AST idênticas (0 inversões)`);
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
