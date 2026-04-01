import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Zap, ArrowLeft, FileText } from 'lucide-react';

export function Terms() {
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
              <FileText className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <p className="text-xs text-blue-400 font-medium uppercase tracking-wider">Legal</p>
              <h1 className="text-2xl font-bold text-slate-100">Terms of Service</h1>
            </div>
          </div>
          <p className="text-xs text-slate-500 mb-10">Last updated: March 2026</p>

          <div className="space-y-8 text-slate-400 leading-relaxed text-sm">

            <section>
              <h2 className="text-base font-semibold text-slate-200 mb-3">1. What RootCause is</h2>
              <p>
                RootCause is an AI-powered vehicle diagnostic tool. It analyses symptoms you describe,
                asks clarifying questions, and produces a ranked list of likely fault causes with
                diagnostic guidance. It is a decision-support tool — not a replacement for a qualified mechanic.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-200 mb-3">2. Important disclaimer</h2>
              <div className="p-4 rounded-xl bg-amber-500/8 border border-amber-500/20 text-amber-200/80 mb-3">
                RootCause provides diagnostic guidance only. It does not constitute professional
                mechanical advice. Always consult a qualified vehicle technician before carrying out
                repairs, especially for safety-critical systems (brakes, steering, suspension, airbags,
                fuel, electrical).
              </div>
              <p>
                Outputs are probabilistic. Confidence scores reflect likelihood, not certainty. Acting
                on RootCause's output without professional verification is done entirely at your own risk.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-200 mb-3">3. Your responsibilities</h2>
              <ul className="space-y-2 list-disc list-inside">
                <li>You must be 18 or older to use this service.</li>
                <li>You are responsible for the accuracy of the symptom information you provide.</li>
                <li>You must not use RootCause for commercial diagnostic services without a licence.</li>
                <li>You agree not to attempt to reverse-engineer or misuse the service.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-200 mb-3">4. Subscription and billing</h2>
              <p className="mb-3">
                RootCause offers a free tier and a Pro plan. Pro plan charges are billed according to the pricing displayed
                at the time of purchase.
              </p>
              <p>
                Subscriptions can be cancelled at any time. Refunds are handled on a case-by-case basis —
                contact us within 14 days of a charge if you believe it was made in error.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-200 mb-3">5. Limitation of liability</h2>
              <p>
                To the maximum extent permitted by law, RootCause and its operators shall not be liable
                for any direct, indirect, incidental, or consequential damages resulting from use of
                this service, including vehicle damage, personal injury, or financial loss arising from
                actions taken based on the app's diagnostic outputs.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-200 mb-3">6. Intellectual property</h2>
              <p>
                The RootCause name, logo, and product design are owned by their respective creators.
                The diagnostic reports generated are yours to use and share freely.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-200 mb-3">7. Changes to these terms</h2>
              <p>
                We may update these terms from time to time. Continued use of the app after changes
                constitutes acceptance of the updated terms.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-200 mb-3">8. Contact</h2>
              <p>
                Questions or concerns?{' '}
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
