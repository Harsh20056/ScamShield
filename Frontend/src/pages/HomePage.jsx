import React from 'react';
import { Link } from 'react-router-dom';
import { Check, ArrowRight, BookOpen, Search, FileText, ShieldCheck, CheckCircle2 } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="space-y-16 py-12">
      
      {/* Hero Section */}
      <section className="text-center max-w-4xl mx-auto px-4 space-y-6">
        
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse" />
          Scam checker for job seekers
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold text-slate-900 tracking-tight leading-tight">
          Check a job offer before you trust it
        </h1>

        <p className="text-slate-600 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
          Paste a message, link, screenshot or PDF. ScamShield looks for the warning signs scammers leave behind and tells you what it found.
        </p>

        {/* CTA Buttons */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/scan"
            className="w-full sm:w-auto px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-xs transition-colors flex items-center justify-center gap-2"
          >
            Go to AI Scanner <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/guide"
            className="w-full sm:w-auto px-6 py-3 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-sm shadow-2xs transition-colors flex items-center justify-center gap-2"
          >
            Read the Guide <BookOpen className="w-4 h-4 text-slate-400" />
          </Link>
        </div>

        {/* Trust Badges */}
        <div className="pt-6 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-500 font-medium">
          <span className="flex items-center gap-1.5"><Check className="w-4 h-4 text-emerald-600" /> No Account Needed</span>
          <span className="flex items-center gap-1.5"><Check className="w-4 h-4 text-emerald-600" /> Text, links, images and PDFs</span>
        </div>

      </section>

      {/* Enterprise Defense Section */}
      <section className="max-w-6xl mx-auto px-4">
        <div className="text-center max-w-xl mx-auto mb-10 space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600">What it checks</span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Two checks on everything you paste
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            An AI model reads the content, and a separate set of fixed rules looks for known scam patterns.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          <div className="ent-card p-6 space-y-4">
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Search className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Messages and links</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Checks job offers, emails and chat messages for the ways scammers usually ask for money, passwords or personal details.
            </p>
            <ul className="space-y-1.5 text-xs text-slate-600 font-medium pt-2 border-t border-slate-100">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-blue-600" /> Lookalike and shortened links</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-blue-600" /> Requests for fees or deposits</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-blue-600" /> Requests for OTPs, IDs or bank details</li>
            </ul>
          </div>

          <div className="ent-card p-6 space-y-4">
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Screenshots and PDFs</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Reads the text in offer letters, contracts and chat screenshots, then applies the same checks to it.
            </p>
            <ul className="space-y-1.5 text-xs text-slate-600 font-medium pt-2 border-t border-slate-100">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-blue-600" /> PDF, PNG, JPG and WEBP files</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-blue-600" /> Fake cheque and equipment scams</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-blue-600" /> Files up to 10 MB</li>
            </ul>
          </div>

          <div className="ent-card p-6 space-y-4">
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Clear reasons</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Shows the exact words that caused each warning, so you can judge the result yourself.
            </p>
            <ul className="space-y-1.5 text-xs text-slate-600 font-medium pt-2 border-t border-slate-100">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-blue-600" /> Quotes from the message</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-blue-600" /> Suggested next steps</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-blue-600" /> Says so when it cannot tell</li>
            </ul>
          </div>

        </div>
      </section>

      {/* How it works */}
      <section className="max-w-6xl mx-auto px-4">
        <div className="text-center max-w-xl mx-auto mb-10 space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600">How it works</span>
          <h2 className="text-2xl font-extrabold text-slate-900">
            From message to verdict in three steps
          </h2>
          <p className="text-xs text-slate-600">
            Any warning sign rules out a clean result.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="ent-card p-6 space-y-2">
            <span className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 font-extrabold text-xs flex items-center justify-center">1</span>
            <h4 className="text-sm font-bold text-slate-900">Paste or upload</h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              Add the message, link or file you are unsure about. Remove your own ID and bank details first.
            </p>
          </div>

          <div className="ent-card p-6 space-y-2">
            <span className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 font-extrabold text-xs flex items-center justify-center">2</span>
            <h4 className="text-sm font-bold text-slate-900">Two separate checks</h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              The AI and the fixed rules each look for warning signs, so a scam has to get past both.
            </p>
          </div>

          <div className="ent-card p-6 space-y-2">
            <span className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 font-extrabold text-xs flex items-center justify-center">3</span>
            <h4 className="text-sm font-bold text-slate-900">Read the result</h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              See the verdict, the reasons for it and what to do next.
            </p>
          </div>
        </div>
      </section>

      {/* Bottom CTA Card */}
      <section className="max-w-4xl mx-auto px-4">
        <div className="ent-card p-10 text-center space-y-4 bg-gradient-to-b from-white to-slate-50 border border-slate-200">
          <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold uppercase tracking-wider">
            Before you reply
          </span>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Not sure about an offer?</h3>
          <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
            Scan it first. No tool catches every scam, so always confirm with the company through its official website.
          </p>

          <div className="pt-2 flex justify-center gap-3">
            <Link
              to="/scan"
              className="px-6 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5"
            >
              Go to AI Scanner <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              to="/guide"
              className="px-6 py-2.5 rounded-lg bg-white border border-slate-200 text-slate-700 font-bold text-xs shadow-2xs hover:bg-slate-50 transition-colors flex items-center gap-1.5"
            >
              Read the Guide <BookOpen className="w-3.5 h-3.5 text-slate-400" />
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
