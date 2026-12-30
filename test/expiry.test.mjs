import test from 'node:test';
import assert from 'node:assert/strict';
import { checkExpiry, parseDate, todayInIndia } from '../lib/expiry.mjs';

const food = (over) => ({ expiryDate: '', madeDate: '', shelfLife: 0, shelfLifeUnit: 'none', ...over });

test('counts days left, today and expired', () => {
  assert.deepEqual(checkExpiry(food({ expiryDate: '2026-01-28' }), '2026-01-22'), { state: 'soon', date: '2026-01-28', daysLeft: 6, label: '6 days left', calculated: false });
  assert.equal(checkExpiry(food({ expiryDate: '2026-01-28' }), '2026-01-28').label, 'Last day is today');
  assert.equal(checkExpiry(food({ expiryDate: '2026-01-28' }), '2026-01-29').label, 'Date passed 1 day ago');
  assert.equal(checkExpiry(food({ expiryDate: '2026-03-28' }), '2026-01-28').state, 'ok');
});

test('works out expiry from manufacturing date and shelf life', () => {
  const r = checkExpiry(food({ madeDate: '2025-08-31', shelfLife: 6, shelfLifeUnit: 'months' }), '2026-02-01');
  assert.equal(r.date, '2026-02-28');
  assert.equal(r.calculated, true);
  assert.equal(checkExpiry(food({ madeDate: '2026-01-30', shelfLife: 5, shelfLifeUnit: 'days' }), '2026-02-01').date, '2026-02-04');
});

test('says unknown when there is no real date', () => {
  assert.equal(checkExpiry(food(), '2026-01-01').state, 'unknown');
  assert.equal(checkExpiry(food({ expiryDate: '2026-02-31' }), '2026-01-01').state, 'unknown');
  assert.equal(parseDate('28 JAN 2026'), null);
});

test('uses the Indian date, not UTC', () => {
  assert.equal(todayInIndia(new Date('2026-01-01T20:00:00Z')), '2026-01-02');
});
