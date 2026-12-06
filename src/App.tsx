import { useState } from 'react';
import { Snowflake } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { CoralGeneFlowPanel } from './components/CoralGeneFlowPanel';

export function App() {
  const [resetCounter, setResetCounter] = useState(0);

  return (
    <ErrorBoundary
      moduleName="Coral Cryobank & Gene Flow"
      onReset={() => setResetCounter((c) => c + 1)}
    >
      <div className="app-shell">
        <header className="app-header">
          <div className="header-inner">
            <div className="brand">
              <div className="brand-icon">
                <Snowflake size={21} />
              </div>
              <div>
                <h1 className="brand-title">Coral Cryobank &amp; Assisted Gene Flow Simulator</h1>
                <p className="brand-subtitle">
                  Liquid-nitrogen gamete biobanking, heat-tolerance selective breeding &amp; reef genetic diversity optimization
                </p>
              </div>
            </div>
            <div className="status-pill" title="100% client-side offline-ready workbench">
              <span className="status-dot" />
              24/7 OFFLINE READY
            </div>
          </div>
        </header>

        <main className="main-content">
          <ErrorBoundary
            key={resetCounter}
            moduleName="Coral Cryobank & Gene Flow"
            onReset={() => setResetCounter((c) => c + 1)}
          >
            <CoralGeneFlowPanel />
          </ErrorBoundary>
        </main>

        <footer className="app-footer">
          Coral Cryobank &amp; Assisted Gene Flow Simulator · Deployed on GitHub Pages · 100% Client-Side Scientific Simulator
        </footer>
      </div>
    </ErrorBoundary>
  );
}

export default App;
