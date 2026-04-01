import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { getSymptomSuggestions, analyseWarningLightImage } from '../lib/claude';
import { PageTransition } from '../components/ui/PageTransition';
import { clsx } from 'clsx';
import {
  ChevronRight, ChevronLeft, Car, MessageSquare, AlertCircle,
  ClipboardList, Check, Zap, Info, Mic, MicOff, Camera, Loader2
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useAppStore } from '../store/useAppStore';
import type { Vehicle } from '../types';
import { warningLightOptions, conditionOptions, recentWorkOptions } from '../data/sampleData';
import { usePlan } from '../store/useSubscriptionStore';
import { LockedButton } from '../components/ui/ProGate';
import { usePageTitle } from '../lib/usePageTitle';

const steps = [
  { n: 1, label: 'Vehicle', icon: Car },
  { n: 2, label: 'Symptoms', icon: MessageSquare },
  { n: 3, label: 'Context', icon: AlertCircle },
  { n: 4, label: 'Review', icon: ClipboardList },
];

const makes = ['Audi', 'BMW', 'Citroen', 'Fiat', 'Ford', 'Honda', 'Hyundai', 'Kia', 'Land Rover', 'Mazda', 'Mercedes-Benz', 'Nissan', 'Peugeot', 'Renault', 'Seat', 'Skoda', 'Suzuki', 'Toyota', 'Vauxhall', 'Volkswagen', 'Volvo', 'Other'];
const fuelTypes = ['Petrol', 'Diesel', 'Hybrid', 'Electric', 'LPG'];
const transmissions = ['Manual', 'Automatic', 'CVT', 'Dual-clutch (DCT)'];
const frequencies = ['Every time', 'Most times', 'Occasionally', 'Rarely / once or twice', 'Random and unpredictable'];
const durations = ['Just started today', 'Past few days', 'Past 2–4 weeks', 'Past 1–3 months', 'Longer than 3 months'];

function ProgressBar({ step }: { step: number }) {
  return (
    <div className="flex items-center gap-2 mb-10">
      {steps.map(({ n, label, icon: Icon }, i) => (
        <div key={n} className="flex items-center gap-2 flex-1 last:flex-none">
          <div className="flex flex-col items-center gap-1.5">
            <div className={clsx(
              'w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300',
              n < step ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30' :
              n === step ? 'bg-blue-600/20 border-2 border-blue-500 text-blue-400' :
              'bg-slate-800/60 border border-slate-700/40 text-slate-600'
            )}>
              {n < step ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
            </div>
            <span className={clsx('text-xs font-medium hidden sm:block', n === step ? 'text-blue-400' : n < step ? 'text-slate-400' : 'text-slate-600')}>{label}</span>
          </div>
          {i < steps.length - 1 && (
            <div className="flex-1 h-px mx-1 mt-0 sm:-mt-5 transition-colors duration-300" style={{ backgroundColor: n < step ? '#2563eb' : '#1e2433' }} />
          )}
        </div>
      ))}
    </div>
  );
}

function MultiSelect({ options, selected, onChange, max }: { options: string[], selected: string[], onChange: (v: string[]) => void, max?: number }) {
  const toggle = (opt: string) => {
    if (selected.includes(opt)) {
      onChange(selected.filter(s => s !== opt));
    } else if (!max || selected.length < max) {
      onChange([...selected, opt]);
    }
  };
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(opt => (
        <button
          key={opt}
          type="button"
          onClick={() => toggle(opt)}
          className={clsx(
            'px-3 py-1.5 rounded-lg text-sm font-medium border transition-all duration-150',
            selected.includes(opt)
              ? 'bg-blue-600/15 text-blue-400 border-blue-500/40'
              : 'bg-slate-800/40 text-slate-400 border-slate-700/40 hover:border-slate-600 hover:text-slate-300'
          )}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

function Field({ label, hint, children }: { label: string, hint?: string, children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-slate-200">
        {label}
        {hint && <span className="text-slate-500 font-normal ml-2 text-xs">({hint})</span>}
      </label>
      {children}
    </div>
  );
}

function Select({ value, onChange, options, placeholder }: { value: string, onChange: (v: string) => void, options: string[], placeholder?: string }) {
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      className="w-full bg-slate-800/60 border border-slate-700/60 text-slate-200 rounded-xl px-4 py-3 text-sm focus:border-blue-500/60 focus:outline-none transition-colors"
    >
      {placeholder && <option value="" className="bg-slate-900">{placeholder}</option>}
      {options.map(o => <option key={o} value={o} className="bg-slate-900">{o}</option>)}
    </select>
  );
}

function Input({ value, onChange, placeholder, type = 'text' }: { value: string, onChange: (v: string) => void, placeholder?: string, type?: string }) {
  return (
    <input
      type={type}
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full bg-slate-800/60 border border-slate-700/60 text-slate-200 rounded-xl px-4 py-3 text-sm placeholder-slate-600 focus:border-blue-500/60 focus:outline-none transition-colors"
    />
  );
}

function BooleanToggle({ value, onChange, labelYes = 'Yes', labelNo = 'No', labelUnsure }: { value: boolean | null, onChange: (v: boolean | null) => void, labelYes?: string, labelNo?: string, labelUnsure?: string }) {
  const opts = [
    { v: true, l: labelYes },
    { v: false, l: labelNo },
    ...(labelUnsure ? [{ v: null, l: labelUnsure }] : []),
  ] as { v: boolean | null, l: string }[];
  return (
    <div className="flex gap-2">
      {opts.map(({ v, l }) => (
        <button
          key={l}
          type="button"
          onClick={() => onChange(v)}
          className={clsx(
            'flex-1 py-2.5 rounded-xl text-sm font-medium border transition-all',
            value === v
              ? 'bg-blue-600/15 text-blue-400 border-blue-500/40'
              : 'bg-slate-800/40 text-slate-400 border-slate-700/40 hover:border-slate-600'
          )}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

// Voice input hook using browser SpeechRecognition
function useVoiceInput(onResult: (text: string) => void) {
  const [listening, setListening] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recRef = useRef<any>(null);

  const supported = typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  const toggle = () => {
    if (!supported) return;
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      return;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SR = ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition) as new () => any;
    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = 'en-GB';
    rec.onresult = (e: any) => {
      const transcript = Array.from(e.results as any[])
        .map((r: any) => r[0].transcript as string)
        .join(' ');
      onResult(transcript);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.start();
    recRef.current = rec;
    setListening(true);
  };

  return { listening, toggle, supported };
}

export function StartDiagnosis() {
  usePageTitle('New Diagnosis — RootCause');
  const navigate = useNavigate();
  const { setDiagnosisStep, currentDiagnosisStep: step, resetDiagnosisForm, updateDiagnosisForm, currentDiagnosisForm, setSelectedCase, clearSession } = useAppStore();

  const preFilledVehicle = currentDiagnosisForm.vehicle;

  // Only reset if arriving fresh (step 1), not when pre-filled from Garage
  useEffect(() => {
    // Clear any stale report/session data so we start fresh
    setSelectedCase(null);
    clearSession();
    if (step === 1 && !preFilledVehicle?.make) {
      resetDiagnosisForm();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [vehicleData, setVehicleData] = useState({
    id: preFilledVehicle?.id || '',
    make: preFilledVehicle?.make || '',
    model: preFilledVehicle?.model || '',
    year: preFilledVehicle?.year ? String(preFilledVehicle.year) : '',
    nickname: preFilledVehicle?.nickname || '',
    fuel: preFilledVehicle?.fuelType ? (preFilledVehicle.fuelType.charAt(0).toUpperCase() + preFilledVehicle.fuelType.slice(1)) : '',
    transmission: preFilledVehicle?.transmission ? (preFilledVehicle.transmission.charAt(0).toUpperCase() + preFilledVehicle.transmission.slice(1)) : '',
    mileage: preFilledVehicle?.mileage ? String(preFilledVehicle.mileage) : '',
  });
  // Initialise from store so data persists if user navigates away and returns mid-form
  const [symptom, setSymptom] = useState(currentDiagnosisForm.symptomDescription || '');
  const [warningLights, setWarningLights] = useState<string[]>(currentDiagnosisForm.warningLights || []);
  const [conditions, setConditions] = useState<string[]>(currentDiagnosisForm.conditions || []);
  const [recentWork, setRecentWork] = useState<string[]>(currentDiagnosisForm.recentWork || []);
  const [isDrivable, setIsDrivable] = useState<boolean | null>(currentDiagnosisForm.isDrivable ?? null);
  const [restartFix, setRestartFix] = useState<boolean | null>(currentDiagnosisForm.restartFix ?? null);
  const [noises, setNoises] = useState(currentDiagnosisForm.noises || '');
  const [smells, setSmells] = useState(currentDiagnosisForm.smells || '');
  const [frequency, setFrequency] = useState(currentDiagnosisForm.frequency || '');
  const [duration, setDuration] = useState(currentDiagnosisForm.duration || '');
  const [weatherRelevant, setWeatherRelevant] = useState<boolean | null>(null);

  const voice = useVoiceInput((text) => setSymptom(prev => (prev ? prev + ' ' : '') + text));
  const { isPro } = usePlan();
  const voiceEnabled = isPro && voice.supported;

  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [scanningDash, setScanningDash] = useState(false);
  const dashPhotoRef = useRef<HTMLInputElement>(null);

  const handleDashPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanningDash(true);
    try {
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve((reader.result as string).split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const mimeType = file.type as 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif';
      const detected = await analyseWarningLightImage(base64, mimeType);
      if (detected.length > 0) {
        setWarningLights(prev => Array.from(new Set([...prev, ...detected])));
      }
    } catch {
      // silently ignore — user can still select manually
    } finally {
      setScanningDash(false);
      if (dashPhotoRef.current) dashPhotoRef.current.value = '';
    }
  };

  useEffect(() => {
    if (symptom.length < 12) {
      setSuggestions([]);
      return;
    }
    setSuggestionsLoading(true);
    const t = setTimeout(async () => {
      const results = await getSymptomSuggestions(symptom, vehicleData.fuel || undefined);
      setSuggestions(results);
      setSuggestionsLoading(false);
    }, 800);
    return () => { clearTimeout(t); setSuggestionsLoading(false); };
  }, [symptom, vehicleData.fuel]);

  const canProceedStep1 = vehicleData.make && vehicleData.model && vehicleData.year && vehicleData.fuel && vehicleData.transmission;
  const canProceedStep2 = symptom.length >= 20;

  const buildFormSnapshot = () => ({
    vehicle: {
      id: vehicleData.id || undefined,
      make: vehicleData.make,
      model: vehicleData.model,
      year: parseInt(vehicleData.year) || undefined,
      fuelType: vehicleData.fuel.toLowerCase() as Vehicle['fuelType'],
      transmission: vehicleData.transmission.toLowerCase() as Vehicle['transmission'],
      mileage: parseInt(vehicleData.mileage) || undefined,
      nickname: vehicleData.nickname || undefined,
    },
    symptomDescription: symptom,
    warningLights,
    conditions,
    recentWork,
    isDrivable,
    restartFix,
    noises,
    smells,
    frequency,
    duration,
    weatherRelevant,
  });

  const goNext = () => {
    // Save at every step so data survives mid-form navigation
    updateDiagnosisForm(buildFormSnapshot());
    if (step < 4) {
      setDiagnosisStep(step + 1);
    } else {
      navigate('/session');
    }
  };

  const goBack = () => {
    if (step > 1) setDiagnosisStep(step - 1);
    else navigate(-1);
  };

  const canProceed = () => {
    if (step === 1) return canProceedStep1;
    if (step === 2) return canProceedStep2;
    return true;
  };

  return (
    <PageTransition>
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="mb-8">
        <p className="text-blue-400 text-xs font-medium uppercase tracking-wider mb-2">New Diagnosis</p>
        <h1 className="text-2xl font-bold text-slate-100 mb-1">Tell us what's happening</h1>
        <p className="text-slate-400 text-sm">We'll guide you through a few quick questions to build an accurate picture.</p>
      </div>

      <ProgressBar step={step} />

      {/* Step 1: Vehicle */}
      {step === 1 && (
        <div className="space-y-5 animate-fade-in-up">
          <div className="p-1 rounded-2xl bg-slate-900/60 border border-slate-800/40">
            <div className="p-5 space-y-4">
              <div className="flex items-center gap-3 pb-4 border-b border-slate-800/40">
                <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
                  <Car className="w-4 h-4 text-blue-400" />
                </div>
                <div>
                  <h2 className="font-semibold text-slate-100 text-sm">Vehicle Details</h2>
                  <p className="text-xs text-slate-500">Tell us about the car</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Field label="Make">
                  <Select value={vehicleData.make} onChange={v => setVehicleData({ ...vehicleData, make: v })} options={makes} placeholder="Select make" />
                </Field>
                <Field label="Model">
                  <Input value={vehicleData.model} onChange={v => setVehicleData({ ...vehicleData, model: v })} placeholder="e.g. Golf, 3 Series" />
                </Field>
                <Field label="Year">
                  <Input value={vehicleData.year} onChange={v => setVehicleData({ ...vehicleData, year: v })} placeholder="e.g. 2019" type="number" />
                </Field>
                <Field label="Mileage" hint="approx">
                  <Input value={vehicleData.mileage} onChange={v => setVehicleData({ ...vehicleData, mileage: v })} placeholder="e.g. 75000" type="number" />
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Field label="Fuel Type">
                  <Select value={vehicleData.fuel} onChange={v => setVehicleData({ ...vehicleData, fuel: v })} options={fuelTypes} placeholder="Select fuel" />
                </Field>
                <Field label="Transmission">
                  <Select value={vehicleData.transmission} onChange={v => setVehicleData({ ...vehicleData, transmission: v })} options={transmissions} placeholder="Select" />
                </Field>
              </div>

              <Field label="Nickname" hint="optional">
                <Input value={vehicleData.nickname} onChange={v => setVehicleData({ ...vehicleData, nickname: v })} placeholder='e.g. "My Kia Ceed"' />
              </Field>
            </div>
          </div>
        </div>
      )}

      {/* Step 2: Symptoms */}
      {step === 2 && (
        <div className="space-y-5 animate-fade-in-up">
          <div className="p-1 rounded-2xl bg-slate-900/60 border border-slate-800/40">
            <div className="p-5 space-y-5">
              <div className="flex items-center gap-3 pb-4 border-b border-slate-800/40">
                <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
                  <MessageSquare className="w-4 h-4 text-blue-400" />
                </div>
                <div>
                  <h2 className="font-semibold text-slate-100 text-sm">Describe the problem</h2>
                  <p className="text-xs text-slate-500">Plain English is fine — no jargon needed</p>
                </div>
              </div>

              <Field label="What is the car doing?">
                <div className="relative">
                  <textarea
                    value={symptom}
                    onChange={e => setSymptom(e.target.value)}
                    rows={5}
                    placeholder={"Examples:\n\"Car goes into limp mode after about 30 miles of motorway driving\"\n\"Rough idle when cold but smooth when warm\"\n\"Battery dies overnight after new stereo install\""}
                    className="w-full bg-slate-800/60 border border-slate-700/60 text-slate-200 rounded-xl px-4 py-3 pr-12 text-sm placeholder-slate-600 focus:border-blue-500/60 focus:outline-none transition-colors resize-none leading-relaxed"
                  />
                  {voiceEnabled ? (
                    <button
                      type="button"
                      onClick={voice.toggle}
                      title={voice.listening ? 'Stop recording' : 'Describe by voice'}
                      className={clsx(
                        'absolute top-3 right-3 w-8 h-8 rounded-lg flex items-center justify-center transition-all',
                        voice.listening
                          ? 'bg-red-500/20 border border-red-500/40 text-red-400 animate-pulse'
                          : 'bg-slate-700/40 border border-slate-600/40 text-slate-500 hover:text-slate-300 hover:bg-slate-700/60'
                      )}
                    >
                      {voice.listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                    </button>
                  ) : (
                    <div className="absolute top-3 right-3">
                      <LockedButton feature="Voice Input" label="" icon={<Mic className="w-3.5 h-3.5" />} className="!px-2 !py-2 !gap-0 rounded-lg" />
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between mt-1.5">
                  <div className="flex items-center gap-1.5">
                    {voice.listening ? (
                      <span className="text-xs text-red-400 font-medium flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse inline-block" />
                        Listening...
                      </span>
                    ) : (
                      <p className="text-xs text-slate-600">More detail leads to better diagnosis</p>
                    )}
                  </div>
                  <span className={clsx('text-xs', symptom.length < 20 ? 'text-slate-600' : 'text-emerald-500')}>{symptom.length} chars</span>
                </div>
              </Field>

              {(suggestionsLoading || suggestions.length > 0) && (
                <div className="mt-3 space-y-2">
                  <p className="text-xs text-slate-600 flex items-center gap-1.5">
                    <Zap className="w-3 h-3 text-blue-400" />
                    AI completions — click to use:
                  </p>
                  {suggestionsLoading ? (
                    <div className="flex items-center gap-1.5 text-xs text-slate-600">
                      <svg className="w-3 h-3 animate-spin text-blue-500" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Generating suggestions...
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {suggestions.map((s, i) => (
                        <motion.button
                          key={i}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.05 }}
                          type="button"
                          onClick={() => { setSymptom(s); setSuggestions([]); }}
                          className="w-full text-left px-3 py-2 rounded-lg bg-blue-500/5 border border-blue-500/15 text-xs text-slate-300 hover:bg-blue-500/10 hover:border-blue-500/25 transition-colors"
                        >
                          "{s}"
                        </motion.button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-sm font-medium text-slate-200">Warning lights on dashboard</label>
                  <>
                    <input
                      ref={dashPhotoRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={handleDashPhoto}
                    />
                    <button
                      type="button"
                      disabled={scanningDash}
                      onClick={() => dashPhotoRef.current?.click()}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-blue-500/30 bg-blue-500/8 text-blue-400 hover:bg-blue-500/15 hover:border-blue-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {scanningDash
                        ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Scanning...</>
                        : <><Camera className="w-3.5 h-3.5" /> Scan dashboard photo</>
                      }
                    </button>
                  </>
                </div>
                <MultiSelect options={warningLightOptions} selected={warningLights} onChange={setWarningLights} />
                {scanningDash && (
                  <p className="text-xs text-blue-400/70 flex items-center gap-1.5">
                    <span className="w-1 h-1 rounded-full bg-blue-400 animate-pulse" />
                    Analysing dashboard photo...
                  </p>
                )}
              </div>

              <Field label="When does it happen?">
                <MultiSelect options={conditionOptions} selected={conditions} onChange={setConditions} />
              </Field>

              <Field label="Any recent work done?">
                <MultiSelect options={recentWorkOptions} selected={recentWork} onChange={setRecentWork} />
              </Field>
            </div>
          </div>
        </div>
      )}

      {/* Step 3: Context */}
      {step === 3 && (
        <div className="space-y-5 animate-fade-in-up">
          <div className="p-1 rounded-2xl bg-slate-900/60 border border-slate-800/40">
            <div className="p-5 space-y-5">
              <div className="flex items-center gap-3 pb-4 border-b border-slate-800/40">
                <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
                  <AlertCircle className="w-4 h-4 text-blue-400" />
                </div>
                <div>
                  <h2 className="font-semibold text-slate-100 text-sm">Additional context</h2>
                  <p className="text-xs text-slate-500">These details sharpen the diagnosis</p>
                </div>
              </div>

              <Field label="Is the car still drivable?">
                <BooleanToggle value={isDrivable} onChange={setIsDrivable} labelYes="Yes, drivable" labelNo="Not drivable" labelUnsure="Not sure" />
              </Field>

              <Field label="Does restarting the engine temporarily fix it?">
                <BooleanToggle value={restartFix} onChange={setRestartFix} labelYes="Yes, clears it" labelNo="Makes no difference" labelUnsure="Haven't tried" />
              </Field>

              <Field label="Any unusual noises?" hint="optional">
                <Input value={noises} onChange={setNoises} placeholder="e.g. knock, rattle, whistle, hiss" />
              </Field>

              <Field label="Any unusual smells?" hint="optional">
                <Input value={smells} onChange={setSmells} placeholder="e.g. burning oil, sweet smell, fuel smell" />
              </Field>

              <div className="grid grid-cols-2 gap-4">
                <Field label="How often does it happen?">
                  <Select value={frequency} onChange={setFrequency} options={frequencies} placeholder="Select" />
                </Field>
                <Field label="How long has it been happening?">
                  <Select value={duration} onChange={setDuration} options={durations} placeholder="Select" />
                </Field>
              </div>

              <Field label="Does temperature or weather affect it?">
                <BooleanToggle value={weatherRelevant} onChange={setWeatherRelevant} labelYes="Yes, seems related" labelNo="No difference" labelUnsure="Not sure" />
              </Field>
            </div>
          </div>
        </div>
      )}

      {/* Step 4: Review */}
      {step === 4 && (
        <div className="space-y-4 animate-fade-in-up">
          <div className="p-1 rounded-2xl bg-slate-900/60 border border-slate-800/40">
            <div className="p-5 space-y-4">
              <div className="flex items-center gap-3 pb-4 border-b border-slate-800/40">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                  <ClipboardList className="w-4 h-4 text-emerald-400" />
                </div>
                <div>
                  <h2 className="font-semibold text-slate-100 text-sm">Review and start</h2>
                  <p className="text-xs text-slate-500">Confirm the details before running diagnosis</p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-800/30 border border-slate-700/30">
                  <Car className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs text-slate-500 mb-0.5">Vehicle</p>
                    <p className="text-sm font-medium text-slate-200">
                      {vehicleData.year} {vehicleData.make} {vehicleData.model}
                      {vehicleData.nickname && ` · "${vehicleData.nickname}"`}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {vehicleData.fuel} · {vehicleData.transmission}
                      {vehicleData.mileage && ` · ${Number(vehicleData.mileage).toLocaleString()} ${localStorage.getItem('rc_units') || 'miles'}`}
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-800/30 border border-slate-700/30">
                  <p className="text-xs text-slate-500 mb-1.5">Described symptom</p>
                  <p className="text-sm text-slate-200 leading-relaxed">{symptom || <span className="text-slate-600 italic">No description provided</span>}</p>
                </div>

                {warningLights.length > 0 && (
                  <div className="p-3 rounded-xl bg-slate-800/30 border border-slate-700/30">
                    <p className="text-xs text-slate-500 mb-2">Warning lights</p>
                    <div className="flex flex-wrap gap-1.5">
                      {warningLights.map(l => (
                        <span key={l} className="text-xs bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-full px-2 py-0.5">{l}</span>
                      ))}
                    </div>
                  </div>
                )}

                {conditions.length > 0 && (
                  <div className="p-3 rounded-xl bg-slate-800/30 border border-slate-700/30">
                    <p className="text-xs text-slate-500 mb-2">Conditions</p>
                    <div className="flex flex-wrap gap-1.5">
                      {conditions.map(c => (
                        <span key={c} className="text-xs bg-slate-700/40 text-slate-300 border border-slate-600/30 rounded-full px-2 py-0.5">{c}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-start gap-2 p-3 rounded-xl bg-blue-500/5 border border-blue-500/15">
                <Info className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
                <p className="text-xs text-slate-400">RootCause will now analyse your input and ask targeted follow-up questions to narrow the likely fault path. This takes about 30 seconds.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-800/40">
        <Button variant="ghost" onClick={goBack} icon={<ChevronLeft className="w-4 h-4" />} size="md">
          {step === 1 ? 'Cancel' : 'Back'}
        </Button>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-600">Step {step} of {steps.length}</span>
          <Button
            onClick={goNext}
            disabled={!canProceed()}
            size="md"
            iconRight={step === 4 ? <Zap className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          >
            {step === 4 ? 'Run Diagnosis' : 'Continue'}
          </Button>
        </div>
      </div>
    </div>
    </PageTransition>
  );
}
