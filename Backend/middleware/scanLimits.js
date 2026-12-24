const { rateLimit } = require('express-rate-limit');
const fileUpload = require('express-fileupload');

const MAX_FILE_BYTES = 10 * 1024 * 1024;

const positiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return parsed > 0 ? parsed : fallback;
};

// Counters live in memory, so they reset on restart and assume one instance.
// Use a shared store (e.g. Redis) if the backend is ever scaled out.
const perClientLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: positiveInt(process.env.SCANS_PER_15_MIN, 10),
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many scans. Please try again in a few minutes.' },
});

// Stops one visitor from using up the shared daily total below
const perClientDailyLimit = rateLimit({
  windowMs: 24 * 60 * 60 * 1000,
  limit: positiveInt(process.env.SCANS_PER_VISITOR_PER_DAY, 30),
  standardHeaders: false,
  legacyHeaders: false,
  message: { error: 'You have reached your daily scan limit. Please try again tomorrow.' },
});

// Caps total Gemini use even if someone scans from many addresses
const totalDailyLimit = rateLimit({
  windowMs: 24 * 60 * 60 * 1000,
  limit: positiveInt(process.env.SCANS_PER_DAY, 500),
  keyGenerator: () => 'all-clients',
  standardHeaders: false,
  legacyHeaders: false,
  message: { error: 'The daily scan limit has been reached. Please try again tomorrow.' },
});

const uploadParser = fileUpload({
  limits: { fileSize: MAX_FILE_BYTES, files: 1, fields: 5, fieldSize: 200 * 1024 },
  abortOnLimit: true,
  responseOnLimit: 'File is too large. The maximum size is 10 MB.',
});

// For a cut-off upload, express-fileupload calls next() and then next(err).
// Continue once only, and refuse the request if any part of it is missing.
const parseUpload = (req, res, next) => {
  let settled = false;
  const finish = (failed) => {
    if (settled) return;
    settled = true;
    if (!failed) return next();
    if (!res.headersSent) {
      res.status(400).json({ error: 'The upload was incomplete. Please try again.' });
    }
  };

  const isMultipart = Boolean(req.is('multipart/*'));
  uploadParser(req, res, (err) => {
    if (err) return finish(true);
    // The error call, if there is one, arrives before setImmediate runs
    return setImmediate(() => finish(isMultipart && !req.complete));
  });
};

module.exports = {
  // Before the upload is read, so blocked requests cost no memory
  beforeUpload: [perClientLimit, parseUpload],
  // After validation, so only scans that reach Gemini are counted
  beforeAnalysis: [perClientDailyLimit, totalDailyLimit],
};
