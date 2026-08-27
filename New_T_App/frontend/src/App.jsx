import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ui/ErrorBoundary.jsx';
import { Home } from './pages/Home.jsx';
import { OperatorPage } from './pages/OperatorPage.jsx';
import { ViewerPage } from './pages/ViewerPage.jsx';
import { SimulationPage } from './pages/SimulationPage.jsx';

/**
 * HashRouter (#/operator) — works with single-server `npm run start` from project root.
 * BrowserRouter breaks on some static setups when opening /operator directly.
 */
export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route
          path="/operator"
          element={
            <ErrorBoundary>
              <OperatorPage />
            </ErrorBoundary>
          }
        />
        <Route
          path="/viewer"
          element={
            <ErrorBoundary>
              <ViewerPage />
            </ErrorBoundary>
          }
        />
        <Route
          path="/simulation"
          element={
            <ErrorBoundary>
              <SimulationPage />
            </ErrorBoundary>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
}
