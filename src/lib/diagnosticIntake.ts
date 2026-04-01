import type { DiagnosticIntake } from '../../shared/contracts';
import type { DiagnosisFormData } from '../types';

export function buildDiagnosticIntake(
  form: Partial<DiagnosisFormData>,
  previousAnswers: Array<{ question: string; answer: string }> = []
): DiagnosticIntake {
  return {
    vehicle: {
      make: String(form.vehicle?.make || ''),
      model: String(form.vehicle?.model || ''),
      year: Number(form.vehicle?.year) || new Date().getFullYear(),
      fuel: String(form.vehicle?.fuelType || 'petrol'),
      transmission: String(form.vehicle?.transmission || 'manual'),
      mileage: Number(form.vehicle?.mileage) || 0,
    },
    symptomDescription: String(form.symptomDescription || ''),
    warningLights: form.warningLights || [],
    conditions: form.conditions || [],
    recentWork: form.recentWork || [],
    isDrivable: form.isDrivable ?? null,
    restartFix: form.restartFix ?? null,
    noises: form.noises || '',
    smells: form.smells || '',
    frequency: form.frequency || '',
    duration: form.duration || '',
    previousAnswers,
  };
}
