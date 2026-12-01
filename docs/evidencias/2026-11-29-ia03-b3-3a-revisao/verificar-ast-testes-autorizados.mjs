import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ts = require('../../../frontend/node_modules/typescript');

const ROOT = process.cwd();
const BASELINE_DIR = path.join(ROOT, 'docs/evidencias/2026-11-28-ia03-b3-3a/baseline');
const OUT_PATH = path.join(ROOT, 'docs/evidencias/2026-11-29-ia03-b3-3a-revisao/verificacao-ast.txt');

const ARQUIVOS_AUTORIZADOS = [
  'tests/integration/redacao_extracao_imagem.test.js',
  'tests/integration/redacao_rn73_api.test.js',
  'tests/integration/ia_minimizacao_redacao_b1.test.js',
  'tests/integration/ia_rotas_autenticacao.test.js',
  'tests/integration/ia_ocr_revisado_b2_2.test.js',
];

const INVERSOES_AUTORIZADAS_B22 = new Map([
  ['expect(legadoB3.status).toBe(200)', 'expect(legadoB3.status).toBe(400)'],
  [
    'expect(mocks.extractTextOnly).toHaveBeenCalledTimes(1)',
    'expect(mocks.extractTextOnly).toHaveBeenCalledTimes(0)',
  ],
]);

function extrairExpectsAST(codigo, nomeArquivo) {
  const sf = ts.createSourceFile(nomeArquivo, codigo, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const printer = ts.createPrinter({ removeComments: true });
  const expects = [];

  function visitar(node) {
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === 'expect'
    ) {
      let raiz = node;
      while (
        raiz.parent &&
        ts.isPropertyAccessExpression(raiz.parent)
      ) {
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
    '# Verificação AST das Asserções Preservadas (5 Testes Autorizados — IA-03 B3.3a)',
    '',
  ];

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

    let inversoesAplicadas = 0;
    for (let i = 0; i < expBase.length; i += 1) {
      const b = expBase[i];
      const c = expCur[i];
      if (b === c) continue;

      if (
        relPath === 'tests/integration/ia_ocr_revisado_b2_2.test.js' &&
        INVERSOES_AUTORIZADAS_B22.get(b) === c
      ) {
        inversoesAplicadas += 1;
        continue;
      }

      throw new Error(
        `Asserção AST divergente não autorizada em ${relPath} (#${i + 1}):\n  baseline: ${b}\n  atual:    ${c}`,
      );
    }

    if (relPath === 'tests/integration/ia_ocr_revisado_b2_2.test.js') {
      assert.equal(
        inversoesAplicadas,
        2,
        `Esperadas exatamente 2 inversões autorizadas em ${relPath}, obtidas: ${inversoesAplicadas}`,
      );
    }

    linhas.push(`- [OK] ${relPath}: ${expBase.length}/${expCur.length} asserções AST conferidas (${inversoesAplicadas} inversões autorizadas)`);
  }

  const saida = linhas.join('\n') + '\n';
  await fs.writeFile(OUT_PATH, saida, 'utf8');
  console.log(saida);
}

main().catch((err) => {
  console.error('FALHA VERIFICAÇÃO AST:', err?.message || err);
  process.exitCode = 1;
});
