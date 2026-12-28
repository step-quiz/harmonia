'use strict';
// Node-only experiment. Compile only the pinned project sources in process, never inputs.
// Instrument the chord evidence before repetition pooling, leaving centre evidence untouched.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { compileFunction } = require('node:vm');
const { createRequire } = require('node:module');
const { empremta } = require('../entrenament/dades.js');
const G = require('./local.js');
const D = require('../../js/motor/descodifica.js');
const pins = {
  descodifica: 'fd56bb9a676cd633cd7d24ccb387804b73b9f54d2bdb11a10e62007758465464',
  analisi: 'a887b52f2a9cb561ab4eb1c093a5783a5b1facf0e9705730dee7ed75332378bc'
};
function copia(nom, hook, motor, tables) {
  const filename = path.resolve(__dirname, '../../js/motor/' + nom + '.js');
  const raw = fs.readFileSync(filename, 'utf8').replace(/\r\n/g, '\n');
  assert.equal(empremta(raw), pins[nom], 'Motor diferent del control 2026-12-27.8');
  const local = createRequire(filename);
  const old = 'L = barreja(provaAcords(X, T, taules.xarxa, false), g, function () { return provaAcords(X, T, taules.xarxa, true); })';
  if (nom === 'descodifica') assert.equal(raw.split(old).length, 2);
  // Feed the already computed treble-only evidence back into the original global rule.
  const text = nom === 'analisi' ? raw : raw
    .replace('function fiabilitatGreus(X, T, taules)', 'function fiabilitatGreus(X, T, taules, B0)')
    .replace('var B = provaAcords(X, T, taules.xarxa, true)', 'var B = B0 || provaAcords(X, T, taules.xarxa, true)')
    .replace('var g = p.greus === undefined ? fiabilitatGreus(X, T, taules)',
      'var A0 = provaAcords(X, T, taules.xarxa, true), g = p.greus === undefined ? fiabilitatGreus(X, T, taules, A0)')
    .replace('var API = { encaix:', 'var API = { plega, preparaTaules, viterbi, encaix:')
    .replace(old, 'L = emissions(X, T, taules, g, p, A0)');
  const m = { exports: {} };
  compileFunction(text, ['module', 'require', 'emissions'], { filename })(
    m, name => {
      if (name === './descodifica.js') return motor;
      if (name === './taules.js' && tables) return tables;
      return local(name);
    }, hook);
  return m.exports;
}
function laboratori(model, trace) {
  const emissions = (X, T, taules, g, p, A0) => {
    const A1 = D.provaAcords(X, T, taules.xarxa, false);
    const Gt = p.pesLocal ?? (model ? G.pesos(G.trets(X, A0, A1, g), model) : Array(T).fill(g));
    const L = G.barreja(A0, A1, Gt);
    if (trace) trace({ X, A0, A1, g, Gt, L });
    return L;
  };
  const decoder = copia('descodifica', emissions);
  return { D: decoder, A: copia('analisi', null, decoder) };
}
function ambXarxa(tables) {
  return { D, A: copia('analisi', null, D, tables), tables };
}
module.exports = { laboratori, ambXarxa, pins };
