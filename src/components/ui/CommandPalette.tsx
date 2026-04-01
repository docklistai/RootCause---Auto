import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { clsx } from 'clsx';
import {
  Search, Zap, Car, Clock, BookOpen, Settings,
  Activity, FileText, ChevronRight, Command, Cpu, ShieldCheck
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';

interface CommandItem {
  id: string;
  label: string;
  description?: string;
  icon: React.ElementType;
  action: () => void;
  keywords?: string[];
  category?: 'nav' | 'case' | 'vehicle';
}

export function useCommandPalette() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function handler(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setOpen(o => !o);
      }
      if (e.key === 'Escape') setOpen(false);
    }
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  return { open, setOpen };
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

function CommandRow({ cmd, active, onHover }: { cmd: CommandItem; active: boolean; onHover: () => void }) {
  const Icon = cmd.icon;
  return (
    <button
      onClick={cmd.action}
      onMouseEnter={onHover}
      className={clsx(
        'w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors',
        active ? 'bg-blue-600/15' : 'hover:bg-slate-800/40'
      )}
    >
      <div className={clsx(
        'w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 border',
        active ? 'bg-blue-500/15 border-blue-500/25 text-blue-400' : 'bg-slate-800/60 border-slate-700/40 text-slate-500'
      )}>
        <Icon className="w-3.5 h-3.5" />
      </div>
      <div className="flex-1 min-w-0">
        <p className={clsx('text-sm font-medium', active ? 'text-slate-100' : 'text-slate-300')}>{cmd.label}</p>
        {cmd.description && <p className="text-xs text-slate-600 truncate">{cmd.description}</p>}
      </div>
      {active && <ChevronRight className="w-3.5 h-3.5 text-slate-600 flex-shrink-0" />}
    </button>
  );
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const navigate = useNavigate();
  const { activeSession, cases, vehicles, setSelectedCase } = useAppStore();
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const go = (path: string) => { navigate(path); onClose(); setQuery(''); };

  const navCommands: CommandItem[] = [
    { id: 'new', label: 'New Diagnosis', description: 'Start diagnosing a vehicle fault', icon: Zap, action: () => go('/diagnose'), keywords: ['start', 'diagnose', 'new'], category: 'nav' },
    ...(activeSession ? [{ id: 'session', label: 'Active Session', description: 'Continue current diagnostic session', icon: Activity, action: () => go('/session'), keywords: ['session', 'continue', 'active'], category: 'nav' as const }] : []),
    { id: 'obd', label: 'OBD Code Lookup', description: 'Interpret fault codes with AI context', icon: Cpu, action: () => go('/obd'), keywords: ['obd', 'codes', 'fault', 'p0', 'dtc'], category: 'nav' },
    { id: 'second-opinion', label: 'Second Opinion', description: 'Evaluate a mechanic\'s diagnosis and quote', icon: ShieldCheck, action: () => go('/second-opinion'), keywords: ['second opinion', 'mechanic', 'quote', 'verify'], category: 'nav' },
    { id: 'report', label: 'View Latest Report', description: 'See the current diagnostic intelligence report', icon: FileText, action: () => go('/report'), keywords: ['report', 'results', 'diagnosis'], category: 'nav' },
    { id: 'cases', label: 'Saved Cases', description: 'Browse your case history', icon: Clock, action: () => go('/cases'), keywords: ['cases', 'history', 'saved'], category: 'nav' },
    { id: 'garage', label: 'My Garage', description: 'Manage saved vehicles', icon: Car, action: () => go('/garage'), keywords: ['garage', 'vehicle', 'car'], category: 'nav' },
    { id: 'learn', label: 'Learn — Fault Types', description: 'Browse common car fault guides', icon: BookOpen, action: () => go('/learn'), keywords: ['learn', 'guide', 'fault'], category: 'nav' },
    { id: 'settings', label: 'Settings', description: 'Account and preferences', icon: Settings, action: () => go('/settings'), keywords: ['settings', 'account', 'preferences'], category: 'nav' },
  ];

  const caseCommands: CommandItem[] = cases.slice(0, 8).map(c => ({
    id: `case_${c.id}`,
    label: c.title,
    description: [c.vehicle?.year, c.vehicle?.make, c.vehicle?.model].filter(Boolean).join(' ')
      + (c.hypotheses[0] ? ` · ${c.hypotheses[0].causeName}` : ''),
    icon: FileText,
    action: () => { setSelectedCase(c); navigate('/report'); onClose(); setQuery(''); },
    keywords: [c.vehicle?.make || '', c.vehicle?.model || '', c.hypotheses[0]?.causeName || '', c.title, c.urgency],
    category: 'case' as const,
  }));

  const vehicleCommands: CommandItem[] = vehicles.map(v => ({
    id: `vehicle_${v.id}`,
    label: `${v.year} ${v.make} ${v.model}${v.nickname ? ` · "${v.nickname}"` : ''}`,
    description: `${v.fuelType.charAt(0).toUpperCase() + v.fuelType.slice(1)} · ${v.mileage.toLocaleString()} mi`,
    icon: Car,
    action: () => { navigate('/garage'); onClose(); setQuery(''); },
    keywords: [v.make, v.model, v.year.toString(), v.nickname || '', v.fuelType],
    category: 'vehicle' as const,
  }));

  const allItems = [...navCommands, ...caseCommands, ...vehicleCommands];

  const filtered = query
    ? allItems.filter(c => {
        const q = query.toLowerCase();
        return (
          c.label.toLowerCase().includes(q) ||
          c.description?.toLowerCase().includes(q) ||
          c.keywords?.some(k => k.toLowerCase().includes(q))
        );
      })
    : [...navCommands, ...caseCommands.slice(0, 3), ...vehicleCommands.slice(0, 3)];

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
    }
  }, [open]);

  useEffect(() => {
    function handler(e: KeyboardEvent) {
      if (!open) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); setActiveIdx(i => Math.min(i + 1, filtered.length - 1)); }
      if (e.key === 'ArrowUp') { e.preventDefault(); setActiveIdx(i => Math.max(i - 1, 0)); }
      if (e.key === 'Enter' && filtered[activeIdx]) { filtered[activeIdx].action(); }
    }
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, filtered, activeIdx]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 bg-black/60 z-[90] backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ type: 'spring', stiffness: 500, damping: 35 }}
            className="fixed top-20 left-1/2 -translate-x-1/2 z-[91] w-full max-w-lg px-4"
          >
            <div className="bg-[#0e1015] border border-slate-700/60 rounded-2xl shadow-2xl shadow-black/60 overflow-hidden">
              {/* Search input */}
              <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-800/60">
                <Search className="w-4 h-4 text-slate-500 flex-shrink-0" />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Search pages, cases, vehicles..."
                  className="flex-1 bg-transparent text-slate-100 text-sm placeholder-slate-600 outline-none"
                />
                <div className="flex items-center gap-1 flex-shrink-0">
                  <kbd className="px-1.5 py-0.5 text-xs text-slate-600 bg-slate-800 rounded border border-slate-700">ESC</kbd>
                </div>
              </div>

              {/* Results */}
              <div className="py-2 max-h-80 overflow-y-auto">
                {filtered.length === 0 ? (
                  <p className="text-sm text-slate-600 text-center py-6">No results for "{query}"</p>
                ) : query ? (
                  /* Flat filtered results when searching */
                  filtered.map((cmd, i) => (
                    <CommandRow key={cmd.id} cmd={cmd} active={activeIdx === i} onHover={() => setActiveIdx(i)} />
                  ))
                ) : (
                  /* Sectioned view when no query */
                  <>
                    <p className="text-xs font-medium text-slate-600 uppercase tracking-wider px-4 pb-1 pt-1">Navigation</p>
                    {navCommands.map((cmd, i) => (
                      <CommandRow key={cmd.id} cmd={cmd} active={activeIdx === i} onHover={() => setActiveIdx(i)} />
                    ))}
                    {caseCommands.slice(0, 3).length > 0 && (
                      <>
                        <div className="border-t border-slate-800/40 mt-1 pt-1">
                          <p className="text-xs font-medium text-slate-600 uppercase tracking-wider px-4 pb-1 pt-1">Recent Cases</p>
                        </div>
                        {caseCommands.slice(0, 3).map((cmd, i) => (
                          <CommandRow key={cmd.id} cmd={cmd} active={activeIdx === navCommands.length + i} onHover={() => setActiveIdx(navCommands.length + i)} />
                        ))}
                      </>
                    )}
                    {vehicleCommands.slice(0, 3).length > 0 && (
                      <>
                        <div className="border-t border-slate-800/40 mt-1 pt-1">
                          <p className="text-xs font-medium text-slate-600 uppercase tracking-wider px-4 pb-1 pt-1">Vehicles</p>
                        </div>
                        {vehicleCommands.slice(0, 3).map((cmd, i) => (
                          <CommandRow key={cmd.id} cmd={cmd} active={activeIdx === navCommands.length + caseCommands.slice(0, 3).length + i} onHover={() => setActiveIdx(navCommands.length + caseCommands.slice(0, 3).length + i)} />
                        ))}
                      </>
                    )}
                  </>
                )}
              </div>

              {/* Footer */}
              <div className="flex items-center gap-3 px-4 py-2 border-t border-slate-800/40 text-xs text-slate-700">
                <span className="flex items-center gap-1"><kbd className="px-1 bg-slate-800 rounded border border-slate-700 text-slate-600">↑↓</kbd> navigate</span>
                <span className="flex items-center gap-1"><kbd className="px-1 bg-slate-800 rounded border border-slate-700 text-slate-600">↵</kbd> open</span>
                <span className="flex items-center gap-1 ml-auto">
                  <Command className="w-3 h-3" />K to toggle
                </span>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
