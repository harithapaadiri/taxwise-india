import { validateNonNegativeCurrency } from './taxValidation';

export interface SimulationAdjustments {
  additional80C: string;
  additional80D: string;
  additional80E: string;
  additional80G: string;
  additional24b: string;
  additional80TTA: string;
}

export function createEmptySimulation(): SimulationAdjustments {
  return {
    additional80C: '',
    additional80D: '',
    additional80E: '',
    additional80G: '',
    additional24b: '',
    additional80TTA: '',
  };
}

export function validateSimulationAdjustments(
  sim: SimulationAdjustments
): Partial<Record<keyof SimulationAdjustments, string>> {
  const errors: Partial<Record<keyof SimulationAdjustments, string>> = {};
  (Object.keys(sim) as (keyof SimulationAdjustments)[]).forEach((key) => {
    const err = validateNonNegativeCurrency(sim[key]);
    if (err) errors[key] = err;
  });
  return errors;
}
