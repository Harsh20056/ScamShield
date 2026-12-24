import React from 'react';
import { Shield } from 'lucide-react';
import { Link } from 'react-router-dom';

const LINKS = [
  { to: '/scan', label: 'AI Scanner' },
  { to: '/history', label: 'Scan History' },
  { to: '/guide', label: 'Guide' }
];

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-slate-200 bg-white text-slate-600 text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col sm:flex-row justify-between gap-8">

          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center text-white">
                <Shield className="w-4 h-4" />
              </div>
              <span className="text-base font-bold text-slate-900 tracking-tight">ScamShield AI</span>
            </div>
            <p className="text-slate-500 leading-relaxed max-w-sm">
              Checks job offers, messages, links and files for common signs of a scam. No tool catches every scam, so always confirm with the company directly.
            </p>
          </div>

          <ul className="flex flex-wrap gap-x-6 gap-y-2 font-semibold">
            {LINKS.map(({ to, label }) => (
              <li key={to}><Link to={to} className="hover:text-blue-600 transition-colors">{label}</Link></li>
            ))}
            <li>
              <a href="https://github.com/Harsh20056/ScamShield" target="_blank" rel="noopener noreferrer" className="hover:text-blue-600 transition-colors">
                GitHub
              </a>
            </li>
          </ul>

        </div>

        <p className="mt-8 pt-6 border-t border-slate-200 text-slate-500 text-[11px]">
          © 2026 ScamShield AI. Open source under the MIT License.
        </p>
      </div>
    </footer>
  );
}
