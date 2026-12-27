// Totes les proves: node tests/run-all.js
const { spawnSync } = require('child_process'), fs = require('fs'), path = require('path'); let mal = 0;
for (const f of fs.readdirSync(__dirname).filter(f => /^test-.*\.js$/.test(f)).sort()) { console.log('── ' + f); if (spawnSync(process.execPath, [path.join(__dirname, f)], { stdio: 'inherit' }).status) mal++; }
console.log(mal ? '\n' + mal + ' fitxers de proves fallen' : '\nTotes les proves passen'); process.exit(mal ? 1 : 0);
