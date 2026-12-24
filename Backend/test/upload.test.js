const { test, before, after } = require('node:test');
const assert = require('node:assert');

// Runs in its own process, so these limits do not affect the other tests
process.env.SCANS_PER_VISITOR_PER_DAY = '2';
process.env.SCANS_PER_DAY = '3';
const gemini = require('../services/geminiService');
let geminiCalls = 0;
gemini.analyzeContentWithGemini = async () => {
  geminiCalls++;
  await new Promise((resolve) => setTimeout(resolve, 100)); // still running when the upload error arrives
  return { riskScore: 0, verdict: 'SAFE', summary: 'x', redFlags: [], greenFlags: [], verificationSteps: [] };
};
require('../models/Report').prototype.save = async () => {};
const app = require('../app');

let server;
let base;
before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

const post = (body, contentType, ip) =>
  fetch(`${base}/api/verify`, { method: 'POST', body, headers: { 'Content-Type': contentType, 'X-Forwarded-For': ip } });
const scan = (ip, body = '{"textContent":"hi"}') => post(body, 'application/json', ip);

test('a cut-off upload is refused without crashing the server or using Gemini', async () => {
  // A text field, then a file part that stops before the closing boundary
  const cutOff = [
    '--b', 'Content-Disposition: form-data; name="textContent"', '', 'hi',
    '--b', 'Content-Disposition: form-data; name="document"; filename="a.pdf"', 'Content-Type: application/pdf', '', '%PDF-1.7 partial',
  ].join('\r\n');
  const res = await post(cutOff, 'multipart/form-data; boundary=b', '10.0.0.1');
  await new Promise((resolve) => setTimeout(resolve, 300));
  assert.strictEqual((await fetch(`${base}/api/health`)).status, 200);
  assert.strictEqual(res.status, 400);
  assert.strictEqual(geminiCalls, 0);
});

test('invalid requests do not use up the daily limits, and one visitor cannot use them all', async () => {
  for (let i = 0; i < 5; i++) assert.strictEqual((await scan('10.0.0.2', '{}')).status, 400);
  assert.strictEqual((await scan('10.0.0.2')).status, 200);
  assert.strictEqual((await scan('10.0.0.2')).status, 200);
  assert.strictEqual((await scan('10.0.0.2')).status, 429); // visitor limit
  assert.strictEqual((await scan('10.0.0.3')).status, 200); // others can still scan
  assert.strictEqual((await scan('10.0.0.4')).status, 429); // total limit
});
