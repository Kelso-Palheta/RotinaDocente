const path = require('node:path');
const base = require('../../../frontend/vitest.config.js');
const dom = base.test.projects[0];
module.exports = { ...dom, test: { ...dom.test, include: [path.join(__dirname, '*.test.jsx')] } };
