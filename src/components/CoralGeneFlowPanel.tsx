import { useMemo, useState } from 'react';
import { Dna, Download, RotateCcw, Snowflake } from 'lucide-react';
import {
  coralToCsv,
  createDefaultCoralParams,
  simulateCoralGeneFlow,
  type ClimateScenarioId,
  type CoralParams,
  type CoralSpeciesId,
} from '../models/coralGeneFlow';
import { ScientificPlot } from './ScientificPlot';
import { downloadTextFile } from '../utils/ioUtils';

export function CoralGeneFlowPanel() {
  const [params, setParams] = useState<CoralParams>(() => createDefaultCoralParams());
  const result = useMemo(() => simulateCoralGeneFlow(params), [params]);

  const years = result.rows.map((r) => r.year);

  return (
    <div className="module-grid">
      <aside className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              <Snowflake size={17} />
              Cryobank &amp; Breeding Controls
            </h2>
            <p className="panel-subtitle">LN₂ gametes + Assisted Gene Flow</p>
          </div>
        </div>

        <div className="control-group">
          <label className="control-label">Reef-Building Coral Taxon</label>
          <select
            value={params.species}
            onChange={(e) => setParams((p) => ({ ...p, species: e.target.value as CoralSpeciesId }))}
          >
            <option value="acropora">Acropora millepora (Branching Staghorn)</option>
            <option value="montipora">Montipora capitata (Rice Coral)</option>
            <option value="porites">Porites astreoides (Mustard Hill)</option>
          </select>
        </div>

        <div className="control-group">
          <label className="control-label">Ocean Warming Pathway</label>
          <select
            value={params.scenario}
            onChange={(e) => setParams((p) => ({ ...p, scenario: e.target.value as ClimateScenarioId }))}
          >
            <option value="ssp245">SSP2-4.5 Intermediate (+1.6 °C)</option>
            <option value="ssp585">SSP5-8.5 High Emissions (+2.6 °C)</option>
          </select>
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>Heat-Resilient Donor Cross Fraction</span>
            <span className="control-value">{Math.round(params.agfDonorFraction * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={0.5}
            step={0.02}
            value={params.agfDonorFraction}
            onChange={(e) => setParams((p) => ({ ...p, agfDonorFraction: Number(e.target.value) }))}
          />
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>LN₂ Cryobank Gamete Injection</span>
            <span className="control-value">{params.cryoBankDrawPct}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={40}
            step={2}
            value={params.cryoBankDrawPct}
            onChange={(e) => setParams((p) => ({ ...p, cryoBankDrawPct: Number(e.target.value) }))}
          />
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>Post-Thaw Gamete Motility/Viability</span>
            <span className="control-value">{Math.round(params.cryoPostThawViability * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.35}
            max={0.9}
            step={0.05}
            value={params.cryoPostThawViability}
            onChange={(e) => setParams((p) => ({ ...p, cryoPostThawViability: Number(e.target.value) }))}
          />
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>Recipient Reef Census Size</span>
            <span className="control-value">{params.initialPopSize} colonies</span>
          </div>
          <input
            type="range"
            min={200}
            max={2000}
            step={50}
            value={params.initialPopSize}
            onChange={(e) => setParams((p) => ({ ...p, initialPopSize: Number(e.target.value) }))}
          />
        </div>

        <div className="btn-row">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => downloadTextFile('coral_cryobank_agf.csv', coralToCsv(result))}
          >
            <Download size={14} />
            Export CSV
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => setParams(createDefaultCoralParams())}
          >
            <RotateCcw size={14} />
            Reset
          </button>
        </div>
      </aside>

      <section className="canvas-stack">
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-label">AGF + Cryo Reef Cover</div>
            <div className="kpi-value">{result.finalCoverAGFPct.toFixed(1)}%</div>
            <div className="kpi-sub">vs {result.finalCoverBaselinePct.toFixed(1)}% Unassisted</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Heterozygosity (He)</div>
            <div className="kpi-value">{result.finalHeterozygosity.toFixed(3)}</div>
            <div className="kpi-sub">Genetic diversity retained</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Bottleneck Guard</div>
            <div className="kpi-value">{result.bottleneckRisk}</div>
            <div className="kpi-sub">Outbreeding risk: {result.outbreedingRiskPct.toFixed(0)}%</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Thermal Buffer Margin</div>
            <div className="kpi-value">
              {result.thermalGapAtEndC >= 0 ? '+' : ''}
              {result.thermalGapAtEndC.toFixed(2)} °C
            </div>
            <div className="kpi-sub">Tolerance minus SST anomaly</div>
          </div>
        </div>

        <ScientificPlot
          title="Reef Coral Cover Trajectory: Cryobank + AGF vs. Unassisted Reef"
          subtitle="Live coral cover (%) under progressive thermal anomalies"
          xLabel="Year"
          yLabel="Live Coral Cover (%)"
          exportFilename="coral_cover_trajectory.png"
          series={[
            {
              label: 'Cryobank + AGF Reef (%)',
              x: years,
              y: result.rows.map((r) => r.coralCoverAGFPct),
              color: '#34d399',
              lineWidth: 2.2,
            },
            {
              label: 'Unassisted Baseline (%)',
              x: years,
              y: result.rows.map((r) => r.coralCoverBaselinePct),
              color: '#fb7185',
              dashed: true,
            },
          ]}
        />

        <div className="two-col">
          <ScientificPlot
            title="Adaptive Thermal Tolerance vs. Ocean Anomaly"
            subtitle="Tracking whether selective breeding outpaces sea surface warming"
            xLabel="Year"
            yLabel="Temperature (°C)"
            height={255}
            exportFilename="coral_thermal_adaptation.png"
            series={[
              {
                label: 'Ocean SST Anomaly (°C)',
                x: years,
                y: result.rows.map((r) => r.oceanAnomalyC),
                color: '#fb7185',
                dashed: true,
              },
              {
                label: 'AGF Mean Tolerance (°C)',
                x: years,
                y: result.rows.map((r) => r.meanToleranceAGF),
                color: '#38bdf8',
                lineWidth: 2,
              },
            ]}
          />

          <ScientificPlot
            title="Genetic Diversity (He) & Inbreeding Control"
            subtitle="Cryopreserved seed-bank allele injection prevents genetic bottlenecks"
            xLabel="Year"
            yLabel="Index (0–1)"
            height={255}
            exportFilename="coral_genetic_diversity.png"
            series={[
              {
                label: 'Heterozygosity (He)',
                x: years,
                y: result.rows.map((r) => r.heterozygosityHe),
                color: '#a78bfa',
              },
              {
                label: 'Inbreeding Coefficient (F)',
                x: years,
                y: result.rows.map((r) => r.inbreedingF),
                color: '#fbbf24',
              },
            ]}
          />
        </div>

        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title">
              <Dna size={16} />
              Generational Population Genetics Audit
            </h3>
          </div>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Gen</th>
                  <th>Year</th>
                  <th>SST +ΔT</th>
                  <th>AGF Cover %</th>
                  <th>Base Cover %</th>
                  <th>He</th>
                  <th>Ne</th>
                </tr>
              </thead>
              <tbody>
                {result.rows.filter((_, i) => i % 5 === 0).map((r) => (
                  <tr key={r.generation}>
                    <td>G{r.generation}</td>
                    <td>{r.year}</td>
                    <td>+{r.oceanAnomalyC.toFixed(2)} °C</td>
                    <td>{r.coralCoverAGFPct.toFixed(1)}%</td>
                    <td>{r.coralCoverBaselinePct.toFixed(1)}%</td>
                    <td>{r.heterozygosityHe.toFixed(3)}</td>
                    <td>{r.effectivePopNe.toFixed(0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
