import { describe, expect, it } from 'vitest';
import {
  coralToCsv,
  createDefaultCoralParams,
  simulateCoralGeneFlow,
} from './coralGeneFlow';

describe('coral cryobank and assisted gene flow model', () => {
  it('increases coral cover and preserves heterozygosity under warming', () => {
    const def = simulateCoralGeneFlow(createDefaultCoralParams());
    expect(def.finalCoverAGFPct).toBeGreaterThan(def.finalCoverBaselinePct);
    expect(def.finalHeterozygosity).toBeGreaterThan(0.5);
  });

  it('shows higher genetic diversity when cryo-bank draw is active vs zero cryo-bank', () => {
    const noCryo = simulateCoralGeneFlow({
      ...createDefaultCoralParams(),
      cryoBankDrawPct: 0,
      agfDonorFraction: 0.05,
    });
    const withCryo = simulateCoralGeneFlow({
      ...createDefaultCoralParams(),
      cryoBankDrawPct: 30,
    });
    expect(withCryo.finalHeterozygosity).toBeGreaterThan(noCryo.finalHeterozygosity);
  });

  it('exports valid CSV rows', () => {
    const res = simulateCoralGeneFlow(createDefaultCoralParams());
    expect(coralToCsv(res).trim().split('\n').length).toBe(res.rows.length + 1);
  });
});
