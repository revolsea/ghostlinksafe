import test from 'node:test';
import assert from 'node:assert/strict';
import { parseExample, examplePreset } from '../src/examples.ts';

test('recognizes only fixed, data-free example links', () => {
  assert.equal(parseExample('#example=claim'), 'claim');
  assert.equal(parseExample('#example=refund'), 'refund');
  for (const value of ['', '#EXAMPLE=claim', '#example=refund&amount=400', '#example=%63laim', '#demo=demo-00000001']) {
    assert.equal(parseExample(value), null);
  }
});

test('each example uses fixed, independent test credits and a brief deadline', () => {
  assert.deepEqual(examplePreset('claim'), { amount: 25, duration: 30 });
  assert.deepEqual(examplePreset('refund'), { amount: 75, duration: 30 });
  const edited = examplePreset('refund');
  edited.amount = 500;
  assert.equal(examplePreset('refund').amount, 75);
});
