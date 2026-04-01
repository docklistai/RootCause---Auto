import { motion } from 'framer-motion';
import { clsx } from 'clsx';

interface CarSystemDiagramProps {
  activeSystems?: string[];
  ruling_out?: string[];
}

// Map system names → zone ids
const SYSTEM_ZONES: Record<string, string[]> = {
  'Engine': ['engine'],
  'Cooling': ['cooling'],
  'Turbo': ['engine'],
  'EGR': ['engine'],
  'Air/Fuel': ['engine'],
  'Ignition': ['engine'],
  'Fuel': ['fuel'],
  'Exhaust': ['exhaust'],
  'DPF': ['exhaust'],
  'Emissions': ['engine', 'exhaust'],
  'Transmission': ['drivetrain'],
  'Drivetrain': ['drivetrain'],
  'Electrical': ['cabin'],
  'ECU': ['cabin'],
  'Charging': ['engine', 'cabin'],
  'Brakes': ['lf', 'rf', 'lr', 'rr'],
  'Suspension': ['lf', 'rf', 'lr', 'rr'],
};

// Zone visual config
const ZONE_CONFIG: Record<string, { color: string; label: string; x: number; y: number; w: number; h: number; rx: number }> = {
  cooling:    { color: '#06b6d4', label: 'Cooling',     x: 56,  y: 14,  w: 88,  h: 22, rx: 6 },
  engine:     { color: '#f59e0b', label: 'Engine',      x: 42,  y: 36,  w: 116, h: 68, rx: 5 },
  cabin:      { color: '#8b5cf6', label: 'ECU/Elec',    x: 38,  y: 118, w: 124, h: 120, rx: 3 },
  drivetrain: { color: '#f97316', label: 'Drivetrain',  x: 82,  y: 118, w: 36,  h: 120, rx: 3 },
  fuel:       { color: '#10b981', label: 'Fuel',        x: 54,  y: 256, w: 92,  h: 30, rx: 4 },
  exhaust:    { color: '#94a3b8', label: 'Exhaust',     x: 62,  y: 280, w: 76,  h: 18, rx: 4 },
  lf:         { color: '#ef4444', label: 'LF',          x: 8,   y: 48,  w: 26,  h: 50, rx: 7 },
  rf:         { color: '#ef4444', label: 'RF',          x: 166, y: 48,  w: 26,  h: 50, rx: 7 },
  lr:         { color: '#ef4444', label: 'LR',          x: 8,   y: 210, w: 26,  h: 50, rx: 7 },
  rr:         { color: '#ef4444', label: 'RR',          x: 166, y: 210, w: 26,  h: 50, rx: 7 },
};

// Inert (always-visible) structural elements
function CarBody() {
  return (
    <>
      {/* Main body outline */}
      <path
        d="M 58 10 L 142 10 L 165 45 L 165 265 L 142 308 L 58 308 L 35 265 L 35 45 Z"
        fill="#0a0c12"
        stroke="#1e293b"
        strokeWidth="1.5"
      />
      {/* Windshield */}
      <path d="M 46 108 L 154 108 L 162 125 L 38 125 Z" fill="#0f172a" stroke="#334155" strokeWidth="1" />
      {/* Rear window */}
      <path d="M 46 230 L 154 230 L 162 247 L 38 247 Z" fill="#0f172a" stroke="#334155" strokeWidth="1" />
      {/* Center tunnel */}
      <rect x="88" y="118" width="24" height="120" fill="#090b10" stroke="#1e293b" strokeWidth="0.5" />
      {/* Wheel arches */}
      {[
        { cx: 20, cy: 73 }, { cx: 180, cy: 73 },
        { cx: 20, cy: 235 }, { cx: 180, cy: 235 },
      ].map((w, i) => (
        <circle key={i} cx={w.cx} cy={w.cy} r="18" fill="#060810" stroke="#1e293b" strokeWidth="1" />
      ))}
    </>
  );
}

function Zone({ id, isActive, dimmed }: { id: string; isActive: boolean; dimmed: boolean }) {
  const cfg = ZONE_CONFIG[id];
  if (!cfg) return null;

  return (
    <g>
      {/* Base zone rect */}
      <rect
        x={cfg.x} y={cfg.y} width={cfg.w} height={cfg.h} rx={cfg.rx}
        fill={isActive ? `${cfg.color}18` : '#0d1117'}
        stroke={isActive ? cfg.color : '#1e293b'}
        strokeWidth={isActive ? 1.5 : 0.8}
        opacity={dimmed ? 0.25 : 1}
      />
      {/* Glow / pulse when active */}
      {isActive && (
        <motion.rect
          x={cfg.x} y={cfg.y} width={cfg.w} height={cfg.h} rx={cfg.rx}
          fill="none"
          stroke={cfg.color}
          strokeWidth="2"
          opacity={0}
          animate={{ opacity: [0, 0.6, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}
    </g>
  );
}

// Build a human-readable summary of active zones
function getActiveSystemsList(activeSystems: string[]) {
  const zoneSet = new Set<string>();
  activeSystems.forEach(s => {
    (SYSTEM_ZONES[s] || []).forEach(z => zoneSet.add(z));
  });
  return [...zoneSet];
}

export function CarSystemDiagram({ activeSystems = [], ruling_out = [] }: CarSystemDiagramProps) {
  const activeZones = new Set(getActiveSystemsList(activeSystems));
  const ruledOutZones = new Set(getActiveSystemsList(ruling_out));
  const hasAny = activeZones.size > 0;

  const zoneIds = Object.keys(ZONE_CONFIG);

  // Only show the component if there's something to highlight
  if (!hasAny && ruling_out.length === 0) return null;

  return (
    <div className="rounded-xl border border-slate-800/40 bg-slate-900/40 p-4">
      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-3">Systems under investigation</p>
      <div className="flex items-start gap-4">
        {/* SVG diagram */}
        <div className="flex-shrink-0">
          <svg viewBox="0 0 200 318" width="100" height="159" className="overflow-visible">
            {/* Render inactive zones first */}
            {zoneIds.filter(id => !activeZones.has(id) && !ruledOutZones.has(id)).map(id => (
              <Zone key={id} id={id} isActive={false} dimmed={false} />
            ))}
            {/* Car structural elements on top */}
            <CarBody />
            {/* Active zones rendered over car body */}
            {zoneIds.filter(id => activeZones.has(id)).map(id => (
              <Zone key={id} id={id} isActive={true} dimmed={false} />
            ))}
            {/* Ruled-out zones (dimmed) */}
            {zoneIds.filter(id => ruledOutZones.has(id) && !activeZones.has(id)).map(id => (
              <Zone key={id} id={id} isActive={false} dimmed={true} />
            ))}
          </svg>
        </div>

        {/* Legend */}
        <div className="flex-1 min-w-0 space-y-2">
          {activeSystems.length > 0 && (
            <div>
              <p className="text-[10px] text-slate-600 mb-1.5">Investigating</p>
              <div className="flex flex-wrap gap-1.5">
                {activeSystems.map(s => {
                  const zones = SYSTEM_ZONES[s] || [];
                  const color = zones.length > 0 ? ZONE_CONFIG[zones[0]]?.color : '#64748b';
                  return (
                    <motion.span
                      key={s}
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium border"
                      style={{
                        borderColor: `${color}40`,
                        backgroundColor: `${color}12`,
                        color,
                      }}
                    >
                      <span className="w-1 h-1 rounded-full bg-current animate-pulse" />
                      {s}
                    </motion.span>
                  );
                })}
              </div>
            </div>
          )}
          {ruling_out.length > 0 && (
            <div>
              <p className="text-[10px] text-slate-700 mb-1.5">Ruling out</p>
              <div className="flex flex-wrap gap-1.5">
                {ruling_out.map(s => (
                  <span key={s} className={clsx(
                    'inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] border',
                    'border-slate-800/50 text-slate-700 line-through'
                  )}>
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
