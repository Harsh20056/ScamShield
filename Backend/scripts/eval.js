/**
 * Measures real accuracy by sending the messages in test/samples.js to Gemini.
 *
 * Uses GEMINI_API_KEY from .env. Sends one message at a time and waits when
 * Gemini says to slow down. Answers are saved in .eval-cache.json, so running it
 * again only sends what is missing. The verdict is always worked out afresh, so
 * changes to the rules can be measured without using any quota. Changing the
 * Gemini instructions makes the saved answers out of date.
 */
require('dotenv').config({ quiet: true });
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const samples = require('../test/samples');
const { requestAnalysis, buildReport, EXTRACTION_SYSTEM_PROMPT } = require('../services/geminiService');

const CACHE_FILE = process.env.EVAL_CACHE || path.join(__dirname, '..', '.eval-cache.json');
const MAX_WAITS = 4; // per message
const DEFAULT_WAIT_S = 30;

const wait = (seconds) => new Promise((resolve) => setTimeout(resolve, seconds * 1000));
const keyFor = (text) => crypto.createHash('sha256').update(`${EXTRACTION_SYSTEM_PROMPT}\n${text}`).digest('hex').slice(0, 16);
const isCorrect = ({ expect }, verdict) =>
  (expect === 'scam' ? ['HIGH_RISK_SCAM', 'SUSPICIOUS'] : ['SAFE', 'NOT_ENOUGH_INFO']).includes(verdict);

function loadCache() {
  try {
    return JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8'));
  } catch {
    return {};
  }
}

function readLimit(error) {
  const message = String(error.message || '');
  const seconds = Number(message.match(/retry(?:Delay\W+| in )(\d+(?:\.\d+)?)/i)?.[1]);
  return {
    daily: /per ?day/i.test(message),
    seconds: Math.min(90, Math.ceil(seconds || DEFAULT_WAIT_S) + 1),
  };
}

// Alternates scams and genuine messages, so a partial run still says something
function inMixedOrder() {
  const scams = samples.filter((s) => s.expect === 'scam');
  const genuine = samples.filter((s) => s.expect === 'genuine');
  return scams.flatMap((scam, i) => [scam, genuine[i]]).concat(genuine.slice(scams.length)).filter(Boolean);
}

async function getAnalysis(text) {
  for (let waits = 0; ; waits++) {
    try {
      return await requestAnalysis(text);
    } catch (error) {
      if (error.status !== 429) throw error;
      const { daily, seconds } = readLimit(error);
      if (daily || waits >= MAX_WAITS) {
        throw Object.assign(new Error('limit'), { stop: daily ? "today's Gemini limit is used up" : 'Gemini keeps refusing requests' });
      }
      console.log(`      (Gemini asked us to slow down: waiting ${seconds}s)`);
      await wait(seconds);
    }
  }
}

async function main() {
  const cache = loadCache();
  const queue = inMixedOrder();
  const results = [];
  let failed = 0;
  let stopped = null;

  const saved = queue.filter((s) => cache[keyFor(s.text)]).length;
  console.log(`${queue.length} messages, ${saved} already answered in an earlier run.\n`);

  for (const sample of queue) {
    const key = keyFor(sample.text);
    if (!cache[key]) {
      if (stopped) continue; // still score the saved ones further down the list
      try {
        cache[key] = await getAnalysis(sample.text);
        fs.writeFileSync(CACHE_FILE, JSON.stringify(cache));
      } catch (error) {
        if (error.stop) {
          stopped = error.stop;
        } else {
          failed++;
          console.log(`ERROR ${sample.expect.padEnd(8)} ${error.name} ${error.status || error.message.slice(0, 60)}  ${sample.name}`);
          if ([400, 401, 403, 404].includes(error.status)) stopped = 'the key or model name was rejected';
        }
        continue;
      }
    }
    const report = buildReport(cache[key], sample.text, false);
    const correct = isCorrect(sample, report.verdict);
    results.push({ ...sample, verdict: report.verdict, correct });
    console.log(`${correct ? 'ok   ' : 'WRONG'} ${sample.expect.padEnd(8)} ${report.verdict.padEnd(16)} ${String(report.riskScore ?? '-').padStart(3)}  ${sample.name}`);
    if (!correct) report.redFlags.forEach((flag) => console.log(`        ${flag}`));
  }

  const missed = results.filter((r) => r.expect === 'scam' && r.verdict === 'SAFE').length;
  const falseAlarms = results.filter((r) => r.expect === 'genuine' && !r.correct).length;
  const untested = queue.length - results.length - failed;
  console.log(`\nChecked: ${results.length}/${queue.length} | Correct: ${results.filter((r) => r.correct).length}/${results.length}`);
  console.log(`Scams called SAFE: ${missed} | False alarms: ${falseAlarms} | Errors: ${failed} | Not tested yet: ${untested}`);
  if (stopped) console.log(`\nStopped early: ${stopped}. Progress is saved; run the same command again later to continue.`);
  process.exitCode = missed || failed || untested ? 1 : 0;
}

main();
