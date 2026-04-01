import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Zap, ArrowLeft, Shield } from 'lucide-react';

export function Privacy() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#09090c] text-slate-200">
      {/* Nav */}
      <div className="fixed top-0 left-0 right-0 z-50 h-16 flex items-center justify-between px-6 border-b border-slate-800/40 bg-[#09090c]/90 backdrop-blur-sm">
        <button onClick={() => navigate('/')} className="flex items-center gap-2.5 group">
          <div className="w-7 h-7 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center">
            <Zap className="w-3.5 h-3.5 text-blue-400" />
          </div>
          <span className="font-bold text-slate-100 tracking-tight text-sm">RootCause</span>
        </button>
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-300 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back
        </button>
      </div>

      <div className="max-w-2xl mx-auto px-6 pt-28 pb-20">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-blue-600/15 border border-blue-500/25 flex items-center justify-center">
              <Shield className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <p className="text-xs text-blue-400 font-medium uppercase tracking-wider">Legal</p>
              <h1 className="text-2xl font-bold text-slate-100">Privacy Policy</h1>
            </div>
          </div>
          <p className="text-xs text-slate-500 mb-10">Last updated: March 2026</p>

          <div className="prose prose-sm max-w-none space-y-8 text-slate-400 leading-relaxed">

            <section>
              <h2 className="text-base font-semibold text-slate-200 mb-3">Overview</h2>
              <p>
                RootCause is a client-side web application. By design, we collect as little data as possible.
                Your diagnostic data, vehicle information, and case history are stored entirely on your own
                device in your browser's local storage — not on any server we operate.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-200 mb-3">Data we store locally</h2>
              <p className="mb-3">The following data is stored in your browser's local storage only:</p>
              <ul className="space-y-2 list-disc list-inside">
                <li>Vehicles you add to your garage (make, model, year, mileage)</li>
                <li>Saved diagnostic cases and their results</li>
                <li>Your name and email address if you set a profile</li>
                <li>App preferences (units, notifications settings)</li>
              </ul>
              <p className="mt-3">
                None of this data is transmitted to RootCause servers. Clearing your browser data or
                using the in-app "Delete all data" option permanently removes it.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-200 mb-3">AI and Anthropic</h2>
              <p className="mb-3">
                RootCause uses Claude AI, provided by Anthropic, to power its diagnostic engine. When you
                run a diagnosis, your symptom descriptions, vehicle details, and answers to diagnostic
                questions are sent to RootCause's backend API, which may in turn call Anthropic to generate a response.
              </p>
              <p className="mb-3">
                Requests are authenticated server-side. Browser clients do not need direct provider credentials.
              </p>
              <p>
                Where Anthropic is used as the model provider, diagnostic content is processed through that provider under the server operator's configuration and agreement.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-200 mb-3">Data we do not collect</h2>
              <ul className="space-y-2 list-disc list-inside">
                <li>We do not run analytics or tracking on your usage</li>
                <li>We do not use cookies beyond what your browser requires to run the app</li>
                <li>We do not sell or share any personal information</li>
                <li>We do not expose AI provider credentials to the browser runtime</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-200 mb-3">Your rights</h2>
              <p className="mb-3">
                Because all data is stored locally, you have full control at all times:
              </p>
              <ul className="space-y-2 list-disc list-inside">
                <li>Export all your data via Settings → Data → Download backup</li>
                <li>Delete all data via Settings → Data → Delete all data</li>
                <li>Review backend connectivity via Settings → AI Backend</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-200 mb-3">Contact</h2>
              <p>
                Questions about this policy? Email us at{' '}
                <a href="mailto:hello@rootcause.app" className="text-blue-400 hover:text-blue-300 transition-colors">
                  hello@rootcause.app
                </a>
              </p>
            </section>

          </div>
        </motion.div>
      </div>
    </div>
  );
}
