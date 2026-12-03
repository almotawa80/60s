// Screenshots of every student screen (girls' class view) for review. Run: npx playwright test --config shots.config.js
const base = require('./playwright.config.js');
module.exports = Object.assign({}, base, { testMatch: /shots\.js$/, retries: 0, reporter: [['list']],
  use: Object.assign({}, base.use, { deviceScaleFactor: 2 }) });
// trigger v1091
