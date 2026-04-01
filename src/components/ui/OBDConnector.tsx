import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bluetooth, BluetoothConnected, BluetoothOff, Scan, X } from 'lucide-react';
import { OBDAdapter, isBluetoothSupported } from '../../lib/obd';
import type { OBDConnectionState } from '../../lib/obd';
import { toast } from './Toast';

interface OBDConnectorProps {
  onCodesFound: (codes: string[]) => void;
}

export function OBDConnector({ onCodesFound }: OBDConnectorProps) {
  const [state, setState] = useState<OBDConnectionState>('disconnected');
  const [adapter] = useState(() => new OBDAdapter(setState));
  const [expanded, setExpanded] = useState(false);

  const handleConnect = async () => {
    try {
      await adapter.connect();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Connection failed';
      if (!msg.includes('cancelled')) {
        toast.error('OBD connection failed', msg);
      }
    }
  };

  const handleRead = async () => {
    try {
      const result = await adapter.readDTCs();
      if (result.codes.length === 0) {
        toast.info('No fault codes found', 'Your OBD system reports no stored DTCs');
      } else {
        onCodesFound(result.codes);
        toast.success(`${result.codes.length} code${result.codes.length !== 1 ? 's' : ''} found`, result.codes.join(', '));
      }
    } catch (err) {
      toast.error('Read failed', err instanceof Error ? err.message : 'Could not read DTCs');
    }
  };

  const handleDisconnect = () => {
    adapter.disconnect();
  };

  if (!isBluetoothSupported()) return null;

  return (
    <div className="rounded-2xl bg-slate-900/60 border border-slate-800/40 overflow-hidden mb-5">
      <button
        onClick={() => setExpanded(e => !e)}
        className="w-full flex items-center gap-3 p-4 text-left hover:bg-slate-800/20 transition-colors"
      >
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center border flex-shrink-0 ${
          state === 'connected' || state === 'reading'
            ? 'bg-emerald-500/15 border-emerald-500/30'
            : state === 'error'
            ? 'bg-red-500/15 border-red-500/30'
            : 'bg-blue-500/10 border-blue-500/20'
        }`}>
          {state === 'connected' || state === 'reading'
            ? <BluetoothConnected className="w-4 h-4 text-emerald-400" />
            : state === 'error'
            ? <BluetoothOff className="w-4 h-4 text-red-400" />
            : <Bluetooth className="w-4 h-4 text-blue-400" />}
        </div>
        <div className="flex-1">
          <p className="text-sm font-semibold text-slate-200">Bluetooth OBD Reader</p>
          <p className="text-xs text-slate-500">
            {state === 'disconnected' && 'Connect your ELM327 adapter to read codes automatically'}
            {state === 'connecting' && 'Searching for OBD adapter...'}
            {state === 'connected' && 'Connected — ready to read fault codes'}
            {state === 'reading' && 'Reading fault codes...'}
            {state === 'error' && 'Connection failed — tap to retry'}
          </p>
        </div>
        {(state === 'connected' || state === 'reading') && (
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse flex-shrink-0" />
        )}
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            style={{ overflow: 'hidden' }}
            transition={{ duration: 0.25 }}
          >
            <div className="px-4 pb-4 border-t border-slate-800/30 pt-3 space-y-3">
              <div className="p-3 rounded-xl bg-blue-500/5 border border-blue-500/15">
                <p className="text-xs text-slate-400 leading-relaxed">
                  Works with ELM327 Bluetooth OBD adapters (~£12–20 on Amazon).
                  Plug into your OBD port (under dashboard, driver's side), turn ignition to position 2, then connect.
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {state === 'disconnected' || state === 'error' ? (
                  <button
                    onClick={handleConnect}
                    disabled={false}
                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors"
                  >
                    <Bluetooth className="w-4 h-4" />
                    Connect OBD device
                  </button>
                ) : state === 'connecting' ? (
                  <button disabled className="flex items-center gap-2 bg-slate-700 text-slate-400 text-sm font-medium px-4 py-2 rounded-xl">
                    <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                    </svg>
                    Connecting...
                  </button>
                ) : (
                  <>
                    <button
                      onClick={handleRead}
                      disabled={state === 'reading'}
                      className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors"
                    >
                      {state === 'reading' ? (
                        <><svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>Reading...</>
                      ) : (
                        <><Scan className="w-4 h-4" />Read fault codes</>
                      )}
                    </button>
                    <button
                      onClick={handleDisconnect}
                      className="flex items-center gap-2 text-slate-500 hover:text-red-400 text-sm px-3 py-2 rounded-xl border border-slate-700/40 hover:border-red-500/30 transition-colors"
                    >
                      <X className="w-4 h-4" />
                      Disconnect
                    </button>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
