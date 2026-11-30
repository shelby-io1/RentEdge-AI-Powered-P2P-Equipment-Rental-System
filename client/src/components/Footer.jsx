import React from 'react';
import { useLocation } from 'react-router-dom';
import { Zap, ShieldCheck, HeartHandshake, Sparkles } from 'lucide-react';

const Footer = () => {
  const location = useLocation();
  if (['/admin', '/admin-login', '/messages'].includes(location.pathname)) {
    return null;
  }

  return (
    <footer className="bg-white border-t border-gray-200 mt-16 text-xs text-gray-500 py-8 px-4 lg:px-8">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
        
        <div className="flex flex-wrap items-center justify-center gap-2 font-bold text-sm text-gray-900">
          <div className="w-6 h-6 rounded bg-gray-900 text-white flex items-center justify-center">
            <Zap className="w-3 h-3 fill-white" />
          </div>
          <span>RentEdge</span>
          <span className="text-gray-400 font-normal hidden sm:inline">| Pakistan's 1st P2P Equipment Rental Platform</span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          <span className="flex items-center gap-1"><ShieldCheck className="w-4 h-4 text-emerald-600" /> Escrow Protected</span>
          <span className="flex items-center gap-1"><Sparkles className="w-4 h-4 text-amber-500" /> AI Recommendations</span>
          <span className="flex items-center gap-1"><HeartHandshake className="w-4 h-4 text-indigo-600" /> Verified Ratings</span>
        </div>

        <p className="text-center md:text-right">© 2026 RentEdge. COMSATS University Islamabad (Attock Campus) FYP.</p>
      </div>
    </footer>
  );
};

export default Footer;
