import axios from 'axios';
import { saveReportToHistory } from './mockAiService';

const API_BASE = import.meta.env.VITE_BACKEND_URL || import.meta.env.VITE_API_URL || 'http://localhost:5000';
const BACKEND_URL = `${API_BASE.replace(/\/$/, '')}/api/verify`;

const ERROR_MESSAGES = {
  400: 'This content could not be scanned. Please check that it has text and is under 25,000 characters.',
  413: 'This file is too large. The maximum size is 10 MB.',
  415: 'Unsupported file. Please upload a PDF, PNG, JPG or WEBP.',
  429: 'Scan limit reached. Please try again later.'
};
const UNAVAILABLE = 'Analysis is unavailable right now, so no verdict was given. Do not treat this offer as safe. Please try again later.';

// Throws on any failure. A failed scan must never produce a verdict.
export const verifyJobOffer = async ({ textContent, file, recruiterDomain }) => {
  const formData = new FormData();
  if (textContent) formData.append('textContent', textContent);
  if (file) formData.append('document', file);
  if (recruiterDomain) formData.append('recruiterDomain', recruiterDomain);

  let data;
  try {
    const response = await axios.post(BACKEND_URL, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 95000 // reading a file and retrying can take a while
    });
    data = response.data;
  } catch (error) {
    throw new Error(ERROR_MESSAGES[error.response?.status] || UNAVAILABLE);
  }

  const hasScore = typeof data?.riskScore === 'number' || data?.verdict === 'NOT_ENOUGH_INFO';
  if (!data?.verdict || !hasScore) throw new Error(UNAVAILABLE);

  const report = {
    id: data._id || `report-${Date.now()}`,
    companyClaimed: data.companyClaimed || 'Unknown',
    riskScore: data.riskScore,
    verdict: data.verdict,
    summary: data.summary || '',
    reason: data.reason || '',
    redFlags: data.redFlags || [],
    greenFlags: data.greenFlags || [],
    verificationSteps: data.verificationSteps || [],
    createdAt: data.createdAt || new Date().toISOString()
  };

  saveReportToHistory(report);
  return report;
};
