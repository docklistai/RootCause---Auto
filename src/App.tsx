import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { Landing } from './pages/Landing';
import { StartDiagnosis } from './pages/StartDiagnosis';
import { DiagnosticSession } from './pages/DiagnosticSession';
import { DiagnosticReport } from './pages/DiagnosticReport';
import { SavedCases } from './pages/SavedCases';
import { Garage } from './pages/Garage';
import { Learn } from './pages/Learn';
import { Settings } from './pages/Settings';
import { OBDCodes } from './pages/OBDCodes';
import { SecondOpinion } from './pages/SecondOpinion';
import { Privacy } from './pages/Privacy';
import { Terms } from './pages/Terms';
import { OnboardingModal } from './components/ui/OnboardingModal';
import { SessionBootstrap } from './components/app/SessionBootstrap';

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  state = { error: null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-[#09090c] flex items-center justify-center p-6">
          <div className="max-w-md text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-red-500/15 border border-red-500/25 flex items-center justify-center mx-auto">
              <span className="text-2xl">⚠</span>
            </div>
            <h2 className="text-xl font-bold text-slate-100">Something went wrong</h2>
            <p className="text-sm text-slate-400">
              {(this.state.error as Error).message || 'An unexpected error occurred.'}
            </p>
            <button
              onClick={() => { this.setState({ error: null }); window.location.href = '/'; }}
              className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-medium text-sm px-5 py-2.5 rounded-xl transition-colors"
            >
              Return to home
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <SessionBootstrap />
        <OnboardingModal />
        <Routes>
          {/* Standalone pages (no sidebar) */}
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          {/* App shell */}
          <Route element={<Layout />}>
            <Route path="/" element={<Landing />} />
            <Route path="/diagnose" element={<StartDiagnosis />} />
            <Route path="/session" element={<DiagnosticSession />} />
            <Route path="/report" element={<DiagnosticReport />} />
            <Route path="/cases" element={<SavedCases />} />
            <Route path="/garage" element={<Garage />} />
            <Route path="/learn" element={<Learn />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/obd" element={<OBDCodes />} />
            <Route path="/second-opinion" element={<SecondOpinion />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
