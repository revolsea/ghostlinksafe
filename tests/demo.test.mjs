import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCredits, createDemoLedger, readReference } from '../src/demo.ts';

test('amounts use whole demo credits and cannot overflow the spending limit', () => {
  assert.equal(parseCredits(' 25 '), 25);
  for (const invalid of ['0', '-1', '1.2', '1e2', '01', '1001', '9999999999999999999', '']) {
    assert.equal(parseCredits(invalid), null, invalid);
  }
});

const setup = () => {
  let now = 1000;
  let id = 0;
  const ledger = createDemoLedger(() => now, () => 'demo-' + String(++id).padStart(8, '0'));
  return { ledger, advance: (ms) => { now += ms; } };
};

test('creating a transfer holds credits and generates distinct references', () => {
  const { ledger } = setup();
  const first = ledger.create(20, 60);
  const second = ledger.create(5, 60);
  assert.notEqual(first.reference, second.reference);
  assert.equal(ledger.balance(), 975);
  assert.throws(() => ledger.create(976, 60), /balance/);
  assert.throws(() => ledger.create(1, 0), /duration/);
  assert.equal(ledger.balance(), 975);
});

test('claiming credits once is allowed before expiry and blocks later refund', () => {
  const { ledger, advance } = setup();
  const transfer = ledger.create(10, 30);
  advance(29999);
  assert.equal(ledger.claim(transfer.reference).state, 'claimed');
  assert.throws(() => ledger.claim(transfer.reference), /already/);
  advance(1);
  assert.throws(() => ledger.refund(transfer.reference), /already/);
  assert.equal(ledger.balance(), 990);
});

test('at the exact expiry, only a single refund is possible', () => {
  const { ledger, advance } = setup();
  const transfer = ledger.create(50, 30);
  assert.throws(() => ledger.refund(transfer.reference), /wait/);
  advance(30000);
  assert.throws(() => ledger.claim(transfer.reference), /expired/);
  assert.equal(ledger.refund(transfer.reference).state, 'refunded');
  assert.throws(() => ledger.refund(transfer.reference), /already/);
  assert.equal(ledger.balance(), 1000);
});

test('rejects unknown references and does not expose mutable ledger records', () => {
  const { ledger } = setup();
  const transfer = ledger.create(10, 30);
  transfer.amount = 900;
  ledger.list()[0].state = 'refunded';
  assert.equal(ledger.claim(transfer.reference).amount, 10);
  assert.throws(() => ledger.claim('demo-nightmare'), /not found/);
});

test('a reference accepts a value or an exact demo link, not arbitrary URL text', () => {
  const ref = 'demo-00000001';
  const page = 'https://example.test/demo/';
  assert.equal(readReference(ref, page), ref);
  assert.equal(readReference(page + '#demo=' + ref, page), ref);
  assert.equal(readReference('https://unrelated.test/demo/#demo=' + ref, page), null);
  assert.equal(readReference(page + '#demo=' + ref + '&foo=1', page), null);
});
