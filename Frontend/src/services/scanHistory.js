// Scan history. Kept only in this browser, never fetched from the server.

const STORAGE_KEY = 'scamshield_history';
const MAX_SAVED = 30;
// Invented reports that earlier versions of the site saved into visitors' browsers
const OLD_DEMO_IDS = ['report-101', 'report-102', 'report-103'];

export const SAMPLE_SCAM = `CONGRATULATIONS! You have been selected for Data Entry Specialist role at Global Tech Solutions Inc. Salary is $45/hr (Paid daily). No interview needed! 

To claim your laptop and start work immediately, please send a refundable security deposit of $150 via Crypto/UPI to our hiring manager on Telegram (@GlobalTechManager). Click here to join: https://t.me/fake_job_channel`;

export const VERDICTS = {
  HIGH_RISK_SCAM: { label: 'Scam / High risk', badge: 'bg-red-100 text-red-800 border-red-200', bar: 'bg-red-500' },
  SUSPICIOUS: { label: 'Suspicious', badge: 'bg-amber-100 text-amber-800 border-amber-200', bar: 'bg-amber-500' },
  SAFE: { label: 'No warning signs', badge: 'bg-emerald-100 text-emerald-800 border-emerald-200', bar: 'bg-emerald-500' },
  NOT_ENOUGH_INFO: { label: 'Not enough information', badge: 'bg-slate-100 text-slate-700 border-slate-200', bar: 'bg-slate-400' }
};

export const getHistory = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(saved)) return [];
    return saved.filter((item) => item && VERDICTS[item.verdict] && !OLD_DEMO_IDS.includes(item.id));
  } catch {
    return [];
  }
};

export const saveReportToHistory = (report) => {
  try {
    const updated = [report, ...getHistory().filter((item) => item.id !== report.id)];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated.slice(0, MAX_SAVED)));
  } catch (err) {
    console.error('Failed to save to history:', err);
  }
};

export const clearHistory = () => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (err) {
    console.error('Failed to clear history:', err);
  }
};
