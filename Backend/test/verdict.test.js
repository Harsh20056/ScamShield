const { test } = require('node:test');
const assert = require('node:assert');
const { decideVerdict, isLinkOnly, RED_FLAGS, GREEN_FLAGS } = require('../services/verdict');
const { runRuleChecks } = require('../services/ruleChecks');
const { askGemini, buildReport } = require('../services/geminiService');
const { isQuotedFrom } = require('../utils/text');
const samples = require('./samples');

const answer = (flags, quotes) =>
  Object.fromEntries(Object.keys(flags).map((c) => [c, { present: c in quotes, evidence: quotes[c] ?? null }]));
const analysis = (red = {}, green = {}, companyClaimed = 'Unknown') =>
  ({ redFlags: answer(RED_FLAGS, red), greenFlags: answer(GREEN_FLAGS, green), companyClaimed });

const POSTING = 'Acme is hiring a developer. You will build APIs in Go and mentor juniors. There are two technical interviews and an HR round. Apply at https://careers.acme.com/dev today.';
const GOOD = { DETAILED_JD: 'build APIs in Go', FORMAL_PROCESS: 'two technical interviews' };

test('scams are not SAFE even if Gemini is completely fooled', () => {
  // The worst case: Gemini reports no warning signs and every positive sign
  const missed = samples.filter((s) => s.expect === 'scam').filter(({ text }) => {
    const quote = text.split(' ').slice(0, 6).join(' ');
    const everyGreen = Object.fromEntries(Object.keys(GREEN_FLAGS).map((c) => [c, quote]));
    return decideVerdict(analysis({}, everyGreen, 'Amazon'), text).verdict === 'SAFE';
  });
  assert.deepStrictEqual(missed.map((s) => s.name), []);
});

test('the fixed rules raise no false alarm on genuine messages', () => {
  for (const { name, text } of samples.filter((s) => s.expect === 'genuine')) {
    assert.deepStrictEqual(runRuleChecks(text), {}, name);
  }
});

test('every warning sign on its own rules out SAFE, whatever the positive signs', () => {
  for (const category of Object.keys(RED_FLAGS)) {
    const { verdict } = decideVerdict(analysis({ [category]: 'hiring a developer' }, GOOD, 'Acme'), POSTING);
    assert.ok(['SUSPICIOUS', 'HIGH_RISK_SCAM'].includes(verdict), category);
  }
});

test('a proven strong sign is high risk; an unproven one is only suspicious', () => {
  const text = `${POSTING} Joining costs one thousand coins.`;
  assert.strictEqual(decideVerdict(analysis({ FINANCIAL_DEMAND: 'Joining costs one thousand coins' }), text).verdict, 'HIGH_RISK_SCAM');
  assert.strictEqual(decideVerdict(analysis({ FINANCIAL_DEMAND: 'pay us by bank wire tomorrow' }), text).verdict, 'SUSPICIOUS');
});

test('SAFE needs two positive signs that are really in the text', () => {
  assert.strictEqual(decideVerdict(analysis({}, GOOD, 'Acme'), POSTING).verdict, 'SAFE');
  assert.strictEqual(decideVerdict(analysis({}, { DETAILED_JD: GOOD.DETAILED_JD }), POSTING).verdict, 'NOT_ENOUGH_INFO');
  const invented = { ...GOOD, FORMAL_PROCESS: 'background check by our legal department' };
  assert.strictEqual(decideVerdict(analysis({}, invented), POSTING).verdict, 'NOT_ENOUGH_INFO');
  // "We never charge" is free for a scammer to write, so it does not count
  const text = `${POSTING} We never charge candidates.`;
  const disclaimer = { DETAILED_JD: GOOD.DETAILED_JD, SECURITY_DISCLAIMER: 'We never charge candidates' };
  assert.strictEqual(decideVerdict(analysis({}, disclaimer), text).verdict, 'NOT_ENOUGH_INFO');
});

test('the official website sign must match the company named', () => {
  const quotes = { DETAILED_JD: GOOD.DETAILED_JD, OFFICIAL_PORTAL: 'https://careers.acme.com/dev' };
  assert.strictEqual(decideVerdict(analysis({}, quotes, 'Acme Ltd'), POSTING).verdict, 'SAFE');
  assert.strictEqual(decideVerdict(analysis({}, quotes, 'Globex'), POSTING).verdict, 'NOT_ENOUGH_INFO');
});

test('bare links and very short text are never SAFE', () => {
  const link = 'Job Posting URL: https://careers.microsoft.com/job/1';
  assert.ok(isLinkOnly(link));
  assert.ok(!isLinkOnly(POSTING));
  assert.strictEqual(decideVerdict(analysis({}, GOOD), link).verdict, 'NOT_ENOUGH_INFO');
  assert.strictEqual(decideVerdict(analysis({}, GOOD), 'build APIs in Go, two technical interviews').verdict, 'NOT_ENOUGH_INFO');
  assert.strictEqual(decideVerdict(analysis(), 'https://amazon-jobs-portal.xyz/apply').verdict, 'SUSPICIOUS');
});

test('the address typed in by the user is checked too', () => {
  for (const address of ['hr@acme-hiring.amazon-offers.com', 'acme.hr@gmail.com']) {
    assert.notStrictEqual(decideVerdict(analysis({}, GOOD, 'Acme'), POSTING, address).verdict, 'SAFE');
  }
});

test('score and verdict always agree', () => {
  const cases = [analysis(), analysis({}, GOOD), analysis({ URGENCY: 'x' }), analysis({ URGENCY: 'x', NO_INTERVIEW: 'x', INFORMAL_COMM: 'x' }), analysis({ TASK_SCAM: 'x' })];
  for (const a of cases) {
    const { riskScore, verdict } = decideVerdict(a, POSTING);
    const expected = riskScore === null ? 'NOT_ENOUGH_INFO' : riskScore >= 51 ? 'HIGH_RISK_SCAM' : riskScore >= 21 ? 'SUSPICIOUS' : 'SAFE';
    assert.strictEqual(verdict, expected);
  }
});

test('text read from a file goes through the fixed rules', () => {
  const report = buildReport({ ...analysis({}, GOOD), transcript: `${POSTING} Please pay the registration fee of $40.` }, '', true);
  assert.strictEqual(report.verdict, 'SUSPICIOUS');
  assert.strictEqual(buildReport({ ...analysis({}, GOOD), transcript: '' }, '', true).verdict, 'NOT_ENOUGH_INFO');
  assert.ok(report.verificationSteps.length > 0);
});

test('an incomplete Gemini answer is retried once, then refused', async () => {
  const fake = (...replies) => {
    const calls = { count: 0 };
    calls.models = { generateContent: async () => ({ text: replies[Math.min(calls.count++, replies.length - 1)] }) };
    return calls;
  };
  const recovers = fake('{"redFlags":{}}', JSON.stringify(analysis()));
  assert.ok(await askGemini(recovers, []));
  assert.strictEqual(recovers.count, 2);
  const broken = fake('not json');
  await assert.rejects(askGemini(broken, []));
  assert.strictEqual(broken.count, 2);
});

test('quotes are matched to the text, not taken on trust', () => {
  assert.ok(isQuotedFrom('Two technical interviews, and an HR round!', POSTING));
  assert.ok(!isQuotedFrom('send money to my account', POSTING));
  assert.ok(!isQuotedFrom('', POSTING));
  assert.ok(!isQuotedFrom(null, POSTING));
});

test('hostile input cannot make the rules slow', () => {
  const started = performance.now();
  for (const piece of ['a', 'a.', 'a@', 'a-', 'pay ', 'send otp not ', 'http://', 'new number ', 'top up ', 'if asks ', 'to your account ']) {
    runRuleChecks(piece.repeat(Math.ceil(25000 / piece.length)));
  }
  assert.ok(performance.now() - started < 2000);
});
