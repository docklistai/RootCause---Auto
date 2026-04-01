interface LoadingStateProps {
  messages?: string[];
  title?: string;
}

const defaultMessages = [
  'Mapping symptom pattern...',
  'Identifying likely systems...',
  'Ranking hypotheses...',
  'Refining fault path...',
  'Calculating confidence scores...',
];

export function DiagnosticLoader({ messages = defaultMessages, title = 'Analysing your case' }: LoadingStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-8">
      <div className="relative w-20 h-20">
        <div className="absolute inset-0 rounded-full border border-blue-500/20" />
        <div className="absolute inset-0 rounded-full border-t-2 border-blue-500 animate-spin" />
        <div className="absolute inset-3 rounded-full border border-blue-500/10" />
        <div className="absolute inset-3 rounded-full border-t border-blue-400/50 animate-spin" style={{ animationDuration: '1.5s', animationDirection: 'reverse' }} />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
        </div>
      </div>
      <div className="text-center space-y-2">
        <p className="text-slate-200 font-medium">{title}</p>
        <div className="flex flex-col gap-1 items-center">
          {messages.slice(0, 3).map((msg, i) => (
            <p
              key={msg}
              className="text-xs text-slate-500 animate-fade-in"
              style={{ animationDelay: `${i * 0.4}s` }}
            >
              {msg}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="bg-slate-900/40 border border-slate-800/40 rounded-xl p-5 space-y-3 animate-pulse">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-slate-800 rounded-lg" />
        <div className="flex-1 space-y-2">
          <div className="h-4 bg-slate-800 rounded w-3/4" />
          <div className="h-3 bg-slate-800/60 rounded w-1/2" />
        </div>
      </div>
      <div className="space-y-2">
        <div className="h-3 bg-slate-800/60 rounded" />
        <div className="h-3 bg-slate-800/60 rounded w-5/6" />
      </div>
    </div>
  );
}

export function InlineLoader({ text }: { text?: string }) {
  return (
    <div className="flex items-center gap-2 text-slate-400 text-sm">
      <svg className="w-4 h-4 animate-spin text-blue-500" viewBox="0 0 24 24" fill="none">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
      </svg>
      {text && <span>{text}</span>}
    </div>
  );
}
