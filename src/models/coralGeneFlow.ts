export type ClimateScenarioId = 'ssp245' | 'ssp585';
export type CoralSpeciesId = 'acropora' | 'montipora' | 'porites';

export interface CoralParams {
  species: CoralSpeciesId;
  scenario: ClimateScenarioId;
  agfDonorFraction: number; // 0..0.5 fraction of crosses using heat-tolerant donor gametes
  cryoBankDrawPct: number; // 0..40% of restoration stock from LN2 cryo-bank
  initialPopSize: number; // 200..2000
  generations: number; // 15..50
  cryoPostThawViability: number; // 0.35..0.9
}

export interface CoralGenerationRow {
  generation: number;
  year: number;
  oceanAnomalyC: number;
  meanToleranceAGF: number;
  meanToleranceBaseline: number;
  coralCoverAGFPct: number;
  coralCoverBaselinePct: number;
  heterozygosityHe: number;
  effectivePopNe: number;
  inbreedingF: number;
}

export interface CoralSimResult {
  rows: CoralGenerationRow[];
  finalCoverAGFPct: number;
  finalCoverBaselinePct: number;
  finalHeterozygosity: number;
  bottleneckRisk: 'LOW' | 'MODERATE' | 'HIGH_BOTTLENECK';
  outbreedingRiskPct: number;
  thermalGapAtEndC: number;
}

function clamp(v: number, lo: number, hi: number): number {
  return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo;
}

export function createDefaultCoralParams(): CoralParams {
  return {
    species: 'acropora',
    scenario: 'ssp585',
    agfDonorFraction: 0.28,
    cryoBankDrawPct: 18,
    initialPopSize: 850,
    generations: 30,
    cryoPostThawViability: 0.68,
  };
}

export function simulateCoralGeneFlow(raw: CoralParams): CoralSimResult {
  const agfFrac = clamp(raw.agfDonorFraction, 0, 0.5);
  const cryoPct = clamp(raw.cryoBankDrawPct, 0, 40) / 100;
  const n0 = clamp(raw.initialPopSize, 200, 2000);
  const gens = Math.round(clamp(raw.generations, 15, 50));
  const thawViab = clamp(raw.cryoPostThawViability, 0.35, 0.9);

  const speciesHeritability =
    raw.species === 'acropora' ? 0.36 : raw.species === 'montipora' ? 0.31 : 0.27;
  const warmingRatePerGen = raw.scenario === 'ssp585' ? 0.088 : 0.052; // ~2.6 C vs ~1.55 C over 30 gens
  const donorTraitAdvantageC = 1.95; // Warm-reef donor phenotype (+1.95 C bleaching threshold)

  let zAgf = 0.2;
  let zBase = 0.2;
  let coverAgf = 42.0;
  let coverBase = 42.0;
  let he = 0.78; // Expected heterozygosity
  let ne = n0 * 0.45;
  let inbreedingF = 0.02;

  const rows: CoralGenerationRow[] = [];

  for (let g = 0; g <= gens; g++) {
    const oceanAnomalyC = g * warmingRatePerGen;
    const year = 2026 + g * 2;

    rows.push({
      generation: g,
      year,
      oceanAnomalyC,
      meanToleranceAGF: zAgf,
      meanToleranceBaseline: zBase,
      coralCoverAGFPct: coverAgf,
      coralCoverBaselinePct: coverBase,
      heterozygosityHe: he,
      effectivePopNe: ne,
      inbreedingF,
    });

    // Thermal mismatch drives selection & bleaching mortality
    const mismatchAgf = Math.max(0, oceanAnomalyC - zAgf);
    const mismatchBase = Math.max(0, oceanAnomalyC - zBase);

    // Outbreeding depression penalty if AGF donor fraction is excessively high (>35%)
    const outbreedingPenalty = agfFrac > 0.35 ? (agfFrac - 0.35) * 0.45 : 0;

    // Breeder's equation + Assisted Gene Flow + Cryo-bank allele rescue
    const effectiveCryoBoost = cryoPct * thawViab;
    const naturalSelResponse = speciesHeritability * Math.min(0.45, mismatchAgf * 0.32);
    const agfMigration = (agfFrac * 0.45 + effectiveCryoBoost * 0.35) * Math.max(0, donorTraitAdvantageC - zAgf) * 0.38;
    zAgf += naturalSelResponse + agfMigration - outbreedingPenalty * 0.15;

    const baseSelResponse = speciesHeritability * Math.min(0.32, mismatchBase * 0.24);
    zBase += baseSelResponse;

    // Reef cover dynamics (logistic growth minus bleaching mortality)
    const mortAgf = 0.48 * mismatchAgf * mismatchAgf + outbreedingPenalty * 0.2;
    const mortBase = 0.56 * mismatchBase * mismatchBase;

    coverAgf = clamp(coverAgf + coverAgf * (0.12 * (1 - coverAgf / 80) - mortAgf * 0.25), 1.5, 80);
    coverBase = clamp(coverBase + coverBase * (0.12 * (1 - coverBase / 80) - mortBase * 0.25), 0.8, 80);

    // Effective population size & genetic diversity preservation via cryo-preserved gametes
    const bottleneckDrag = Math.max(0.12, coverAgf / 42);
    ne = clamp(n0 * 0.45 * bottleneckDrag + cryoPct * thawViab * 240, 28, 1200);
    const driftLoss = 1 / (2 * ne);
    // Cryo seed bank injects preserved alleles, countering genetic drift & inbreeding
    const cryoDiversityRescue = effectiveCryoBoost * 0.018;
    he = clamp(he * (1 - driftLoss) + cryoDiversityRescue * (0.82 - he), 0.15, 0.85);
    inbreedingF = clamp(inbreedingF + driftLoss * (1 - inbreedingF) - cryoDiversityRescue * 0.4, 0.01, 0.75);
  }

  const last = rows[rows.length - 1];
  const bottleneckRisk: CoralSimResult['bottleneckRisk'] =
    last.effectivePopNe < 85 || last.inbreedingF > 0.22
      ? 'HIGH_BOTTLENECK'
      : last.effectivePopNe < 160
        ? 'MODERATE'
        : 'LOW';

  return {
    rows,
    finalCoverAGFPct: last.coralCoverAGFPct,
    finalCoverBaselinePct: last.coralCoverBaselinePct,
    finalHeterozygosity: last.heterozygosityHe,
    bottleneckRisk,
    outbreedingRiskPct: clamp(agfFrac > 0.3 ? (agfFrac - 0.3) * 140 : 2, 2, 45),
    thermalGapAtEndC: last.meanToleranceAGF - last.oceanAnomalyC,
  };
}

export function coralToCsv(res: CoralSimResult): string {
  const lines = [
    'generation,year,ocean_anomaly_c,agf_tolerance_c,baseline_tolerance_c,agf_cover_pct,baseline_cover_pct,heterozygosity_he,ne,inbreeding_f',
  ];
  for (const r of res.rows) {
    lines.push(
      `${r.generation},${r.year},${r.oceanAnomalyC.toFixed(3)},${r.meanToleranceAGF.toFixed(3)},${r.meanToleranceBaseline.toFixed(3)},${r.coralCoverAGFPct.toFixed(2)},${r.coralCoverBaselinePct.toFixed(2)},${r.heterozygosityHe.toFixed(4)},${r.effectivePopNe.toFixed(1)},${r.inbreedingF.toFixed(4)}`
    );
  }
  return lines.join('\n');
}
