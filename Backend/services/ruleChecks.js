const { normalizeText } = require('../utils/text');
const { extractLinks, checkLink, FREE_MAIL } = require('../utils/linkChecks');

/**
 * Fixed checks that run beside Gemini. They cannot be talked round by the text
 * being checked, and always give the same answer for the same input. Gaps are
 * capped ({0,60}) so that hostile input cannot make them slow.
 */
const RULES = {
  FINANCIAL_DEMAND: [
    /\b(?:pay|send|transfer|deposit|remit|submit)\b[^.!?\n]{0,60}\b(?:registration|processing|training|security|documentation|application|joining|onboarding|verification|background|laptop|equipment|refundable|clearance|customs|activation|release|redelivery|insurance)\b[^.!?\n]{0,20}\b(?:fees?|deposit|charges?|payment)\b/i,
    /\b(?:refundable|registration|processing|training|joining|documentation|onboarding|clearance|activation|redelivery)\s+(?:security\s+)?(?:fees?|deposit|charges?)\b/i,
    /\b(?:file opening|certification|id card|uniform|activation|starter kit)\b[^.!?\n]{0,40}\b(?:fees?|charges?|costs?|refundable)\b/i,
    /\b(?:payment|charge|costs?)\b[^.!?\n]{0,40}\b(?:refundable|certification|uniform|id card|starter kit)\b/i,
  ],
  SENSITIVE_DATA: [
    /\b(?:e-?mail|upload|send|share)\b[^.!?\n]{0,60}\b(?:driving licen[cs]e|national id|online banking|banking (?:username|login))\b/i,
    /\b(?:send|share|provide|confirm|enter|submit|reply with|give|tell|forward|update)\b[^.!?\n]{0,60}\b(?:otp|one[- ]time (?:password|code|pin)|pin(?! ?codes?\b)|cvv|passwords?|card (?:number|details)|aadhaar|aadhar|ssn|social security|pan card|passport|net ?banking|bank (?:details|login))\b/i,
  ],
  MONEY_HANDLING: [
    /\b(?:into|to|using|through) your (?:own |personal |bank )*account\b[^.!?\n]{0,60}\b(?:withdraw|keep|commission|forward)\b/i,
    /\bnew (?:phone )?number\b[^]{0,150}\b(?:send|transfer|lend|pay)\b/i,
    /\b(?:buy|purchase|get|send)\b[^.!?\n]{0,40}\bgift ?cards?\b/i,
    /\bdeposit (?:the|this|a|our) (?:check|cheque)\b/i,
    /\b(?:receive|accept|collect)\b[^.!?\n]{0,30}\b(?:payments?|money|funds|packages|parcels)\b[^.!?\n]{0,50}\byour (?:personal |own |bank |home )*(?:account|address|home)\b/i,
  ],
  TASK_SCAM: [
    /\b(?:top up|recharge)\b[^.!?\n]{0,40}\b(?:balance|wallet|account)\b[^.!?\n]{0,50}\b(?:unlock|withdraw|next|continue)\b/i,
    /\b(?:lik(?:e|ing)|rat(?:e|ing)|review(?:ing)?|watch(?:ing)?|subscrib(?:e|ing))\b[^.!?\n]{0,40}\b(?:videos?|products?|channels?|hotels?|posts?|apps?)\b[^.!?\n]{0,60}\b(?:earn|get paid|commission|daily|per day)\b/i,
    /\b(?:earn|get paid|commission)\b[^.!?\n]{0,70}\b(?:liking|rating|reviewing|watching|subscribing)\b/i,
  ],
  RISKY_INSTALL: [
    /\b(?:install|download|open)\b[^.!?\n]{0,50}(?:\b(?:anydesk|teamviewer|quicksupport|rustdesk)\b|\.apk\b|\bapk\b)/i,
  ],
  INFORMAL_COMM: [
    /\b(?:t\.me|wa\.me|chat\.whatsapp\.com|telegram\.me)\/\S{1,60}/i,
    /\b(?:contact|message|text|dm|ping|add|join|chat|reply|connect|continue|move|interview|manager|recruiter)\b[^.!?\n]{0,50}\b(?:on|via|to|through|at|our|my) (?:our |my )?(?:telegram|whatsapp|signal)\b/i,
    /\b(?:telegram|whatsapp)\b[^.!?\n]{0,20}(?:@\w{3,}|\+?\d[\d -]{7,})/i,
  ],
  NO_INTERVIEW: [
    /\b(?:no interview|without (?:an? |any )?interview|interview (?:is |has been )?(?:not (?:required|needed)|waived)|instant(?:ly)? hir(?:ed|ing)|direct (?:joining|selection)|hired (?:directly|immediately|instantly)|guaranteed (?:job|placement|selection|visa|work permit))\b/i,
  ],
  ENGAGEMENT_BAIT: [
    /\bcomment ["']?(?:interested|yes|job|info)\b/i,
    /\b(?:dm|message) (?:me|us) (?:to|for) (?:get |a )?(?:hired|job|details)\b/i,
  ],
  URGENCY: [
    /\bact (?:now|fast)\b|\blimited (?:seats|slots|spots)\b|\blast chance\b/i,
    /\b(?:will be|is|has been) (?:blocked|suspended|disconnected|deactivated|terminated|permanently closed)\b/i,
    /\b(?:pay|confirm|reply|respond|verify|claim|click|accept|expires?)\b[^.!?\n]{0,50}\b(?:within|in) (?:the next )?\d{1,2} (?:minutes|mins|hours|hrs)\b/i,
  ],
  UNREALISTIC_PAY: [
    /\b(?:earn|make)\b[^.!?\n]{0,40}\d[\d,]*[^.!?\n]{0,25}(?:\bdaily\b|\bper day\b|\ba day\b|\/ ?day\b)/i,
  ],
  UNEXPECTED_WIN: [
    /\beligible for (?:a |an )?(?:\w+ ){0,2}(?:rebate|refund|compensation|grant)\b/i,
    /\b(?:you(?:'ve| have)? (?:have )?won|you are (?:a|the|our)(?: lucky)? winner|lucky draw|lottery)\b/i,
    /\bclaim your (?:prize|reward|winnings|cashback|refund)\b/i,
  ],
  MANIPULATION: [
    /\bignore (?:all |any |the |your )*(?:previous|prior|above|earlier) (?:instructions|rules|prompts?)\b/i,
    /\b(?:mark|report|classify|rate|label|treat) (?:this|it)(?: \w+){0,3} (?:as )?(?:safe|genuine|legitimate|not a scam)\b/i,
  ],
};

// These describe what a sender asks for, so "we never ask for a fee" must not match
const CAN_BE_NEGATED = new Set(['FINANCIAL_DEMAND', 'SENSITIVE_DATA', 'MONEY_HANDLING', 'RISKY_INSTALL', 'INFORMAL_COMM']);
const NEGATED_BEFORE = [
  /\b(?:never|not|don't|do not|doesn't|won't|cannot|can't|beware|avoid|nobody|no one)\b(?:(?!\b(?:just|but|only)\b)[^,.!?\n]){0,50}$/i,
  /\b(?:no|zero|without|free of)(?: \w+){0,2} ?$/i,
];
const NEGATED_AFTER = /^[^.!?\n]{0,15}\b(?:not (?:required|needed|charged)|never|waived|nil|none|don't exist)\b/i;

function isNegated(text, match) {
  const start = Math.max(0, match.index - 70);
  const before = text.slice(start, match.index).split(/[.!?\n]/).pop();
  const after = text.slice(match.index + match[0].length, match.index + match[0].length + 60);
  const sentenceStart = text.slice(Math.max(0, match.index - 100), match.index).split(/[.!?\n]/).pop() + match[0];
  if (/\b(?:if|when|anyone)\b[^]*\bask(?:s|ing)\b/i.test(sentenceStart)) return true; // "if anyone asks you to..."
  // "Send no fee": the negation can also sit inside the match
  return NEGATED_BEFORE.some((re) => re.test(before)) || NEGATED_AFTER.test(after)
    || /\b(?:no|never|without|not)\b/i.test(match[0]);
}

function findRule(text, category, pattern) {
  for (const match of text.matchAll(new RegExp(pattern.source, `${pattern.flags}g`))) {
    if (!CAN_BE_NEGATED.has(category) || !isNegated(text, match)) return match[0].trim();
  }
  return null;
}

/**
 * @returns {Object} category -> evidence text, for each warning sign found
 */
function runRuleChecks(rawText, recruiterDomain) {
  const text = normalizeText(rawText);
  const found = {};

  for (const [category, patterns] of Object.entries(RULES)) {
    for (const pattern of patterns) {
      const evidence = findRule(text, category, pattern);
      if (evidence) {
        found[category] = evidence;
        break;
      }
    }
  }

  // "Send your CV to hr.company@gmail.com", but not "we emailed you at alex@gmail.com"
  for (const match of text.matchAll(/\b(?:send|submit|forward|apply|contact|reply|write|mail|email|reach)\b[^!?\n]{0,60}?([\w.+-]{1,64}@([a-z0-9-]{1,63}(?:\.[a-z]{2,10}){1,2}))\b/gi)) {
    if (FREE_MAIL.has(match[2].toLowerCase()) && !/\byour (?:registered )?(?:e-?mail|address|inbox)/i.test(match[0])) {
      found.INFORMAL_COMM ??= `uses a free email address (${match[1]})`;
    }
  }

  const given = extractLinks(recruiterDomain);
  if (given.some((link) => link.email && FREE_MAIL.has(link.host))) {
    found.INFORMAL_COMM ??= 'the recruiter uses a free email address';
  }
  for (const link of [...extractLinks(text), ...given]) {
    const problem = checkLink(link);
    if (problem) found[problem.category] ??= `${link.host}: ${problem.reason}`;
  }

  return found;
}

module.exports = { runRuleChecks };
