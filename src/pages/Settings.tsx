import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  User, Bell, Moon, Globe, Download, Upload, Trash2, Shield,
  ChevronRight, Mail, Car, Zap, Check
} from 'lucide-react';
import { clsx } from 'clsx';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { PageTransition } from '../components/ui/PageTransition';
import { toast } from '../components/ui/Toast';
import { PricingSection, ProBadge, LockedButton } from '../components/ui/ProGate';
import { useSubscription } from '../store/useSubscriptionStore';
import { useAppStore } from '../store/useAppStore';
import type { Vehicle, DiagnosticCase } from '../types';
import { usePageTitle } from '../lib/usePageTitle';
import { apiClient } from '../lib/api';
import type { StoredCaseRecord, StoredVehicleRecord } from '../../shared/contracts';

function SettingRow({ icon: Icon, label, desc, children, last = false }: {
  icon: React.ElementType, label: string, desc?: string, children?: React.ReactNode, last?: boolean
}) {
  return (
    <div className={clsx('flex items-center gap-4 py-4', !last && 'border-b border-slate-800/40')}>
      <div className="w-8 h-8 rounded-lg bg-slate-800/60 border border-slate-700/40 flex items-center justify-center flex-shrink-0">
        <Icon className="w-4 h-4 text-slate-400" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-200">{label}</p>
        {desc && <p className="text-xs text-slate-500 mt-0.5">{desc}</p>}
      </div>
      {children}
    </div>
  );
}

function Toggle({ value, onChange }: { value: boolean, onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!value)}
      className={clsx('relative w-11 h-6 rounded-full transition-colors duration-200 flex-shrink-0', value ? 'bg-blue-600' : 'bg-slate-700')}
    >
      <motion.div
        layout
        transition={{ type: 'spring', stiffness: 500, damping: 35 }}
        className={clsx('absolute top-0.5 w-5 h-5 bg-white rounded-full shadow', value ? 'left-5' : 'left-0.5')}
      />
    </button>
  );
}

export function Settings() {
  usePageTitle('Settings — RootCause');
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState(() => {
    try { return JSON.parse(localStorage.getItem('rc_notifications') || 'null') || { caseUpdates: true, tips: false, emails: false }; }
    catch { return { caseUpdates: true, tips: false, emails: false }; }
  });
  const [units, setUnits] = useState<'miles' | 'km'>(() =>
    (localStorage.getItem('rc_units') as 'miles' | 'km') || 'miles'
  );
  const [confirmDelete, setConfirmDelete] = useState(false);
  const { plan } = useSubscription();
  const isPro = plan === 'pro';
  const { appUserId, userName, userEmail, setUserProfile, clearCases, setCases, setVehicles, vehicles, cases, addCase } = useAppStore();

  // Profile editing
  const [editingProfile, setEditingProfile] = useState(false);
  const [nameInput, setNameInput] = useState(userName);
  const [emailInput, setEmailInput] = useState(userEmail);

  const exportCases = () => {
    if (!cases.length) { toast.error('No cases to export'); return; }
    const headers = ['Date', 'Title', 'Vehicle', 'Status', 'Urgency', 'Top Hypothesis', 'Confidence', 'Warning Lights', 'Fix Applied'];
    const rows = cases.map(c => [
      new Date(c.createdAt).toLocaleDateString('en-GB'),
      `"${c.title.replace(/"/g, '""')}"`,
      `"${[c.vehicle?.year, c.vehicle?.make, c.vehicle?.model].filter(Boolean).join(' ')}"`,
      c.status,
      c.urgency || '',
      `"${c.hypotheses[0]?.causeName || ''}"`,
      c.hypotheses[0]?.confidenceScore ?? '',
      `"${c.warningLights.join(', ')}"`,
      `"${c.outcome?.fixDescription || ''}"`,
    ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rootcause-cases-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Exported', `${cases.length} case${cases.length !== 1 ? 's' : ''} downloaded as CSV`);
  };

  const exportData = () => {
    const data = {
      version: 1,
      exportedAt: new Date().toISOString(),
      vehicles,
      cases,
      profile: { userName, userEmail },
      settings: {
        units: localStorage.getItem('rc_units') || 'miles',
        notifications: JSON.parse(localStorage.getItem('rc_notifications') || 'null'),
      },
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rootcause-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Backup downloaded', `${vehicles.length} vehicles, ${cases.length} cases exported`);
  };

  const importData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target?.result as string);
        if (!data.version || !Array.isArray(data.vehicles) || !Array.isArray(data.cases)) {
          toast.error('Invalid backup file', 'This file does not appear to be a RootCause backup');
          return;
        }
        const importedVehicles = (data.vehicles as Vehicle[]).map((vehicle) => ({
          ...vehicle,
          userId: appUserId,
        }));
        const importedCases = (data.cases as DiagnosticCase[]).map((diagnosticCase) => ({
          ...diagnosticCase,
          userId: appUserId,
          vehicle: diagnosticCase.vehicle
            ? { ...diagnosticCase.vehicle, userId: appUserId }
            : diagnosticCase.vehicle,
        }));
        setVehicles(importedVehicles);

        // Restore cases: clear existing, then add all from backup
        clearCases();
        importedCases.forEach((c: DiagnosticCase) => addCase(c));
        void (async () => {
          try {
            await apiClient.clearVehicles();
            for (const record of importedVehicles as StoredVehicleRecord[]) {
              await apiClient.saveVehicle(record);
            }
            await apiClient.clearCases();
            for (const record of importedCases as StoredCaseRecord[]) {
              await apiClient.saveCase(record);
            }
          } catch {
            // local import remains available even if backend sync fails
          }
        })();
        if (data.profile) {
          setUserProfile(data.profile.userName || '', data.profile.userEmail || '');
        }
        if (data.settings?.units) localStorage.setItem('rc_units', data.settings.units);
        if (data.settings?.notifications) localStorage.setItem('rc_notifications', JSON.stringify(data.settings.notifications));
        toast.success('Backup restored', `${data.vehicles.length} vehicles, ${data.cases.length} cases imported`);
      } catch {
        toast.error('Import failed', 'Could not read the backup file');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const saveProfile = () => {
    setUserProfile(nameInput.trim(), emailInput.trim());
    setEditingProfile(false);
    toast.success('Profile updated');
  };

  const [apiStatusLoading, setApiStatusLoading] = useState(true);
  const [apiReachable, setApiReachable] = useState<boolean | null>(null);
  const [aiConfigured, setAiConfigured] = useState(false);
  const [aiProvider, setAiProvider] = useState<'anthropic' | 'mock'>('mock');

  const refreshApiStatus = async () => {
    setApiStatusLoading(true);
    try {
      const bootstrap = await apiClient.getBootstrap();
      setApiReachable(true);
      setAiConfigured(bootstrap.ai.configured);
      setAiProvider(bootstrap.ai.provider);
    } catch {
      setApiReachable(false);
      setAiConfigured(false);
      setAiProvider('mock');
    } finally {
      setApiStatusLoading(false);
    }
  };

  useEffect(() => {
    void refreshApiStatus();
  }, []);

  return (
    <PageTransition>
      <div className="max-w-2xl mx-auto px-4 py-8">
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <p className="text-blue-400 text-xs font-medium uppercase tracking-wider mb-2">Account</p>
          <h1 className="text-2xl font-bold text-slate-100 mb-1">Settings</h1>
          <p className="text-slate-400 text-sm">Manage your account and preferences</p>
        </motion.div>

        <div className="space-y-4">
          {/* Subscription */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.03 }}
            className="rounded-2xl bg-slate-900/60 border border-slate-800/40 overflow-hidden">
            <div className="flex items-center gap-2 px-5 pt-5 pb-3">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Subscription</p>
              {isPro && <ProBadge small />}
            </div>
            <div className="px-5 pb-5">
              <PricingSection />
            </div>
          </motion.div>

          {/* Profile */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
            className="rounded-2xl bg-slate-900/60 border border-slate-800/40 overflow-hidden">
            <div className="flex items-center justify-between px-5 pt-5 pb-2">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Profile</p>
              {!editingProfile && (
                <button
                  onClick={() => { setNameInput(userName); setEmailInput(userEmail); setEditingProfile(true); }}
                  className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
                >
                  Edit
                </button>
              )}
            </div>
            <div className="px-5 pb-5">
              {editingProfile ? (
                <div className="space-y-3 py-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1.5">Name</label>
                    <input
                      value={nameInput}
                      onChange={e => setNameInput(e.target.value)}
                      placeholder="Your name"
                      className="w-full bg-slate-800/60 border border-slate-700/60 text-slate-200 rounded-xl px-3 py-2.5 text-sm placeholder-slate-600 focus:border-blue-500/60 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1.5">Email</label>
                    <input
                      value={emailInput}
                      onChange={e => setEmailInput(e.target.value)}
                      placeholder="your@email.com"
                      type="email"
                      className="w-full bg-slate-800/60 border border-slate-700/60 text-slate-200 rounded-xl px-3 py-2.5 text-sm placeholder-slate-600 focus:border-blue-500/60 focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button onClick={() => setEditingProfile(false)} className="text-xs text-slate-500 hover:text-slate-300 transition-colors px-2 py-1">
                      Cancel
                    </button>
                    <Button size="sm" onClick={saveProfile} icon={<Check className="w-3.5 h-3.5" />}>Save</Button>
                  </div>
                </div>
              ) : (
                <>
                  <SettingRow icon={User} label="Name" desc={userName || 'Not set'} />
                  <SettingRow icon={Mail} label="Email" desc={userEmail || 'Not set'} />
                  <SettingRow icon={Car} label="Vehicles" desc={isPro ? 'Unlimited vehicles (Pro)' : `${vehicles.length} vehicle${vehicles.length !== 1 ? 's' : ''} (Free: 1 max)`} last>
                    <Button variant="ghost" size="sm" onClick={() => navigate('/garage')} iconRight={<ChevronRight className="w-3.5 h-3.5" />}>Manage</Button>
                  </SettingRow>
                </>
              )}
            </div>
          </motion.div>

          {/* AI Backend */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}
            className="rounded-2xl bg-slate-900/60 border border-slate-800/40 overflow-hidden">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 pt-5 pb-2">AI Backend</p>
            <div className="px-5 pb-5 space-y-3">
              <p className="text-xs text-slate-500">
                RootCause now runs AI through the backend API. Browser-stored provider keys are no longer part of the runtime path.
              </p>
              <div className="rounded-xl bg-slate-800/40 border border-slate-700/40 p-4 space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-slate-200">API base URL</p>
                    <p className="text-xs text-slate-500 font-mono break-all">{apiClient.baseUrl}</p>
                  </div>
                  <Button size="sm" variant="secondary" onClick={() => void refreshApiStatus()}>
                    {apiStatusLoading ? 'Checking...' : 'Refresh'}
                  </Button>
                </div>
                <div className={clsx(
                  'w-1.5 h-1.5 rounded-full transition-colors',
                  apiReachable === true && aiConfigured ? 'bg-emerald-400' :
                  apiReachable === true ? 'bg-amber-400' :
                  apiReachable === false ? 'bg-red-400' : 'bg-slate-600'
                )} />
                <p className={clsx(
                  'text-xs',
                  apiReachable === true && aiConfigured ? 'text-emerald-500' :
                  apiReachable === true ? 'text-amber-400' :
                  apiReachable === false ? 'text-red-400' : 'text-slate-600'
                )}>
                  {apiStatusLoading
                    ? 'Checking backend status...'
                    : apiReachable === false
                    ? 'RootCause API is unreachable. The app will fall back to local demo behavior.'
                    : aiConfigured
                    ? `Backend reachable — live AI active via ${aiProvider}.`
                    : 'Backend reachable, but no provider key is configured on the server yet. Mock AI responses will be used.'}
                </p>
                <p className="text-xs text-slate-600">
                  Server operators should set `ANTHROPIC_API_KEY` on the API process instead of exposing provider keys to the browser.
                </p>
              </div>
            </div>
          </motion.div>

          {/* Preferences */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="rounded-2xl bg-slate-900/60 border border-slate-800/40 overflow-hidden">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 pt-5 pb-2">Preferences</p>
            <div className="px-5 pb-5">
              <SettingRow icon={Moon} label="Dark Mode" desc="Always on — optimal for diagnostic interface">
                <Badge variant="success" size="sm">Active</Badge>
              </SettingRow>
              <SettingRow icon={Globe} label="Distance Units" last>
                <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-800 border border-slate-700/40">
                  {(['miles', 'km'] as const).map(u => (
                    <button key={u} onClick={() => { setUnits(u); localStorage.setItem('rc_units', u); }}
                      className={clsx('px-3 py-1 rounded text-xs font-medium transition-colors', units === u ? 'bg-slate-600 text-slate-100' : 'text-slate-500 hover:text-slate-300')}>
                      {u}
                    </button>
                  ))}
                </div>
              </SettingRow>
            </div>
          </motion.div>

          {/* Notifications */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
            className="rounded-2xl bg-slate-900/60 border border-slate-800/40 overflow-hidden">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 pt-5 pb-2">Notifications</p>
            <div className="px-5 pb-5">
              <SettingRow icon={Bell} label="Case reminders" desc="Remind you about unresolved cases when you open the app">
                <Toggle value={notifications.caseUpdates} onChange={v => { const n = { ...notifications, caseUpdates: v }; setNotifications(n); localStorage.setItem('rc_notifications', JSON.stringify(n)); toast.info(v ? 'Reminders on' : 'Reminders off'); }} />
              </SettingRow>
              <SettingRow icon={Bell} label="Diagnostic tips" desc="In-app tips based on your vehicle types">
                <Toggle value={notifications.tips} onChange={v => { const n = { ...notifications, tips: v }; setNotifications(n); localStorage.setItem('rc_notifications', JSON.stringify(n)); }} />
              </SettingRow>
              <SettingRow icon={Mail} label="Email notifications" desc="Coming soon — requires account sign-in" last>
                <Toggle value={notifications.emails} onChange={v => { const n = { ...notifications, emails: v }; setNotifications(n); localStorage.setItem('rc_notifications', JSON.stringify(n)); }} />
              </SettingRow>
            </div>
          </motion.div>

          {/* Data */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="rounded-2xl bg-slate-900/60 border border-slate-800/40 overflow-hidden">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 pt-5 pb-2">Data</p>
            <div className="px-5 pb-5">
              <SettingRow icon={Download} label="Export case history" desc="Download all your cases as a CSV spreadsheet">
                {isPro
                  ? <Button variant="secondary" size="sm" icon={<Download className="w-3.5 h-3.5" />} onClick={exportCases}>Export CSV</Button>
                  : <LockedButton feature="Export Case History" label="Export" icon={<Download className="w-3.5 h-3.5" />} />
                }
              </SettingRow>
              <SettingRow icon={Shield} label="Privacy settings" desc="Data is stored in the app and can sync with the RootCause API when available" last>
                <Badge variant="success" size="sm">App + API</Badge>
              </SettingRow>
            </div>
          </motion.div>

          {/* Backup & Restore */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.22 }}
            className="rounded-2xl bg-slate-900/60 border border-slate-800/40 overflow-hidden">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 pt-5 pb-2">Backup & Restore</p>
            <div className="px-5 pb-5">
              <SettingRow icon={Download} label="Export all data" desc="Download vehicles, cases and settings as JSON">
                <Button variant="secondary" size="sm" icon={<Download className="w-3.5 h-3.5" />} onClick={exportData}>
                  Export
                </Button>
              </SettingRow>
              <SettingRow icon={Upload} label="Restore from backup" desc="Import a previously exported JSON backup" last>
                <>
                  <input
                    type="file"
                    accept=".json"
                    id="import-input"
                    className="hidden"
                    onChange={importData}
                  />
                  <Button variant="secondary" size="sm" icon={<Upload className="w-3.5 h-3.5" />}
                    onClick={() => document.getElementById('import-input')?.click()}>
                    Import
                  </Button>
                </>
              </SettingRow>
            </div>
          </motion.div>

          {/* Danger zone */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
            className="rounded-2xl bg-slate-900/60 border border-red-500/15 overflow-hidden">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 pt-5 pb-2">Danger Zone</p>
            <div className="px-5 pb-5">
              <SettingRow icon={Trash2} label="Delete case history" desc="Permanently removes all saved diagnoses" last>
                {confirmDelete ? (
                  <div className="flex items-center gap-2">
                    <button onClick={() => setConfirmDelete(false)} className="text-xs text-slate-500 hover:text-slate-300 transition-colors px-2 py-1">Cancel</button>
                    <Button variant="danger" size="sm" icon={<Trash2 className="w-3.5 h-3.5" />} onClick={() => {
                      clearCases();
                      setCases([]);
                      void apiClient.clearCases().catch(() => {});
                      toast.success('History cleared', 'All saved cases have been removed');
                      setConfirmDelete(false);
                    }}>Confirm Delete</Button>
                  </div>
                ) : (
                  <Button variant="danger" size="sm" onClick={() => setConfirmDelete(true)}>Delete All</Button>
                )}
              </SettingRow>
            </div>
          </motion.div>

          <div className="flex items-center justify-center gap-1.5 pb-4">
            <span className="text-xs text-slate-700">RootCause v2.0</span>
            <span className="text-slate-800">·</span>
            {isPro ? (
              <span className="flex items-center gap-1 text-xs text-amber-600">
                <Zap className="w-2.5 h-2.5 fill-current" /> Pro
              </span>
            ) : (
              <span className="text-xs text-slate-700">Free Plan</span>
            )}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
