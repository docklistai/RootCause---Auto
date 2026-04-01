import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { Menu, Zap, Bell, Command } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { Sidebar } from './Sidebar';
import { CommandPalette, useCommandPalette } from '../ui/CommandPalette';
import { ToastContainer } from '../ui/Toast';
import { InstallPrompt } from '../ui/InstallPrompt';

export function Layout() {
  const { toggleSidebar, userName } = useAppStore();
  const location = useLocation();
  const navigate = useNavigate();
  const { open: cmdOpen, setOpen: setCmdOpen } = useCommandPalette();
  const isHome = location.pathname === '/';

  if (isHome) {
    return (
      <>
        <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
        <ToastContainer />
        <Outlet />
        <InstallPrompt />
      </>
    );
  }

  return (
    <div className="flex h-screen bg-[#09090c] overflow-hidden">
      <Sidebar />
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
      <ToastContainer />
      <InstallPrompt />

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0 lg:ml-64">
        {/* Top bar */}
        <header className="h-14 flex items-center gap-3 px-4 border-b border-slate-800/40 bg-[#09090c]/80 backdrop-blur-sm sticky top-0 z-20 flex-shrink-0">
          <button
            onClick={toggleSidebar}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="lg:hidden flex items-center gap-2">
            <div className="w-5 h-5 rounded bg-blue-600/20 border border-blue-500/30 flex items-center justify-center">
              <Zap className="w-2.5 h-2.5 text-blue-400" />
            </div>
            <span className="font-bold text-slate-100 text-sm">RootCause</span>
          </div>
          <div className="flex-1" />
          {/* Command palette trigger */}
          <button
            onClick={() => setCmdOpen(true)}
            className="hidden md:flex items-center gap-2 text-xs text-slate-600 hover:text-slate-400 px-3 py-1.5 rounded-lg border border-slate-800 hover:border-slate-700 transition-colors bg-slate-900/40"
          >
            <Command className="w-3 h-3" />
            <span>K</span>
          </button>
          <button onClick={() => navigate('/settings')} className="p-1.5 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-800/60 transition-colors">
            <Bell className="w-4 h-4" />
          </button>
          <div className="w-7 h-7 rounded-full bg-slate-700 flex items-center justify-center text-xs font-medium text-slate-300">
            {userName ? userName.charAt(0).toUpperCase() : '?'}
          </div>
        </header>

        {/* Page content with animated transitions */}
        <main className="flex-1 overflow-y-auto">
          <AnimatePresence mode="wait">
            <Outlet key={location.pathname} />
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
