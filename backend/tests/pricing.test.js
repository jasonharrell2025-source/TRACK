import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rideCost } from '../src/pricing.js';
test('30 s ride charges the 1-minute minimum', () => assert.equal(rideCost(30).total_cents, 135));
test('10 min 1 s ride rounds up to 11 minutes', () => assert.equal(rideCost(601).total_cents, 100 + 11 * 35));
test('exactly 10 min charges 10 minutes', () => assert.equal(rideCost(600).total_cents, 450));
