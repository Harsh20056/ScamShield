const Report = require('../models/Report');
const { analyzeContentWithGemini } = require('../services/geminiService');
const detectFileType = require('../utils/detectFileType');

const MAX_TEXT_LENGTH = 25000;
const MAX_DOMAIN_LENGTH = 200;

/**
 * Middleware that checks the submitted text/file and puts the result on req.scan
 */
const validateScan = (req, res, next) => {
  const { textContent, recruiterDomain } = req.body || {};
  const upload = req.files ? (req.files.document || req.files.file) : null;

  if ([textContent, recruiterDomain].some((value) => value !== undefined && typeof value !== 'string')) {
    return res.status(400).json({ error: 'Text must be plain text.' });
  }
  if (textContent && textContent.length > MAX_TEXT_LENGTH) {
    return res.status(400).json({ error: `Text is too long. The maximum is ${MAX_TEXT_LENGTH} characters.` });
  }
  if (recruiterDomain && recruiterDomain.length > MAX_DOMAIN_LENGTH) {
    return res.status(400).json({ error: `Recruiter domain is too long. The maximum is ${MAX_DOMAIN_LENGTH} characters.` });
  }
  if (!textContent?.trim() && !upload) {
    return res.status(400).json({ error: 'Please provide text or an image/PDF document.' });
  }

  let file = null;
  if (upload) {
    const mimeType = detectFileType(upload.data);
    if (!mimeType) {
      return res.status(415).json({ error: 'Unsupported file. Please upload a PDF, PNG, JPG or WEBP.' });
    }
    file = { data: upload.data, mimeType };
  }

  req.scan = { textContent, file, recruiterDomain };
  return next();
};

/**
 * Controller to verify job offer text or document for scam risk
 */
const verifyContent = async (req, res) => {
  try {
    const { textContent, file, recruiterDomain } = req.scan;

    // Process analysis using Gemini AI service
    const analysisResult = await analyzeContentWithGemini(textContent, file, recruiterDomain);

    // Save report to MongoDB if database is connected
    try {
      const newReport = new Report(analysisResult);
      await newReport.save();
    } catch (dbError) {
      console.warn('Could not save report to MongoDB:', dbError.name);
    }

    return res.json(analysisResult);
  } catch (error) {
    // Log the error type only: messages can contain parts of a user's document
    console.error('Verification failed:', error.name, error.status || error.code || '');
    if (res.headersSent) return undefined;
    return res.status(502).json({ error: 'The analysis could not be completed. No verdict was given.' });
  }
};

module.exports = {
  validateScan,
  verifyContent,
};
