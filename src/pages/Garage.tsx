import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useInView } from 'framer-motion';
import { clsx } from 'clsx';
import {
  Car, Plus, ChevronRight, Fuel, Settings, FileText,
  Activity, Gauge, X, Check, Trash2
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { PageTransition } from '../components/ui/PageTransition';
import { toast } from '../components/ui/Toast';
import { useAppStore } from '../store/useAppStore';
import type { Vehicle } from '../types';
import { usePlan } from '../store/useSubscriptionStore';
import { LockedButton, ProBadge } from '../components/ui/ProGate';
import { usePageTitle } from '../lib/usePageTitle';
import { apiClient } from '../lib/api';
import type { StoredVehicleRecord } from '../../shared/contracts';

const fuelColors: Record<string, string> = {
  petrol: 'text-green-400 bg-green-500/10 border-green-500/20',
  diesel: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
  hybrid: 'text-teal-400 bg-teal-500/10 border-teal-500/20',
  electric: 'text-violet-400 bg-violet-500/10 border-violet-500/20',
  lpg: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
};

/* ── Animated health ring ───────────────────────────────── */
function HealthRing({ score, index }: { score: number; index: number }) {
  const ref = useRef<SVGSVGElement>(null);
  const inView = useInView(ref, { once: true });
  const radius = 16;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color = score >= 70 ? '#10b981' : score >= 40 ? '#f59e0b' : '#ef4444';

  return (
    <div className="relative w-10 h-10 flex-shrink-0">
      <svg ref={ref} className="w-10 h-10 -rotate-90" viewBox="0 0 40 40">
        <circle cx="20" cy="20" r={radius} fill="none" stroke="#1e2433" strokeWidth="3" />
        <motion.circle
          cx="20" cy="20" r={radius}
          fill="none"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={inView ? { strokeDashoffset: offset } : {}}
          transition={{ duration: 1, delay: index * 0.15, ease: 'easeOut' }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-xs font-bold" style={{ color }}>
        {score}
      </span>
    </div>
  );
}

function VehicleCard({ v, index, onDiagnose, onViewCases, onDelete }: { v: Vehicle, index: number, onDiagnose: () => void, onViewCases: () => void, onDelete: () => void }) {
  const fuelKey = v.fuelType.toLowerCase() as keyof typeof fuelColors;
  const fuelStyle = fuelColors[fuelKey] || 'text-slate-400 bg-slate-500/10 border-slate-500/20';
  // Estimated health: weighted blend of mileage wear and unresolved case pressure
  const mileagePenalty = Math.min(40, v.mileage / 3000);
  const casePenalty = v.caseCount * 6;
  const healthScore = Math.max(25, Math.round(100 - mileagePenalty - casePenalty));
  const roundedHealth = healthScore;
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.1 }}
      whileHover={{ y: -2 }}
      className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800/40 hover:border-slate-700/50 transition-colors group"
    >
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-slate-800/60 border border-slate-700/40 flex items-center justify-center">
            <Car className="w-6 h-6 text-slate-400" />
          </div>
          <div>
            <h3 className="font-bold text-slate-100 text-sm">{v.year} {v.make} {v.model}</h3>
            {v.nickname && <p className="text-xs text-slate-500">"{v.nickname}"</p>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="text-center">
            <HealthRing score={roundedHealth} index={index} />
            <p className="text-xs text-slate-600 mt-0.5">Health</p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        <span className={clsx('inline-flex items-center gap-1.5 text-xs font-medium rounded-full px-2 py-0.5 border', fuelStyle)}>
          <Fuel className="w-3 h-3" />
          {v.fuelType.charAt(0).toUpperCase() + v.fuelType.slice(1)}
        </span>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium rounded-full px-2 py-0.5 bg-slate-700/30 border border-slate-600/30 text-slate-400">
          <Settings className="w-3 h-3" />
          {v.transmission.charAt(0).toUpperCase() + v.transmission.slice(1)}
        </span>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium rounded-full px-2 py-0.5 bg-slate-700/30 border border-slate-600/30 text-slate-400">
          <Gauge className="w-3 h-3" />
          {localStorage.getItem('rc_units') === 'km'
            ? `${Math.round(v.mileage * 1.60934).toLocaleString()} km`
            : `${v.mileage.toLocaleString()} mi`}
        </span>
      </div>

      {v.notes && (
        <p className="text-xs text-slate-500 leading-relaxed mb-4 p-2.5 rounded-lg bg-slate-800/30 border border-slate-700/20">
          {v.notes}
        </p>
      )}

      <div className="flex items-center justify-between py-3 border-t border-slate-800/30 mb-3">
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <FileText className="w-3.5 h-3.5" />
          <span>{v.caseCount} saved case{v.caseCount !== 1 ? 's' : ''}</span>
        </div>
        {v.caseCount > 0 && (
          <button onClick={onViewCases} className="text-xs text-blue-400 hover:text-blue-300 transition-colors flex items-center gap-1">
            View cases <ChevronRight className="w-3 h-3" />
          </button>
        )}
      </div>

      <Button fullWidth size="sm" onClick={onDiagnose} icon={<Activity className="w-3.5 h-3.5" />} iconRight={<ChevronRight className="w-3.5 h-3.5" />}>
        Diagnose this vehicle
      </Button>

      <div className="mt-3 pt-3 border-t border-slate-800/30">
        {confirmDelete ? (
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-red-400">Remove this vehicle?</p>
            <div className="flex items-center gap-2">
              <button onClick={() => setConfirmDelete(false)} className="text-xs text-slate-500 hover:text-slate-300 transition-colors px-2 py-1">Cancel</button>
              <button onClick={onDelete} className="text-xs font-medium text-red-400 hover:text-red-300 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-1 transition-colors">Remove</button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setConfirmDelete(true)}
            className="flex items-center gap-1.5 text-xs text-slate-600 hover:text-red-400 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Remove vehicle
          </button>
        )}
      </div>
    </motion.div>
  );
}

function AddVehicleModal({ onClose }: { onClose: () => void }) {
  const { addVehicle, appUserId } = useAppStore();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ make: '', model: '', year: '', nickname: '', fuel: 'petrol', transmission: 'manual', mileage: '', engine: '4-cylinder' });

  const handleSave = async () => {
    if (!form.make || !form.model || !form.year) return;
    const vehicleRecord: StoredVehicleRecord = {
      id: `v${Date.now()}`,
      userId: appUserId,
      make: form.make,
      model: form.model,
      year: parseInt(form.year),
      engine: form.engine as Vehicle['engine'],
      fuelType: form.fuel as Vehicle['fuelType'],
      transmission: form.transmission as Vehicle['transmission'],
      mileage: parseInt(form.mileage) || 0,
      nickname: form.nickname,
      caseCount: 0,
    };

    setSaving(true);
    try {
      const savedVehicle = await apiClient.saveVehicle(vehicleRecord);
      addVehicle(savedVehicle);
    } catch {
      addVehicle(vehicleRecord);
    } finally {
      setSaving(false);
    }

    toast.success('Vehicle added', `${form.year} ${form.make} ${form.model} added to your garage`);
    onClose();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: -16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: -16 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        className="bg-[#0e1015] border border-slate-700/60 rounded-2xl p-6 w-full max-w-md"
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-bold text-slate-100">Add Vehicle</h2>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-800 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Make *', key: 'make', placeholder: 'e.g. Ford', type: 'text' },
              { label: 'Model *', key: 'model', placeholder: 'e.g. Focus', type: 'text' },
              { label: 'Year *', key: 'year', placeholder: 'e.g. 2019', type: 'number' },
              { label: `Mileage (${localStorage.getItem('rc_units') || 'miles'})`, key: 'mileage', placeholder: 'e.g. 60000', type: 'number' },
            ].map(({ label, key, placeholder, type }) => (
              <div key={key}>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">{label}</label>
                <input
                  value={form[key as keyof typeof form]}
                  onChange={e => setForm({ ...form, [key]: e.target.value })}
                  placeholder={placeholder} type={type}
                  className="w-full bg-slate-800/60 border border-slate-700/60 text-slate-200 rounded-xl px-3 py-2.5 text-sm placeholder-slate-600 focus:border-blue-500/60 focus:outline-none"
                />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Fuel Type</label>
              <select value={form.fuel} onChange={e => setForm({ ...form, fuel: e.target.value })}
                className="w-full bg-slate-800/60 border border-slate-700/60 text-slate-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500/60 focus:outline-none">
                {['petrol', 'diesel', 'hybrid', 'electric', 'lpg'].map(f => <option key={f} value={f} className="bg-slate-900">{f.charAt(0).toUpperCase() + f.slice(1)}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Transmission</label>
              <select value={form.transmission} onChange={e => setForm({ ...form, transmission: e.target.value })}
                className="w-full bg-slate-800/60 border border-slate-700/60 text-slate-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500/60 focus:outline-none">
                {['manual', 'automatic', 'cvt', 'dct'].map(t => <option key={t} value={t} className="bg-slate-900">{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Engine</label>
              <select value={form.engine} onChange={e => setForm({ ...form, engine: e.target.value })}
                className="w-full bg-slate-800/60 border border-slate-700/60 text-slate-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500/60 focus:outline-none">
                {[
                  { value: '3-cylinder', label: '3-Cylinder' },
                  { value: '4-cylinder', label: '4-Cylinder' },
                  { value: '6-cylinder', label: '6-Cylinder' },
                  { value: 'v8', label: 'V8' },
                  { value: 'rotary', label: 'Rotary' },
                  { value: 'electric', label: 'Electric Motor' },
                ].map(e => <option key={e.value} value={e.value} className="bg-slate-900">{e.label}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Nickname (optional)</label>
            <input value={form.nickname} onChange={e => setForm({ ...form, nickname: e.target.value })} placeholder='"Daily Driver"'
              className="w-full bg-slate-800/60 border border-slate-700/60 text-slate-200 rounded-xl px-3 py-2.5 text-sm placeholder-slate-600 focus:border-blue-500/60 focus:outline-none" />
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 mt-5">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={() => void handleSave()} disabled={saving || !form.make || !form.model || !form.year} icon={<Check className="w-4 h-4" />}>
            {saving ? 'Saving...' : 'Add Vehicle'}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function Garage() {
  usePageTitle('My Garage — RootCause');
  const navigate = useNavigate();
  const { vehicles, setVehicles, updateDiagnosisForm, setDiagnosisStep, removeVehicle } = useAppStore();
  const { isPro, limits } = usePlan();
  const [showAdd, setShowAdd] = useState(false);
  const canAddVehicle = isPro || vehicles.length < limits.maxVehicles;

  useEffect(() => {
    void (async () => {
      try {
        const backendVehicles = await apiClient.listVehicles();
        setVehicles(backendVehicles as Vehicle[]);
      } catch {
        // Local persisted vehicles remain available if the API is offline.
      }
    })();
  }, [setVehicles]);

  const handleDiagnose = (v: Vehicle) => {
    updateDiagnosisForm({
      vehicle: {
        id: v.id,
        make: v.make,
        model: v.model,
        year: v.year,
        fuelType: v.fuelType,
        transmission: v.transmission,
        mileage: v.mileage,
        nickname: v.nickname,
      },
    });
    setDiagnosisStep(2); // Skip to symptoms step
    navigate('/diagnose');
  };

  const handleDeleteVehicle = async (id: string) => {
    try {
      await apiClient.deleteVehicle(id);
    } catch {
      // Keep local delete behavior if backend persistence is unavailable.
    }
    removeVehicle(id);
  };

  return (
    <PageTransition>
      <div className="max-w-4xl mx-auto px-4 py-8">
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between mb-8">
          <div>
            <p className="text-blue-400 text-xs font-medium uppercase tracking-wider mb-2">Garage</p>
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-2xl font-bold text-slate-100">My Vehicles</h1>
              {isPro && <ProBadge small />}
            </div>
            <p className="text-slate-400 text-sm">
              {vehicles.length} vehicle{vehicles.length !== 1 ? 's' : ''} saved
              {!isPro && <span className="text-slate-600"> · Free plan: {limits.maxVehicles} max</span>}
            </p>
          </div>
          {canAddVehicle
            ? <Button onClick={() => setShowAdd(true)} icon={<Plus className="w-4 h-4" />}>Add Vehicle</Button>
            : <LockedButton feature="Multiple Vehicles" label="Add Vehicle" icon={<Plus className="w-3.5 h-3.5" />} />
          }
        </motion.div>

        {vehicles.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {vehicles.map((v, i) => (
              <VehicleCard key={v.id} v={v} index={i} onDiagnose={() => handleDiagnose(v)} onViewCases={() => navigate('/cases')} onDelete={() => void handleDeleteVehicle(v.id)} />
            ))}
            {canAddVehicle ? (
              <motion.button
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: vehicles.length * 0.1 }}
                onClick={() => setShowAdd(true)}
                className="p-5 rounded-2xl border-2 border-dashed border-slate-800/60 hover:border-slate-700/60 text-slate-600 hover:text-slate-400 transition-all flex flex-col items-center justify-center gap-3 min-h-48"
              >
                <Plus className="w-8 h-8" />
                <span className="text-sm font-medium">Add another vehicle</span>
              </motion.button>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: vehicles.length * 0.1 }}
                className="p-5 rounded-2xl border-2 border-dashed border-amber-500/15 flex flex-col items-center justify-center gap-3 min-h-48"
              >
                <p className="text-xs text-slate-600 text-center">Free plan: 1 vehicle max</p>
                <LockedButton feature="Multiple Vehicles" label="Upgrade for unlimited vehicles" icon={<Plus className="w-3.5 h-3.5" />} />
              </motion.div>
            )}
          </div>
        ) : (
          <div className="text-center py-20">
            <div className="w-16 h-16 rounded-2xl bg-slate-800/60 border border-slate-700/40 flex items-center justify-center mx-auto mb-4">
              <Car className="w-8 h-8 text-slate-600" />
            </div>
            <h3 className="font-semibold text-slate-300 mb-1">Your garage is empty</h3>
            <p className="text-sm text-slate-500 mb-5">Add your vehicles to get the most from RootCause</p>
            <Button onClick={() => setShowAdd(true)} icon={<Plus className="w-4 h-4" />}>Add Your First Vehicle</Button>
          </div>
        )}

        {showAdd && <AddVehicleModal onClose={() => setShowAdd(false)} />}
      </div>
    </PageTransition>
  );
}
