// Les proves dins del navegador: node tests/run-navegador.js    (cal Playwright i Chrome; vegeu tools/captura.js)
// Depenen del rellotge, i una màquina molt ocupada en pot fer fallar alguna: la que falla es repeteix una vegada.
const { spawnSync } = require('child_process'), path = require('path'); let mal = 0;
for (const f of ['prova-solucio.js', 'prova-quiz.js', 'prova-edicio.js', 'captura.js']) {
  console.log('── ' + f); const va = () => !spawnSync(process.execPath, [path.join(__dirname, '..', 'tools', f)], { stdio: 'inherit' }).status;
  if (va()) continue; console.log('   ha fallat: es torna a provar'); if (!va()) mal++;
}
console.log(mal ? '\n' + mal + ' proves del navegador fallen' : '\nTotes les proves del navegador passen'); process.exit(mal ? 1 : 0);
