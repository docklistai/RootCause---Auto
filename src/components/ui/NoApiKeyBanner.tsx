import { useNavigate } from 'react-router-dom';
import { Key, ArrowRight } from 'lucide-react';

interface NoApiKeyBannerProps {
  context?: string;
  compact?: boolean;
}

export function NoApiKeyBanner({ context = 'AI analysis', compact = false }: NoApiKeyBannerProps) {
  const navigate = useNavigate();

  if (compact) {
    return (
      <div className="flex items-center gap-3 p-3 rounded-xl border border-amber-500/20 bg-amber-500/5">
        <Key className="w-4 h-4 text-amber-400 flex-shrink-0" />
        <p className="text-xs text-slate-400 flex-1">
          Connect the RootCause backend to enable {context}.
        </p>
        <button
          onClick={() => navigate('/settings')}
          className="flex items-center gap-1 text-xs font-medium text-amber-400 hover:text-amber-300 transition-colors flex-shrink-0"
        >
          Add key <ArrowRight className="w-3 h-3" />
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-8 text-center space-y-4">
      <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center mx-auto">
        <Key className="w-7 h-7 text-amber-400" />
      </div>
      <div>
        <h3 className="font-semibold text-slate-100 text-lg mb-2">Backend required</h3>
        <p className="text-sm text-slate-400 max-w-xs mx-auto leading-relaxed">
          RootCause uses the backend API for {context}. Configure the server-side provider and verify backend connectivity in Settings.
        </p>
      </div>
      <button
        onClick={() => navigate('/settings')}
        className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm px-5 py-2.5 rounded-xl transition-colors shadow-lg shadow-amber-500/20"
      >
        <Key className="w-4 h-4" />
        Open Settings
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
}
