const { test, before, after } = require('node:test');
const assert = require('node:assert');
const zlib = require('node:zlib');
const http = require('node:http');

// Stub Gemini and MongoDB before the app loads. Tests never read .env.
process.env.SCANS_PER_15_MIN = '6';
process.env.ALLOWED_ORIGINS = 'https://good.example';
const gemini = require('../services/geminiService');
let geminiCalls = [];
let geminiError = null;
gemini.analyzeContentWithGemini = async (text, file) => {
  geminiCalls.push({ text, file });
  if (geminiError) throw geminiError;
  return { riskScore: 0, verdict: 'SAFE', summary: 'x', redFlags: [], greenFlags: [], verificationSteps: [] };
};
const Report = require('../models/Report');
Report.prototype.save = async () => {};
const app = require('../app');

let server;
let base;
let nextIp = 1;
before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

// Each call is a different visitor unless an ip is given
const post = (body, headers = {}, ip = `10.0.0.${nextIp++}`) =>
  fetch(`${base}/api/verify`, { method: 'POST', body, headers: { 'X-Forwarded-For': ip, ...headers } });
const upload = (bytes, type) => {
  const form = new FormData();
  form.append('document', new Blob([bytes], { type }), 'offer');
  return post(form);
};

test('scan history is not reachable', async () => {
  assert.strictEqual((await fetch(`${base}/api/verify/history`)).status, 404);
});

test('valid text and files are accepted, using the detected file type', async () => {
  assert.strictEqual((await post(JSON.stringify({ textContent: 'hi' }), { 'Content-Type': 'application/json' })).status, 200);
  geminiCalls = [];
  assert.strictEqual((await upload('%PDF-1.7 example file', 'text/html')).status, 200);
  assert.strictEqual(geminiCalls[0].file.mimeType, 'application/pdf');
});

test('bad input is refused before reaching Gemini', async () => {
  geminiCalls = [];
  const json = { 'Content-Type': 'application/json' };
  assert.strictEqual((await upload('<html>not a pdf</html>', 'application/pdf')).status, 415);
  assert.strictEqual((await upload(Buffer.alloc(11 * 1024 * 1024), 'image/png')).status, 413);
  assert.strictEqual((await post(JSON.stringify({ textContent: { a: 1 } }), json)).status, 400);
  assert.strictEqual((await post(JSON.stringify({ textContent: 'a'.repeat(25001) }), json)).status, 400);
  assert.strictEqual((await post(JSON.stringify({ textContent: '  ' }), json)).status, 400);
  assert.strictEqual(geminiCalls.length, 0);
});

test('one visitor is rate limited without blocking others', async () => {
  const json = { 'Content-Type': 'application/json' };
  const statuses = [];
  for (let i = 0; i < 7; i++) statuses.push((await post('{"textContent":"hi"}', json, '10.9.9.9')).status);
  assert.deepStrictEqual(statuses, [200, 200, 200, 200, 200, 200, 429]);
  assert.strictEqual((await post('{"textContent":"hi"}', json)).status, 200);
});

test('errors do not leak internal details', async () => {
  const json = { 'Content-Type': 'application/json' };
  geminiError = new Error('secret internal detail');
  const failed = await post('{"textContent":"hi"}', json);
  geminiError = null;
  assert.strictEqual(failed.status, 502);
  assert.doesNotMatch(await failed.text(), /secret/);
  const malformed = await post('{bad', json);
  assert.strictEqual(malformed.status, 400);
  assert.doesNotMatch(await malformed.text(), /at |node_modules|JSON/);
});

test('only allowed sites get CORS access, and security headers are set', async () => {
  const bad = await fetch(`${base}/api/health`, { headers: { Origin: 'https://evil.example' } });
  const good = await fetch(`${base}/api/health`, { headers: { Origin: 'https://good.example' } });
  assert.strictEqual(bad.headers.get('access-control-allow-origin'), null);
  assert.strictEqual(good.headers.get('access-control-allow-origin'), 'https://good.example');
  assert.strictEqual(good.headers.get('x-content-type-options'), 'nosniff');
});

test('trailing bytes after a compressed body do not crash the server', async () => {
  const body = Buffer.concat([zlib.gzipSync('{"textContent":"hi"}'), Buffer.from('trailing bytes')]);
  await new Promise((resolve, reject) => {
    const req = http.request(`${base}/api/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Encoding': 'gzip', 'Content-Length': body.length },
    }, (res) => { res.resume(); res.on('end', resolve); });
    req.on('error', reject);
    req.end(body);
  });
  await new Promise((resolve) => setTimeout(resolve, 200));
  assert.strictEqual((await fetch(`${base}/api/health`)).status, 200);
});
