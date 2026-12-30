// These tests use a pretend Gemini, so they check OUR code, not how accurate the AI is.
import test from 'node:test';
import assert from 'node:assert/strict';
import { routerAgent } from '../lib/agents.mjs';
import { handleScan, getConfig } from '../lib/scan.mjs';

const image = 'data:image/jpeg;base64,/9j/4AAQ';
const vision = (over) => ({ objectFound: true, name: 'Plastic bottle', category: 'waste', secondCategory: 'unclear', confidence: 'high', evidence: 'Clear bottle', visibleText: '', ...over });
const answer = (over) => ({ summary: 'A bottle.', facts: ['a', 'b'], actions: [{ title: 'Recycle', detail: 'Blue bin.' }], warning: '', ...over });
const reply = (data, finishReason = 'STOP') => Response.json({ candidates: [{ finishReason, content: { parts: [{ text: typeof data === 'string' ? data : JSON.stringify(data) }] } }] });

/** Config whose fetch gives the listed replies one by one and remembers the calls. */
function pretend(...replies) {
  const calls = [];
  return {
    calls, apiKey: 'test-key', models: ['main', 'backup'], restUntil: new Map(), now: () => new Date('2026-01-22T06:00:00Z'),
    fetch: async (url, options) => {
      calls.push({ url, headers: options.headers, body: JSON.parse(options.body) });
      const next = replies.shift();
      if (next instanceof Error) throw next;
      return next;
    },
  };
}

test('router sends each category to its module', () => {
  const pairs = { waste: 'eco', city_issue: 'civic', plant: 'plant', food: 'food', everyday_object: 'learn' };
  for (const [category, module] of Object.entries(pairs)) assert.equal(routerAgent(vision({ category })).module, module);
});

test('router uses second choice, then LearnDex, when unclear', () => {
  assert.equal(routerAgent(vision({ category: 'unclear', secondCategory: 'plant' })).module, 'plant');
  assert.equal(routerAgent(vision({ category: 'unclear' })).module, 'learn');
});

test('router respects the module the user picked', () => {
  const route = routerAgent(vision(), 'learn');
  assert.equal(route.module, 'learn');
  assert.match(route.reason, /would have picked EcoDex/);
});

test('full scan: vision, then module agent', async () => {
  const config = pretend(reply(vision()), reply(answer({ material: 'Likely PET', recyclable: 'Yes', bin: 'Blue' })));
  const { status, json } = await handleScan({ image }, config);
  assert.equal(status, 200);
  assert.equal(json.module, 'eco');
  assert.deepEqual(json.details[0], { label: 'Material', value: 'Likely PET' });
  assert.equal(config.calls.length, 2);
  assert.match(config.calls[1].body.contents[0].parts[1].text, /You are EcoDex/);
  assert.equal(config.calls[0].headers['x-goog-api-key'], 'test-key');
  assert.ok(!config.calls[0].url.includes('test-key'));
});

test('food scan gets its days from our code', async () => {
  const { json } = await handleScan({ image }, pretend(reply(vision({ category: 'food' })), reply(answer({ expiryDate: '2026-01-28', printedDate: 'EXP 28 JAN 2026' }))));
  assert.equal(json.expiry.daysLeft, 6);
});

test('backup model is tried when the main one is busy', async () => {
  const config = pretend(Response.json({ error: { message: 'busy' } }, { status: 503 }), reply(vision()), reply(answer()));
  assert.equal((await handleScan({ image }, config)).status, 200);
  assert.match(config.calls[1].url, /backup/);
});

test('after a busy main model, the module agent starts with the backup', async () => {
  const config = pretend(Response.json({}, { status: 503 }), reply(vision()), reply(answer()));
  await handleScan({ image }, config);
  assert.equal(config.calls.length, 3);
  assert.match(config.calls[2].url, /backup/);
});

test('backup gets a second try when it is busy too', async () => {
  const busy = () => Response.json({}, { status: 503 });
  const config = pretend(busy(), busy(), reply(vision()), reply(answer()));
  assert.equal((await handleScan({ image }, config)).status, 200);
});

test('passed date always gives our own warning', async () => {
  const { json } = await handleScan({ image }, pretend(reply(vision({ category: 'food' })), reply(answer({ expiryDate: '2026-01-01' }))));
  assert.equal(json.expiry.state, 'expired');
  assert.match(json.warning, /date has passed/);
});

const failures = [
  ['unclear photo', [reply(vision({ objectFound: false }))], 'NO_OBJECT'],
  ['wrong key', [Response.json({ error: { message: 'API key not valid' } }, { status: 400 })], 'BAD_KEY'],
  ['limit reached on both models', [1, 2, 3].map(() => Response.json({}, { status: 429 })), 'RATE_LIMIT'],
  ['broken JSON on both models', [reply('{"na'), reply('{"na'), reply('{"na')], 'BAD_REPLY'],
  ['blocked photo', [Response.json({ promptFeedback: { blockReason: 'SAFETY' } })], 'BLOCKED'],
  ['no internet', [new TypeError('fetch failed')], 'NETWORK'],
];
for (const [name, replies, code] of failures) {
  test(`shows an error, never a fake result: ${name}`, async () => {
    const { status, json } = await handleScan({ image }, pretend(...replies));
    assert.ok(status >= 400);
    assert.equal(json.code, code);
    assert.equal(json.name, undefined);
  });
}

test('missing key and bad input are refused without calling the AI', async () => {
  const config = pretend();
  assert.equal((await handleScan({ image }, { ...config, apiKey: '' })).json.code, 'NO_KEY');
  assert.equal((await handleScan({ image: 'hello' }, config)).json.code, 'BAD_IMAGE');
  assert.equal((await handleScan(null, config)).json.code, 'BAD_IMAGE');
  assert.equal((await handleScan({ image, module: 'toString' }, config)).json.code, 'BAD_MODULE');
  assert.equal(config.calls.length, 0);
});

test('spaces around a pasted key are removed', () => {
  assert.equal(getConfig({ GEMINI_API_KEY: ' abc \r' }).apiKey, 'abc');
});
