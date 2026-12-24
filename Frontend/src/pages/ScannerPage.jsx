import React, { useState } from 'react';
import ScannerForm from '../components/ScannerForm';
import ResultDashboard from '../components/ResultDashboard';
import { verifyJobOffer } from '../services/api';
import { getHistory, SAMPLE_SCAM, VERDICTS } from '../services/scanHistory';
import { Link } from 'react-router-dom';
import { AlertCircle, Play } from 'lucide-react';

export default function ScannerPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [report, setReport] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [recentScans, setRecentScans] = useState(() => getHistory().slice(0, 3));

  const handleScanSubmit = async (payload) => {
    setIsLoading(true);
    setErrorMsg(null);
    setReport(null); // never leave an old verdict next to a new error
    try {
      const res = await verifyJobOffer(payload);
      setReport(res);
      setRecentScans(getHistory().slice(0, 3));
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoadSampleScam = () => {
    handleScanSubmit({ textContent: SAMPLE_SCAM });
  };

  return (
    <div className="space-y-8 py-6 max-w-7xl mx-auto px-4">
      
      {/* Main Page Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            AI Fraud Scanner
          </h1>
          <p className="text-xs text-slate-600 max-w-2xl">
            Check a job offer, recruiter message, email, link, screenshot or PDF for common signs of a scam.
          </p>
        </div>

        <button
          onClick={handleLoadSampleScam}
          disabled={isLoading}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs shadow-2xs transition-colors w-fit shrink-0 cursor-pointer disabled:opacity-60"
        >
          <Play className="w-3.5 h-3.5 text-blue-600 fill-blue-600" />
          Load Sample Scam
        </button>
      </div>

      {/* Error Alert */}
      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-600" />
          {errorMsg}
        </div>
      )}

      {/* Main Form */}
      <ScannerForm onScanSubmit={handleScanSubmit} isLoading={isLoading} />

      {/* Report View Panel */}
      <ResultDashboard report={report} />

      {/* 3 Capabilities Feature Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
        
        <div className="ent-card p-5 space-y-2">
          <div className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center font-bold text-xs">
            🌐
          </div>
          <h4 className="text-sm font-bold text-slate-900">Fake and lookalike links</h4>
          <p className="text-xs text-slate-500 leading-relaxed">
            Looks for web addresses that imitate well-known companies, shortened links and free email accounts posing as a company.
          </p>
        </div>

        <div className="ent-card p-5 space-y-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xs">
            💳
          </div>
          <h4 className="text-sm font-bold text-slate-900">Requests for money</h4>
          <p className="text-xs text-slate-500 leading-relaxed">
            Looks for deposits, joining fees, fake cheques, gift cards and requests to buy equipment or forward money.
          </p>
        </div>

        <div className="ent-card p-5 space-y-2">
          <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xs">
            💬
          </div>
          <h4 className="text-sm font-bold text-slate-900">Fake recruiters</h4>
          <p className="text-xs text-slate-500 leading-relaxed">
            Looks for recruiters who move you to Telegram or WhatsApp, or offer a job without a real interview.
          </p>
        </div>

      </div>

      {/* The visitor's own latest scans */}
      {recentScans.length > 0 && (
        <div className="ent-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">Your recent scans</h3>
            <Link to="/history" className="text-xs font-bold text-blue-600 hover:underline">
              View all &rarr;
            </Link>
          </div>

          <div className="space-y-3">
            {recentScans.map((scan) => (
              <div key={scan.id} className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-slate-900 break-words">{scan.companyClaimed}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${VERDICTS[scan.verdict].badge}`}>
                      {VERDICTS[scan.verdict].label}{typeof scan.riskScore === 'number' && ` (${scan.riskScore}/100)`}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{scan.reason || scan.summary}</p>
                </div>
                <span className="text-[11px] font-semibold text-slate-400 shrink-0">
                  {new Date(scan.createdAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
