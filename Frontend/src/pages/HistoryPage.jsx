import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Download, ShieldCheck, ShieldAlert, AlertTriangle, FileText, Trash2, X } from 'lucide-react';
import { getHistory, clearHistory, VERDICTS } from '../services/scanHistory';
import ResultDashboard from '../components/ResultDashboard';

// Scanned text can start with = + - or @, which spreadsheets would run as a formula
const csvCell = (value) => {
  const text = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
};

const downloadCsv = (items) => {
  const rows = [
    ['Date', 'Claimed company', 'Verdict', 'Risk score', 'Reason', 'Warning signs'],
    ...items.map((item) => [
      item.createdAt,
      item.companyClaimed,
      VERDICTS[item.verdict].label,
      item.riskScore,
      item.reason || item.summary,
      (item.redFlags || []).join('; ')
    ])
  ];
  const csv = '\uFEFF' + rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'scamshield-history.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export default function HistoryPage() {
  const [items, setItems] = useState(getHistory);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterVerdict, setFilterVerdict] = useState('ALL');
  const [selectedReport, setSelectedReport] = useState(null);

  const count = (verdict) => items.filter((item) => item.verdict === verdict).length;
  const term = searchTerm.trim().toLowerCase();
  const visible = items.filter((item) =>
    (filterVerdict === 'ALL' || item.verdict === filterVerdict) &&
    `${item.companyClaimed} ${item.reason || ''} ${item.summary}`.toLowerCase().includes(term)
  );

  const handleClear = () => {
    if (!window.confirm('Delete all scans saved in this browser? This cannot be undone.')) return;
    clearHistory();
    setItems([]);
  };

  const stats = [
    { label: 'Total scans', value: items.length, Icon: FileText, color: 'text-blue-600' },
    { label: 'Scams found', value: count('HIGH_RISK_SCAM'), Icon: ShieldAlert, color: 'text-red-600' },
    { label: 'Suspicious', value: count('SUSPICIOUS'), Icon: AlertTriangle, color: 'text-amber-600' },
    { label: 'No warning signs', value: count('SAFE'), Icon: ShieldCheck, color: 'text-emerald-600' }
  ];

  return (
    <div className="space-y-8 py-6 max-w-7xl mx-auto px-4">

      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Scan History</h1>
          <p className="text-xs text-slate-600 max-w-2xl">
            Your last 30 scans. This list is saved only in this browser, so anyone using this device can see it.
          </p>
        </div>

        {items.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => downloadCsv(visible)}
              disabled={visible.length === 0}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold shadow-xs hover:bg-blue-700 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-2xs cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 text-slate-400" /> Clear history
            </button>
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <div className="ent-card p-12 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
            <FileText className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900">No scans yet</h2>
            <p className="text-xs text-slate-600">Messages, links and files you check will be listed here.</p>
          </div>
          <Link
            to="/scan"
            className="inline-block px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors"
          >
            Start a scan
          </Link>
        </div>
      ) : (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {stats.map(({ label, value, Icon, color }) => (
              <div key={label} className="ent-card p-5 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
                  <span>{label}</span>
                  <Icon className={`w-4 h-4 ${color}`} />
                </div>
                <span className="text-3xl font-extrabold text-slate-900 block">{value}</span>
              </div>
            ))}
          </div>

          {/* Table */}
          <div className="ent-card overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-500">
                Showing <strong className="text-slate-900">{visible.length}</strong> of {items.length}
              </span>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="relative w-56">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search your scans"
                    aria-label="Search your scans"
                    className="w-full ent-input pl-8 pr-3 py-1.5 text-xs text-slate-800 focus:outline-none"
                  />
                </div>
                <select
                  value={filterVerdict}
                  onChange={(e) => setFilterVerdict(e.target.value)}
                  aria-label="Filter by verdict"
                  className="ent-input px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none"
                >
                  <option value="ALL">All verdicts</option>
                  {Object.entries(VERDICTS).map(([key, { label }]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-6">Date</th>
                    <th className="py-3 px-6">Claimed company</th>
                    <th className="py-3 px-6">Result</th>
                    <th className="py-3 px-6">Risk score</th>
                    <th className="py-3 px-6">Verdict</th>
                    <th className="py-3 px-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {visible.map((item) => {
                    const { label, badge, bar } = VERDICTS[item.verdict];
                    const hasScore = typeof item.riskScore === 'number';
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-4 px-6 text-slate-500 whitespace-nowrap">
                          {new Date(item.createdAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                        </td>
                        <td className="py-4 px-6 font-bold text-slate-900 max-w-48 break-words">{item.companyClaimed}</td>
                        <td className="py-4 px-6 text-slate-600 min-w-64 max-w-md">{item.reason || item.summary}</td>
                        <td className="py-4 px-6 whitespace-nowrap">
                          {hasScore ? (
                            <div className="flex items-center gap-2">
                              <span className="font-extrabold text-slate-900 font-mono">
                                {item.riskScore}<span className="text-slate-400 text-[10px]">/100</span>
                              </span>
                              <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                <div className={`h-full ${bar}`} style={{ width: `${item.riskScore}%` }} />
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-400">No score</span>
                          )}
                        </td>
                        <td className="py-4 px-6 whitespace-nowrap">
                          <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${badge}`}>{label}</span>
                        </td>
                        <td className="py-4 px-6 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedReport(item)}
                            className="text-blue-600 font-bold hover:underline cursor-pointer text-xs"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {visible.length === 0 && (
                <p className="py-10 text-center text-xs text-slate-500">No scans match your search.</p>
              )}
            </div>
          </div>
        </>
      )}

      {/* Selected Report Modal */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setSelectedReport(null)}
              aria-label="Close report"
              className="absolute top-10 right-2 z-10 p-2 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-slate-900 shadow-xs cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <ResultDashboard report={selectedReport} />
          </div>
        </div>
      )}

    </div>
  );
}
