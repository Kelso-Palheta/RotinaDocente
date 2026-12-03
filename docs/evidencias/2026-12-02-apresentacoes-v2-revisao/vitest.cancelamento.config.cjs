const path = require('node:path');
const base = require('../../../frontend/vitest.config.js');
module.exports = {
  ...base,
  test: {
    globals: true,
    environment: 'jsdom',
    include: [path.join(__dirname, 'reproduzir-cancelamento.test.jsx')],
    setupFiles: [path.resolve(__dirname, '../../../frontend/src/setupTests.js')],
  },
};
