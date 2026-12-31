// Laptop presets and picker search.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LAPTOPS, matchingLaptops, resolveLaptop } from '../src/laptops.js';

test('every preset has a maker group and sane sizes', () => {
  for (const [k, v] of Object.entries(LAPTOPS)) {
    if (k !== 'custom') assert.ok(v.group, `${k} group`);
    assert.ok(v.thickness > 8 && v.thickness < 30, `${k} thickness ${v.thickness}`);
    assert.ok(v.width > 250 && v.width < 400 && v.depth > 180 && v.depth < 280, `${k} footprint`);
  }
  assert.equal(new Set(Object.values(LAPTOPS).map((v) => v.name)).size, Object.keys(LAPTOPS).length);
});

test('presets cover M3, M4 and M5 Macs and 10 business laptops', () => {
  const names = Object.values(LAPTOPS).map((v) => v.name);
  for (const chip of ['M3', 'M4', 'M5']) {
    for (const model of ['MacBook Air 13"', 'MacBook Air 15"', 'MacBook Pro 14"']) {
      assert.ok(names.includes(`${model} (${chip})`), `${model} ${chip}`);
    }
    assert.ok(names.includes(`MacBook Pro 14" (${chip} Pro/Max)`) && names.includes(`MacBook Pro 16" (${chip} Pro/Max)`), chip);
  }
  assert.equal(Object.values(LAPTOPS).filter((v) => v.group && v.group !== 'Apple').length, 10);
});

test('old preset keys still resolve, so saved links keep working', () => {
  for (const k of ['x1c13', 'mbp14', 'mbp16']) assert.equal(resolveLaptop(k).key, k);
});

test('search matches every word against name, maker and key', () => {
  const keys = (q, cur = 'x1c13') => matchingLaptops(q, cur).map(([k]) => k);
  assert.deepEqual(keys(''), Object.keys(LAPTOPS));
  assert.deepEqual(keys('air m5'), ['x1c13', 'mba13m5', 'mba15m5', 'custom']);
  assert.deepEqual(keys('DELL'), ['x1c13', 'lat7450', 'lat5450', 'xps9350', 'custom']);
  assert.deepEqual(keys('nothing matches this', 'mbp14'), ['mbp14', 'custom']);
});
