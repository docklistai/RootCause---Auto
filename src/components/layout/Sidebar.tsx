import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { clsx } from 'clsx';
import {
  Activity, Car, BookOpen, Settings, Clock,
  X, Zap, ChevronRight, Cpu, ShieldCheck, Command
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { useSubscription } from '../../store/useSubscriptionStore';
import { ProBadge, UpgradeModal } from '../ui/ProGate';
import { useCommandPalette } from '../ui/CommandPalette';

const baseNavItems = [
  { to: '/diagnose', icon: Zap, label: 'New Diagnosis', primary: true },
  { to: '/obd', icon: Cpu, label: 'OBD Codes' },
  { to: '/second-opinion', icon: ShieldCheck, label: 'Second Opinion' },
  { to: '/cases', icon: Clock, label: 'Saved Cases' },
  { to: '/garage', icon: Car, label: 'My Garage' },
  { to: '/learn', icon: BookOpen, label: 'Learn' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export function Sidebar() {
  const { sidebarOpen, setSidebarOpen, activeSession, userName } = useAppStore();
  const { plan } = useSubscription();
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const navigate = useNavigate();
  const isPro = plan === 'pro';
  const { setOpen: setCmdOpen } = useCommandPalette();

  const navItems: Array<{ to: string; icon: React.ElementType; label: string; primary?: boolean; pulse?: boolean }> = activeSession
    ? [baseNavItems[0], { to: '/session', icon: Activity, label: 'Active Session', pulse: true }, ...baseNavItems.slice(1)]
    : baseNavItems;

  return (
    <>
      <UpgradeModal open={upgradeOpen} onClose={() => setUpgradeOpen(false)} />
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-30 lg:hidden backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={clsx(
        'fixed top-0 left-0 h-full w-64 z-40 flex flex-col',
        'bg-[#0a0c12] border-r border-slate-800/60',
        'transform transition-transform duration-300 ease-out',
        'lg:translate-x-0',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      )}>
        {/* Logo */}
        <div className="flex items-center justify-between h-16 px-5 border-b border-slate-800/40 flex-shrink-0">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5 group"
          >
            <div className="w-7 h-7 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center">
              <Zap className="w-3.5 h-3.5 text-blue-400" />
            </div>
            <span className="font-bold text-slate-100 tracking-tight text-sm">RootCause</span>
          </button>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 rounded text-slate-500 hover:text-slate-300 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {navItems.map(({ to, icon: Icon, label, primary, pulse }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => clsx(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group',
                isActive
                  ? primary
                    ? 'bg-blue-600/15 text-blue-400 border border-blue-500/20'
                    : pulse
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      : 'bg-slate-800/60 text-slate-100 border border-slate-700/30'
                  : primary
                    ? 'text-blue-400 hover:bg-blue-600/10 border border-transparent'
                    : pulse
                      ? 'text-emerald-400/70 hover:text-emerald-400 hover:bg-emerald-500/8 border border-transparent'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 border border-transparent'
              )}
            >
              <div className="relative flex-shrink-0">
                <Icon className="w-4 h-4" />
                {pulse && <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />}
              </div>
              <span className="flex-1">{label}</span>
              {primary && <ChevronRight className="w-3.5 h-3.5 opacity-60" />}
            </NavLink>
          ))}
          <button
            onClick={() => { setCmdOpen(true); setSidebarOpen(false); }}
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-slate-600 hover:text-slate-400 hover:bg-slate-800/40 transition-all w-full mt-1 border border-transparent"
          >
            <Command className="w-4 h-4 flex-shrink-0" />
            <span className="flex-1 text-left text-sm font-medium">Quick search</span>
            <kbd className="text-[10px] font-semibold text-slate-700 bg-slate-800/80 rounded px-1.5 py-0.5 border border-slate-700/40">⌘K</kbd>
          </button>
        </nav>

        {/* Bottom section */}
        <div className="p-3 border-t border-slate-800/40 space-y-2">
          {/* Upgrade prompt for free users */}
          {!isPro && (
            <button
              onClick={() => setUpgradeOpen(true)}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg border border-amber-500/20 bg-amber-500/5 hover:bg-amber-500/8 transition-colors group"
            >
              <Zap className="w-3.5 h-3.5 text-amber-500/70 fill-current group-hover:text-amber-400 transition-colors flex-shrink-0" />
              <div className="flex-1 text-left min-w-0">
                <p className="text-[11px] font-semibold text-amber-500/70 group-hover:text-amber-400 transition-colors">Unlock Pro features</p>
                <p className="text-[10px] text-slate-600 truncate">7-day free trial</p>
              </div>
              <ChevronRight className="w-3 h-3 text-amber-500/40 group-hover:text-amber-400 transition-colors flex-shrink-0" />
            </button>
          )}

          <div className="px-2 pt-1">
            <div className="flex items-center gap-2">
              <div className={clsx(
                'w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0',
                isPro ? 'bg-gradient-to-br from-amber-500/30 to-orange-500/20 border border-amber-500/30 text-amber-300' : 'bg-slate-700 text-slate-300'
              )}>
                {userName ? userName.charAt(0).toUpperCase() : '?'}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-xs font-medium text-slate-300 truncate">{userName || 'Set up profile'}</p>
                  {isPro && <ProBadge small />}
                </div>
                <p className="text-xs text-slate-600">{isPro ? 'Pro plan' : 'Free plan'}</p>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
