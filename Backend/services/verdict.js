const { runRuleChecks } = require('./ruleChecks');
const { toWords, isQuotedFrom } = require('../utils/text');
const { extractLinks, checkLink, belongsToCompany } = require('../utils/linkChecks');

/**
 * Turns two independent checks (Gemini and fixed rules) into one verdict.
 * The principle: a missed scam is worse than a false alarm.
 *
 *  - Any warning sign rules out SAFE. Reassuring text never cancels one out,
 *    because the sender chose to write it.
 *  - A strong sign with evidence found in the text means HIGH_RISK_SCAM. If only
 *    one check saw it and it is unproven, it counts less.
 *  - SAFE needs enough real content and confirmed positive signs.
 *  - Everything else is NOT_ENOUGH_INFO, which is not the same as safe.
 */
const STRONG = { confirmed: 70, unconfirmed: 40 };
const MINOR = { confirmed: 25, unconfirmed: 25 };

const RED_FLAGS = {
  FINANCIAL_DEMAND: { label: 'Asks you to pay money', weight: STRONG },
  SENSITIVE_DATA: { label: 'Asks for passwords, codes or ID/bank details', weight: STRONG },
  MONEY_HANDLING: { label: 'Asks you to move money, cheques, parcels or gift cards', weight: STRONG },
  TASK_SCAM: { label: 'Offers easy money for simple online tasks', weight: STRONG },
  DOMAIN_SPOOF: { label: 'Uses a fake or lookalike web address', weight: STRONG },
  RISKY_INSTALL: { label: 'Asks you to install an app or remote-access tool', weight: STRONG },
  INFORMAL_COMM: { label: 'Moves you to a chat app or free email address', weight: MINOR },
  NO_INTERVIEW: { label: 'Offers a job with no interview', weight: MINOR },
  ENGAGEMENT_BAIT: { label: 'Asks for comments or DMs to be hired', weight: MINOR },
  URGENCY: { label: 'Pressures you to act quickly', weight: MINOR },
  UNREALISTIC_PAY: { label: 'Promises unrealistic pay', weight: MINOR },
  UNEXPECTED_WIN: { label: 'Offers a prize, refund or reward you did not expect', weight: MINOR },
  SUSPICIOUS_LINK: { label: 'Contains a suspicious link', weight: MINOR },
  MANIPULATION: { label: 'Tries to influence this checker', weight: MINOR },
};

const GREEN_FLAGS = {
  DETAILED_JD: { label: 'Describes real duties and requirements' },
  FORMAL_PROCESS: { label: 'Mentions a normal hiring process' },
  STANDARD_BENEFITS: { label: 'Mentions standard employee benefits' },
  OFFICIAL_PORTAL: { label: "Points to the company's own website or a known job site" },
  // Shown, but not counted: any scammer can write "we never ask for money"
  SECURITY_DISCLAIMER: { label: 'Says it never asks for money', informational: true },
};

const MIN_WORDS = 12;
const MIN_POSITIVE_SIGNS = 2;
const HIGH_RISK_FROM = 51;

const describe = (label, evidence) => (evidence ? `${label}: ${evidence}` : label);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// True when the text is only links, which are never opened
function isLinkOnly(text) {
  return toWords(
    String(text || '')
      .replace(/job posting url:/gi, '')
      .replace(/\S+/g, (word) => (/^(?:https?:\/\/|www\.)/i.test(word) ? '' : word)),
  ).length === 0;
}

/** Throws unless Gemini answered every question: a gap is not a "no". */
function assertComplete(analysis) {
  const complete = Object.keys(RED_FLAGS).every((c) => typeof analysis?.redFlags?.[c]?.present === 'boolean');
  if (!complete) throw new Error('Incomplete analysis');
}

/**
 * @param {Object} analysis Gemini's answer: { redFlags, greenFlags, companyClaimed }
 * @param {string} text Everything that was checked, including text read from a file
 * @param {string} [recruiterDomain] Address typed in by the user
 */
function decideVerdict(analysis, text, recruiterDomain) {
  assertComplete(analysis);
  const rules = runRuleChecks(text, recruiterDomain);

  const red = [];
  for (const [category, { label, weight }] of Object.entries(RED_FLAGS)) {
    const ai = analysis.redFlags[category];
    const rule = rules[category];
    if (!ai.present && !rule) continue;
    const confirmed = ai.present && (Boolean(rule) || isQuotedFrom(ai.evidence, text));
    red.push({
      label,
      strong: weight === STRONG,
      points: confirmed ? weight.confirmed : weight.unconfirmed,
      text: describe(label, (ai.present && ai.evidence) || rule),
    });
  }
  red.sort((a, b) => b.points - a.points);

  const links = [...extractLinks(text), ...extractLinks(recruiterDomain)];
  const green = Object.entries(GREEN_FLAGS).filter(([category]) => {
    const ai = analysis.greenFlags?.[category];
    if (ai?.present !== true || !isQuotedFrom(ai.evidence, text)) return false;
    return category !== 'OFFICIAL_PORTAL'
      || links.some((link) => !checkLink(link) && belongsToCompany(link, analysis.companyClaimed));
  });
  const positives = green.filter(([, flag]) => !flag.informational).length;

  const result = {
    redFlags: red.map((f) => f.text),
    greenFlags: green.map(([category, { label }]) => describe(label, analysis.greenFlags[category].evidence)),
  };

  if (red.length > 0) {
    const riskScore = Math.min(98, red.reduce((sum, f) => sum + f.points, 0));
    const highRisk = riskScore >= HIGH_RISK_FROM;
    return {
      ...result,
      riskScore,
      verdict: highRisk ? 'HIGH_RISK_SCAM' : 'SUSPICIOUS',
      reason: highRisk
        ? `We found ${plural(red.length, 'warning sign')} that ${red.length === 1 ? 'is' : 'are'} typical of scams. Do not send money, share personal details or click any links.`
        : `We found ${plural(red.length, 'warning sign')}. It may be genuine, but check with the company through its official website before you reply.`,
    };
  }

  const unknown = (reason) => ({ ...result, riskScore: null, verdict: 'NOT_ENOUGH_INFO', reason });
  if (isLinkOnly(text)) {
    return unknown('We do not open links, so we could not check this page. Paste the full message or job description instead.');
  }
  if (toWords(text).length < MIN_WORDS) {
    return unknown('There was too little readable text to judge. Paste the full message, or upload a clearer file.');
  }
  if (positives < MIN_POSITIVE_SIGNS) {
    return unknown('We found no warning signs, but also too little to confirm this is genuine. Check with the sender through an official website or phone number.');
  }
  return {
    ...result,
    riskScore: 20 - 3 * positives,
    verdict: 'SAFE',
    reason: `We found no warning signs and ${plural(positives, 'positive sign')}. No check is perfect, so still confirm the offer on the company's official website.`,
  };
}

module.exports = { decideVerdict, assertComplete, isLinkOnly, RED_FLAGS, GREEN_FLAGS };
