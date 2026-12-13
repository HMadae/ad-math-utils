/**
 * Checks that the CommonJS entry point (require) returns the same numbers as
 * the ES module entry point used by admath.test.mjs.
 */
const test = require('node:test');
const assert = require('node:assert/strict');

const cjs = require('../src/core.cjs');

test('require() exposes the whole surface', () => {
  const expected = [
    'breakEvenRoas',
    'breakEvenRoasFromMargin',
    'cpaForTargetRoas',
    'targetCpa',
    'incrementalRoas',
    'ltvCacRatio',
    'paybackMonths',
    'sampleSizeForAdTest',
    'sampleDurationDays',
    'costCapSufficiencyCheck',
    'inverseNormal',
  ];
  for (const name of expected) {
    assert.equal(typeof cjs[name], 'function', `${name} should be a function`);
  }
});

test('require() returns the same results as import', async () => {
  const esm = await import('../src/index.mjs');

  assert.equal(cjs.breakEvenRoas(0.4), esm.breakEvenRoas(0.4));
  assert.equal(cjs.targetCpa(60, 0.4, 0.1), esm.targetCpa(60, 0.4, 0.1));

  const fromCjs = cjs.sampleSizeForAdTest(0.03, 0.2);
  const fromEsm = esm.sampleSizeForAdTest(0.03, 0.2);
  assert.deepEqual(fromCjs, fromEsm);

  const capCjs = cjs.costCapSufficiencyCheck(15, 300);
  const capEsm = esm.costCapSufficiencyCheck(15, 300);
  assert.deepEqual(capCjs, capEsm);
});
