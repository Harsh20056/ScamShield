const { normalizeText } = require('./text');

const FREE_MAIL = new Set([
  'gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.in', 'yahoo.co.in', 'hotmail.com', 'outlook.com',
  'live.com', 'aol.com', 'icloud.com', 'rediffmail.com', 'proton.me', 'protonmail.com', 'mail.com', 'gmx.com', 'yandex.com',
]);
const SHORTENERS = new Set([
  'bit.ly', 'tinyurl.com', 't.ly', 'cutt.ly', 'rb.gy', 'is.gd', 'ow.ly', 'shorturl.at', 'tiny.cc', 'rebrand.ly', 'goo.gl', 's.id',
]);
// Real companies host their job pages on these, often as company.platform.com
const JOB_PLATFORMS = [
  'greenhouse.io', 'lever.co', 'myworkdayjobs.com', 'smartrecruiters.com', 'icims.com', 'taleo.net', 'ashbyhq.com',
  'workable.com', 'successfactors.com', 'linkedin.com', 'indeed.com', 'naukri.com', 'glassdoor.com', 'internshala.com',
];

// Distinctive names: suspicious anywhere in someone else's domain
const DISTINCT_BRANDS = [
  'amazon', 'microsoft', 'google', 'netflix', 'paypal', 'facebook', 'instagram', 'whatsapp', 'linkedin', 'flipkart',
  'infosys', 'accenture', 'deloitte', 'cognizant', 'walmart', 'paytm', 'phonepe', 'capgemini', 'datadog',
];
// Short or everyday words: only suspicious as a whole word beside a bait word
const COMMON_BRANDS = [
  'apple', 'meta', 'tcs', 'ibm', 'wipro', 'oracle', 'adobe', 'tesla', 'stripe', 'canonical', 'sbi', 'hdfc', 'icici',
  'fedex', 'dhl', 'ups', 'usps', 'irs', 'hmrc',
];
const OFFICIAL_EXTRAS = [
  'amazonaws.com', 'aboutamazon.com', 'microsoftonline.com', 'googleapis.com', 'googleusercontent.com', 'withgoogle.com',
  'facebookcareers.com', 'metacareers.com', 'whatsapp.net', 'datadoghq.com', 'googlemail.com', 'infosysbpm.com',
];
const BAIT = /career|job|hiring|hire|recruit|talent|hr\b|portal|verif|login|signin|support|offer|secure|kyc|update|account|reward|prize|refund|onboard|interview|delivery|tracking|billing|rebate|claim/;
const RISKY_TLD = /\.(?:xyz|top|click|biz|online|site|icu|cfd|sbs|buzz|live|shop|club|vip|work|tk|ml|ga|cf|gq|cc)$/;

const isUnder = (host, domain) => host === domain || host.endsWith(`.${domain}`);

function isOfficialFor(host, brand) {
  return new RegExp(`^(?:.+\\.)?${brand}\\.(?:com|org|net|jobs|careers|dev|cloud|[a-z]{2}|(?:co|com)\\.[a-z]{2})$`).test(host);
}

const undoLookalikes = (host) =>
  host.replace(/0/g, 'o').replace(/1/g, 'l').replace(/3/g, 'e').replace(/5/g, 's').replace(/rn/g, 'm');

// Every web address and email domain in the text. Lengths are capped so that
// hostile input cannot make these patterns slow.
function extractLinks(rawText) {
  const text = normalizeText(rawText);
  const links = new Map();
  const add = (host, details) => {
    const clean = host.toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
    if (clean.includes('.')) links.set(`${clean}${details.email ? '@' : ''}`, { host: clean, ...details });
  };

  const withoutUrls = text.replace(/\bhttps?:\/\/[^\s<>"')\]]+/gi, (raw) => {
    try {
      const url = new URL(raw);
      add(url.hostname, { raw, hidesHost: Boolean(url.username) });
    } catch { /* not a usable address */ }
    return ' ';
  });
  const withoutEmails = withoutUrls.replace(/[\w.+-]{1,64}@((?:[a-z0-9-]{1,63}\.){1,5}[a-z]{2,24})/gi, (raw, host) => {
    add(host, { raw, email: true });
    return ' ';
  });
  for (const [raw, host] of withoutEmails.matchAll(
    /\b((?:[a-z0-9-]{1,63}\.){1,5}(?:com|org|net|io|co|in|uk|us|jobs|careers|ly|me|gd|gy|at|cc|id|info|xyz|top|click|biz|online|site|icu|cfd|sbs|buzz|live|shop|club|vip|work|tk|ml|ga|cf|gq))\b/gi,
  )) add(host, { raw });

  return [...links.values()];
}

/** Returns { category, reason } for a deceptive address, or null. */
function checkLink({ host, hidesHost }) {
  if (hidesHost) return { category: 'SUSPICIOUS_LINK', reason: 'the link hides its real destination' };
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) return { category: 'SUSPICIOUS_LINK', reason: 'the link uses a number instead of a website name' };
  if (OFFICIAL_EXTRAS.some((d) => isUnder(host, d)) || JOB_PLATFORMS.some((d) => isUnder(host, d))) return null;

  const words = host.split(/[.-]/);
  for (const brand of [...DISTINCT_BRANDS, ...COMMON_BRANDS]) {
    if (isOfficialFor(host, brand)) return null;
  }
  const fake = DISTINCT_BRANDS.find((b) => host.includes(b) || undoLookalikes(host).includes(b))
    || COMMON_BRANDS.find((b) => words.includes(b) && BAIT.test(host));
  if (fake) return { category: 'DOMAIN_SPOOF', reason: `the address uses the name "${fake}" but is not that company's website` };

  if (/(?:^|\.)xn--/.test(host)) return { category: 'SUSPICIOUS_LINK', reason: 'the address uses characters that can imitate other letters' };
  if (SHORTENERS.has(host)) return { category: 'SUSPICIOUS_LINK', reason: 'a shortened link hides where it goes' };
  if (RISKY_TLD.test(host) && BAIT.test(host)) return { category: 'SUSPICIOUS_LINK', reason: 'this type of web address is often used in scams' };
  return null;
}

/** True when an address plausibly belongs to the company named in the offer. */
function belongsToCompany({ host, email }, company) {
  if (email && FREE_MAIL.has(host)) return false;
  if (!email && JOB_PLATFORMS.some((d) => isUnder(host, d))) return true;
  const name = String(company || '').toLowerCase().match(/[a-z0-9]{3,}/g)?.find((w) => w !== 'the');
  return Boolean(name) && host.split('.').slice(0, -1).includes(name);
}

module.exports = { extractLinks, checkLink, belongsToCompany, FREE_MAIL };
